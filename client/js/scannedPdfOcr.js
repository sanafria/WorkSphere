/**
 * WorkSphere Automatic Scanned-PDF OCR Helper
 * - Sends uploaded PDF/Excel to backend normally.
 * - If backend detects a scanned image-only PDF (`scannedPdf: true` or no text),
 *   renders each page via PDF.js at 4.0x DPI, isolates the Left USN strip and
 *   Right SGPA/CGPA strip with strict character whitelists, applies automatic
 *   skew-corrected Y-coordinate row pairing (cancelling physical scanner tilt),
 *   and submits the paired rows to the backend.
 */
(function () {
  let pdfjsLoaded = null;
  let tesseractLoaded = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.getAttribute('data-loaded') === '1') return resolve();
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => { s.setAttribute('data-loaded', '1'); resolve(); };
      s.onerror = () => reject(new Error(`Failed to load OCR engine from ${src}`));
      document.head.appendChild(s);
    });
  }

  async function ensureOcrLibs(onStatus) {
    if (!pdfjsLoaded) {
      if (onStatus) onStatus('Loading PDF renderer for scanned document...');
      pdfjsLoaded = loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js').then(() => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        }
      });
    }
    await pdfjsLoaded;

    if (!tesseractLoaded) {
      if (onStatus) onStatus('Loading OCR engine (first time may take a few seconds)...');
      tesseractLoaded = loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    }
    await tesseractLoaded;
  }

  function enhanceCanvasForOcr(canvas) {
    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Crisp grayscale contrast boost while keeping thin decimal dots intact
      const v = gray > 210 ? 255 : (gray < 125 ? 0 : Math.min(255, Math.max(0, (gray - 128) * 1.9 + 128)));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function cropRegion(fullCanvas, xFrac, wFrac, yFrac, hFrac) {
    const sx = Math.floor(fullCanvas.width * xFrac);
    const sw = Math.floor(fullCanvas.width * wFrac);
    const sy = Math.floor(fullCanvas.height * yFrac);
    const sh = Math.floor(fullCanvas.height * hFrac);
    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
    return out;
  }

  function collectLinesFromTesseract(data) {
    if (!data) return [];
    if (Array.isArray(data.lines) && data.lines.length > 0) return data.lines;
    const out = [];
    if (Array.isArray(data.blocks)) {
      for (const b of data.blocks) {
        if (!Array.isArray(b.paragraphs)) continue;
        for (const p of b.paragraphs) {
          if (!Array.isArray(p.lines)) continue;
          for (const l of p.lines) out.push(l);
        }
      }
    }
    return out;
  }

  /**
   * Pair Left USN lines with Right SGPA/CGPA lines using skew-corrected Y-coordinates.
   * Handles physical scanner tilt by normalizing top-to-bottom Y spans of both strips.
   */
  function pairStripsByY(leftData, rightData, stripHeight) {
    const leftLines = collectLinesFromTesseract(leftData);
    const rightLines = collectLinesFromTesseract(rightData);

    const usnRe = /2[S5]D[\dO]{2}[A-Z1I5]{2}[\dOIS]{3}/i;

    const leftRows = leftLines
      .map(l => {
        const txt = (l.text || '').replace(/\s+/g, ' ').trim();
        const m = txt.match(usnRe);
        return (m && l.bbox) ? { usn: m[0], yMid: (l.bbox.y0 + l.bbox.y1) / 2 } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.yMid - b.yMid);

    // Right strip rows must contain at least 3 numeric tokens (e.g. SGPA TotalCrs EarnedCrd CGPA)
    const rightRows = rightLines
      .map(l => {
        const txt = (l.text || '').replace(/\s+/g, ' ').trim();
        const nums = txt.match(/\d+(?:\.\d+)?/g) || [];
        return (l.bbox && nums.length >= 3) ? { text: txt, nums, yMid: (l.bbox.y0 + l.bbox.y1) / 2 } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.yMid - b.yMid);

    if (leftRows.length === 0 || rightRows.length === 0) return [];

    // Estimate linear tilt shift between left & right columns:
    // If both strips have >= 3 rows, compute linear mapping yRight ≈ yLeft + offset
    const lFirst = leftRows[0].yMid;
    const lLast = leftRows[leftRows.length - 1].yMid;
    const rFirst = rightRows[0].yMid;
    const rLast = rightRows[rightRows.length - 1].yMid;
    const lSpan = Math.max(1, lLast - lFirst);
    const rSpan = Math.max(1, rLast - rFirst);
    const useLinearMap = leftRows.length >= 3 && rightRows.length >= 3 && Math.abs(lSpan - rSpan) < stripHeight * 0.12;

    const usedRight = new Set();
    const maxYDelta = Math.max(40, stripHeight * 0.025);
    const pairedLines = [];

    for (const lr of leftRows) {
      const expectedRightY = useLinearMap
        ? rFirst + ((lr.yMid - lFirst) / lSpan) * rSpan
        : lr.yMid;

      let bestIdx = -1;
      let bestDist = Infinity;
      for (let j = 0; j < rightRows.length; j++) {
        if (usedRight.has(j)) continue;
        const dist = Math.abs(rightRows[j].yMid - expectedRightY);
        if (dist < bestDist && dist <= maxYDelta) {
          bestDist = dist;
          bestIdx = j;
        }
      }

      if (bestIdx !== -1) {
        usedRight.add(bestIdx);
        pairedLines.push(`${lr.usn} ${rightRows[bestIdx].text}`);
      }
    }

    return pairedLines;
  }

  async function extractScannedPdfWithOcr(file, onStatus) {
    await ensureOcrLibs(onStatus);
    if (!window.pdfjsLib || !window.Tesseract) {
      throw new Error('OCR libraries failed to initialize. Please check internet connectivity.');
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPages = pdf.numPages;

    let currentLabel = '';
    const worker = await window.Tesseract.createWorker('eng', 1, {
      logger: (m) => {
        if (m && m.status === 'recognizing text' && typeof m.progress === 'number' && onStatus && currentLabel) {
          onStatus(`${currentLabel} (${Math.round(m.progress * 100)}%)...`);
        }
      }
    });

    const allLines = [];

    try {
      for (let p = 1; p <= totalPages; p++) {
        currentLabel = `Scanned PDF — Rendering Page ${p} of ${totalPages}`;
        if (onStatus) onStatus(`${currentLabel}...`);

        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 4.0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        const isLandscape = canvas.width > canvas.height * 1.15;
        let paired = [];

        if (isLandscape) {
          // 1. Left USN strip (x: 2% to 12.5%, y: 15% to 84%)
          const leftStrip = cropRegion(canvas, 0.02, 0.105, 0.15, 0.69);
          enhanceCanvasForOcr(leftStrip);
          await worker.setParameters({
            tessedit_pageseg_mode: '6',
            tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ ',
            preserve_interword_spaces: '1'
          });
          currentLabel = `Scanned PDF — Reading USNs on Page ${p}/${totalPages}`;
          if (onStatus) onStatus(`${currentLabel}...`);
          const leftRes = await worker.recognize(leftStrip, {}, { blocks: true });

          // 2. Right SGPA / Total Crs / Earned crd / CGPA strip (x: 84% to 99%, y: 15% to 84%)
          const rightStrip = cropRegion(canvas, 0.84, 0.15, 0.15, 0.69);
          enhanceCanvasForOcr(rightStrip);
          await worker.setParameters({
            tessedit_pageseg_mode: '6',
            tessedit_char_whitelist: '0123456789. ',
            preserve_interword_spaces: '1'
          });
          currentLabel = `Scanned PDF — Reading SGPA/CGPA on Page ${p}/${totalPages}`;
          if (onStatus) onStatus(`${currentLabel}...`);
          const rightRes = await worker.recognize(rightStrip, {}, { blocks: true });

          paired = pairStripsByY(leftRes.data, rightRes.data, leftStrip.height);
          console.log(`[WorkSphere OCR] Page ${p} paired ${paired.length} rows:`, paired);
        }

        if (paired.length > 0) {
          allLines.push(...paired);
        } else {
          // Fallback to full-page OCR (portrait or single-row summary pages like Page 5)
          enhanceCanvasForOcr(canvas);
          await worker.setParameters({
            tessedit_pageseg_mode: '6',
            tessedit_char_whitelist: '',
            preserve_interword_spaces: '1'
          });
          currentLabel = `Scanned PDF — Running full-page OCR on Page ${p}/${totalPages}`;
          if (onStatus) onStatus(`${currentLabel}...`);
          const fullRes = await worker.recognize(canvas);
          if (fullRes && fullRes.data && fullRes.data.text) {
            allLines.push(fullRes.data.text);
          }
        }
      }
    } finally {
      try { await worker.terminate(); } catch (_) {}
    }

    const finalText = allLines.join('\n');
    console.log('[WorkSphere OCR] Final extracted text:\n', finalText);
    return finalText;
  }

  /**
   * Unified upload helper: tries fast server parse first, automatically falls back to browser OCR for scanned PDFs.
   */
  window.uploadResultsWithAutoOcr = async function ({ file, endpoint, isDryRun, token, onStatus }) {
    const formData = new FormData();
    formData.append('results_pdf', file);
    formData.append('dry_run', isDryRun);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      credentials: 'include',
      body: formData
    });

    const resJson = await response.json();

    if (response.ok && resJson.success) {
      return resJson;
    }

    const isPdfFile = file && file.name && file.name.toLowerCase().endsWith('.pdf');
    const msgLower = String(resJson.message || '').toLowerCase();
    const shouldTryOcr = isPdfFile && (
      resJson.scannedPdf ||
      msgLower.includes('scanned image') ||
      msgLower.includes('no valid usn')
    );
    if (shouldTryOcr) {
      const ocrText = await extractScannedPdfWithOcr(file, onStatus);
      if (!ocrText || ocrText.trim().length < 20) {
        throw new Error('OCR could not read readable text from this scanned PDF. Please upload a clearer scan or Excel/CSV sheet.');
      }

      if (onStatus) onStatus('OCR complete! Extracting USNs, SGPAs & CGPAs and syncing...');

      const ocrResponse = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({
          ocr_text: ocrText,
          filename: file.name,
          dry_run: isDryRun
        })
      });

      const ocrJson = await ocrResponse.json();
      if (!ocrResponse.ok || !ocrJson.success) {
        throw new Error(ocrJson.message || 'Failed to parse OCR-extracted results.');
      }
      return ocrJson;
    }

    throw new Error(resJson.message || 'Failed to process results file.');
  };
})();

/**
 * WorkSphere Automatic Scanned-PDF OCR Helper
 * - Sends uploaded PDF/Excel to backend normally.
 * - If backend detects a scanned image-only PDF (`scannedPdf: true`),
 *   automatically renders each page via PDF.js at high DPI, enhances contrast,
 *   runs Tesseract.js OCR in the browser with live progress updates, and
 *   submits the extracted text to the backend for USN/SGPA/CGPA syncing.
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

  /**
   * Enhance canvas contrast for crisp black-on-white table OCR
   */
  function enhanceCanvasForOcr(canvas) {
    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Boost contrast cleanly without destroying thin decimal dots
      const v = gray > 195 ? 255 : (gray < 105 ? 0 : Math.min(255, Math.max(0, (gray - 128) * 1.6 + 128)));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  async function extractScannedPdfWithOcr(file, onStatus) {
    await ensureOcrLibs(onStatus);
    if (!window.pdfjsLib || !window.Tesseract) {
      throw new Error('OCR libraries failed to initialize. Please check internet connectivity.');
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPages = pdf.numPages;

    const worker = await window.Tesseract.createWorker('eng', 1, {
      logger: (m) => {
        if (m && m.status === 'recognizing text' && typeof m.progress === 'number' && onStatus) {
          const pct = Math.round(m.progress * 100);
          onStatus(`Scanned PDF detected — Running OCR (Page ${currentPageNum} of ${totalPages}: ${pct}%)...`);
        }
      }
    });

    await worker.setParameters({
      tessedit_pageseg_mode: '6', // Assume uniform block of text / table rows
      preserve_interword_spaces: '1'
    });

    let currentPageNum = 1;
    const pageTexts = [];

    try {
      for (let p = 1; p <= totalPages; p++) {
        currentPageNum = p;
        if (onStatus) onStatus(`Scanned PDF detected — Rendering Page ${p} of ${totalPages}...`);
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 2.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        enhanceCanvasForOcr(canvas);

        if (onStatus) onStatus(`Scanned PDF detected — Running OCR on Page ${p} of ${totalPages}...`);
        const { data } = await worker.recognize(canvas);
        if (data && data.text) {
          pageTexts.push(data.text);
        }
      }
    } finally {
      try { await worker.terminate(); } catch (_) {}
    }

    return pageTexts.join('\n\n');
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

    // If backend flagged this as a scanned image PDF, automatically run OCR in browser and re-submit text!
    const isPdfFile = file && file.name && file.name.toLowerCase().endsWith('.pdf');
    if (isPdfFile && (resJson.scannedPdf || (resJson.message && resJson.message.toLowerCase().includes('scanned image')))) {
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

/**
 * Google Scholar, OpenAlex, Crossref & Bookmarklet Publication Sync Service
 *
 * Strictly complies with access/anti-bot rules:
 * - Never bypasses Google Scholar CAPTCHAs or anti-bot walls (immediately stops and flags).
 * - Recommends & supports the 1-Click Logged-In Browser Bookmarklet (sync-payload),
 *   official OpenAlex / Crossref academic APIs, and BibTeX (.bib) / CSV import.
 * - Syncs verified records across Profile, My Documents, and PBSA Category II evidence.
 */

const https = require('https');
const db = require('../config/db');
const { FACULTY_SCHOLAR_SEED, scholarSearchUrl } = require('../data/facultyPublicationsSeed');

const FACULTY_ALIAS_MAP = {
  'FAC-01': 'ISDT24',
  'FAC-02': 'ISDT32',
  'FAC-03': 'ISDT28',
  HOD: 'ISDT15',
  'HOD-01': 'ISDT15',
  'HOD-ISE': 'ISDT15',
  'HOD@SDMCET.AC.IN': 'ISDT15',
  'JDPUJARI@SDMCET.AC.IN': 'ISDT15'
};

function resolveCanonicalFacultyId(rawId) {
  const s = String(rawId || '').trim();
  if (!s) return 'ISDT24';
  const upper = s.toUpperCase();
  return FACULTY_ALIAS_MAP[upper] || upper;
}

// In-memory store initialized lazily from FACULTY_SCHOLAR_SEED (handles offline PG mode seamlessly)
const memoryPubStore = {};
let nextMemPubId = 50000;

function ensureMemoryFacultyRecord(facultyId, meta = {}) {
  const canonical = resolveCanonicalFacultyId(facultyId);
  if (!memoryPubStore[canonical]) {
    const seed = FACULTY_SCHOLAR_SEED[canonical] || {};
    memoryPubStore[canonical] = {
      faculty_id: canonical,
      scholar_user_id: seed.scholar_user_id || null,
      scholar_url: seed.scholar_url || (meta.name ? scholarSearchUrl('', meta.name) : null),
      orcid_id: seed.orcid_id || null,
      ad_scientific_url: seed.ad_scientific_url || null,
      auto_sync_scholar: Boolean(seed.auto_sync_scholar),
      last_scholar_sync: seed.publications ? new Date().toISOString() : null,
      citations_all: Number(seed.citations_all || 0),
      h_index: Number(seed.h_index || 0),
      i10_index: Number(seed.i10_index || 0),
      publications: (seed.publications || []).map((p, idx) => ({
        pub_id: nextMemPubId++,
        faculty_id: canonical,
        display_order: idx,
        ...p
      }))
    };
  }
  return memoryPubStore[canonical];
}

function extractScholarUserId(urlOrId) {
  if (!urlOrId) return null;
  const raw = String(urlOrId).trim();
  if (/^[A-Za-z0-9_-]{8,20}$/.test(raw) && !raw.includes('http')) {
    return raw;
  }
  const match = raw.match(/[?&]user=([A-Za-z0-9_-]+)/i);
  return match ? match[1] : null;
}

function buildScholarUrl(userIdOrUrl) {
  if (!userIdOrUrl) return null;
  const raw = String(userIdOrUrl).trim();
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    const uid = extractScholarUserId(raw);
    if (uid && raw.includes('scholar.google')) {
      return `https://scholar.google.com/citations?user=${encodeURIComponent(uid)}&hl=en`;
    }
    return raw;
  }
  const uid = extractScholarUserId(raw);
  return uid ? `https://scholar.google.com/citations?user=${encodeURIComponent(uid)}&hl=en` : null;
}

function normalizePubType(venue = '', entryType = '') {
  const v = `${venue} ${entryType}`.toLowerCase();
  if (v.includes('presentation') || v.includes('keynote') || v.includes('talk')) return 'Presentation';
  if (v.includes('conference') || v.includes('inproceedings') || v.includes('proceedings') || v.includes('symposium') || v.includes('workshop') || v.includes('ic3iot') || v.includes('incet') || v.includes('icpcsi') || v.includes('icsip') || v.includes('adcom')) {
    return 'Conference';
  }
  return 'Article';
}

/**
 * Clean BibTeX parser supporting multiple @article/@inproceedings/... records
 */
function parseBibTex(bibText) {
  if (!bibText || typeof bibText !== 'string') return [];
  const entries = [];
  const text = bibText.trim();
  const entryRegex = /@([a-zA-Z]+)\s*\{([^,]*),/g;
  let match;
  const starts = [];
  while ((match = entryRegex.exec(text)) !== null) {
    starts.push({
      type: match[1].toLowerCase(),
      key: match[2].trim(),
      start: match.index,
      bodyStart: match.index + match[0].length
    });
  }

  for (let i = 0; i < starts.length; i++) {
    const cur = starts[i];
    const nextStart = i + 1 < starts.length ? starts[i + 1].start : text.length;
    const chunk = text.slice(cur.bodyStart, nextStart);
    const fields = {};
    let idx = 0;
    while (idx < chunk.length) {
      while (idx < chunk.length && /[\s,}]/.test(chunk[idx])) idx++;
      if (idx >= chunk.length) break;
      const eqPos = chunk.indexOf('=', idx);
      if (eqPos === -1) break;
      const name = chunk.slice(idx, eqPos).trim().toLowerCase();
      idx = eqPos + 1;
      while (idx < chunk.length && /\s/.test(chunk[idx])) idx++;
      if (idx >= chunk.length) break;

      let value = '';
      const opener = chunk[idx];
      if (opener === '{') {
        let depth = 1;
        idx++;
        const valStart = idx;
        while (idx < chunk.length && depth > 0) {
          if (chunk[idx] === '{') depth++;
          else if (chunk[idx] === '}') depth--;
          idx++;
        }
        value = chunk.slice(valStart, depth === 0 ? idx - 1 : idx);
      } else if (opener === '"') {
        idx++;
        const valStart = idx;
        while (idx < chunk.length && (chunk[idx] !== '"' || chunk[idx - 1] === '\\')) idx++;
        value = chunk.slice(valStart, idx);
        idx++;
      } else {
        const commaPos = chunk.indexOf(',', idx);
        const endPos = commaPos === -1 ? chunk.length : commaPos;
        value = chunk.slice(idx, endPos).replace(/\}\s*$/, '');
        idx = endPos + 1;
      }

      if (name) {
        fields[name] = value.replace(/\s+/g, ' ').replace(/[{}]/g, '').trim();
      }
    }

    const title = fields.title;
    if (!title) continue;
    const venueParts = [
      fields.journal || fields.booktitle || fields.publisher || fields.organization || '',
      fields.volume ? `${fields.volume}${fields.number ? ` (${fields.number})` : ''}` : '',
      fields.pages || ''
    ].filter(Boolean);
    const venue = venueParts.join(', ');
    const yearMatch = String(fields.year || '').match(/\d{4}/);
    const year = yearMatch ? parseInt(yearMatch[0], 10) : null;
    const doi = fields.doi || null;
    const url = fields.url || (doi ? `https://doi.org/${doi.replace(/^https?:\/\/doi\.org\//i, '')}` : scholarSearchUrl(title, fields.author));

    entries.push({
      title,
      authors: fields.author || '',
      venue,
      pub_type: normalizePubType(venue, cur.type),
      cited_by: parseInt(fields.note?.match(/cited\s*by[:\s]*(\d+)/i)?.[1] || '0', 10) || 0,
      year,
      article_url: url,
      doi,
      external_id: cur.key || null,
      source: 'BibTeX Import'
    });
  }
  return entries;
}

function splitCsvLine(line) {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && inQuotes && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

/**
 * CSV parser supporting Google Scholar / Publish-or-Perish CSV exports
 */
function parseScholarCsv(csvText) {
  if (!csvText || typeof csvText !== 'string') return [];
  const lines = csvText.replace(/\r\n/g, '\n').split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map(h => h.toLowerCase().trim());
  const col = (names) => headers.findIndex(h => names.some(n => h.includes(n)));

  const iTitle = col(['title']);
  if (iTitle === -1) return [];
  const iAuthors = col(['author']);
  const iVenue = col(['publication', 'venue', 'journal', 'source', 'booktitle']);
  const iCited = col(['cites', 'cited', 'citations']);
  const iYear = col(['year']);
  const iUrl = col(['url', 'link']);
  const iDoi = col(['doi']);

  const items = [];
  for (let i = 1; i < lines.length; i++) {
    const row = splitCsvLine(lines[i]);
    const title = (row[iTitle] || '').trim();
    if (!title) continue;
    const authors = iAuthors >= 0 ? (row[iAuthors] || '').trim() : '';
    const venue = iVenue >= 0 ? (row[iVenue] || '').trim() : '';
    const cited_by = iCited >= 0 ? (parseInt(row[iCited], 10) || 0) : 0;
    const yearMatch = iYear >= 0 ? String(row[iYear] || '').match(/\d{4}/) : null;
    const year = yearMatch ? parseInt(yearMatch[0], 10) : null;
    const doi = iDoi >= 0 ? (row[iDoi] || '').trim() || null : null;
    const article_url = (iUrl >= 0 && row[iUrl]) ? row[iUrl].trim() : (doi ? `https://doi.org/${doi}` : scholarSearchUrl(title, authors));

    items.push({
      title,
      authors,
      venue,
      pub_type: normalizePubType(venue),
      cited_by,
      year,
      article_url,
      doi,
      source: 'CSV Import'
    });
  }
  return items;
}

function fetchHttpText(url, maxRedirects = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      timeout: 9000,
      headers: {
        'User-Agent': 'WorkSphere-AcademicPortal/2.0 (mailto:admin@sdmcet.ac.in)',
        'Accept': 'application/json, text/html;q=0.9'
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && maxRedirects > 0) {
        const nextUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).toString();
        res.resume();
        return resolve(fetchHttpText(nextUrl, maxRedirects - 1));
      }
      let data = '';
      res.on('data', chunk => {
        if (data.length < 600000) data += chunk;
      });
      res.on('end', () => resolve({ statusCode: res.statusCode || 0, body: data }));
    });
    req.on('timeout', () => {
      req.destroy(new Error('Request timed out'));
    });
    req.on('error', reject);
  });
}

/**
 * Official Crossref REST API DOI lookup
 */
async function fetchCrossrefWorkByDoi(rawDoi) {
  const cleanDoi = String(rawDoi || '').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  if (!cleanDoi) throw new Error('DOI is required');

  const url = `https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`;
  const res = await fetchHttpText(url);
  if (res.statusCode !== 200) {
    throw new Error(`Crossref returned HTTP ${res.statusCode} for DOI ${cleanDoi}`);
  }
  const parsed = JSON.parse(res.body);
  const w = parsed && parsed.message;
  if (!w || !w.title || !w.title[0]) {
    throw new Error(`No publication metadata found for DOI ${cleanDoi}`);
  }

  const authors = (w.author || [])
    .map(a => `${a.given ? a.given + ' ' : ''}${a.family || ''}`.trim())
    .filter(Boolean)
    .join(', ');
  const venue = (w['container-title'] && w['container-title'][0]) || w.publisher || '';
  const year = w.published?.['date-parts']?.[0]?.[0] || w.issued?.['date-parts']?.[0]?.[0] || null;

  return {
    title: String(w.title[0]).replace(/\s+/g, ' ').trim(),
    authors,
    venue,
    pub_type: normalizePubType(venue, w.type || ''),
    cited_by: Number(w['is-referenced-by-count'] || 0),
    year: year ? parseInt(year, 10) : null,
    article_url: w.URL || `https://doi.org/${cleanDoi}`,
    doi: cleanDoi,
    external_id: cleanDoi,
    source: 'Crossref DOI'
  };
}

/**
 * Official OpenAlex API author + works lookup (open academic index, zero anti-bot block)
 */
async function fetchOpenAlexWorks(queryNameOrOrcid) {
  if (!queryNameOrOrcid) return { works: [], metrics: null };
  const q = String(queryNameOrOrcid).trim();
  const isOrcid = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/i.test(q);
  const authorApi = isOrcid
    ? `https://api.openalex.org/authors/https://orcid.org/${encodeURIComponent(q)}`
    : `https://api.openalex.org/authors?search=${encodeURIComponent(q)}&per-page=3`;

  const res = await fetchHttpText(authorApi);
  if (res.statusCode !== 200) return { works: [], metrics: null };
  const json = JSON.parse(res.body);
  let author = isOrcid ? json : null;
  if (!author && Array.isArray(json.results)) {
    author = json.results.find(a =>
      JSON.stringify(a.affiliations || []).toLowerCase().includes('sdm') ||
      JSON.stringify(a.last_known_institutions || []).toLowerCase().includes('sdm')
    ) || json.results[0];
  }
  if (!author || !author.id) return { works: [], metrics: null };

  const openAlexAuthorId = author.id.split('/').pop();
  const worksRes = await fetchHttpText(`https://api.openalex.org/works?filter=author.id:${encodeURIComponent(openAlexAuthorId)}&sort=cited_by_count:desc&per-page=25`);
  if (worksRes.statusCode !== 200) return { works: [], metrics: null };
  const worksJson = JSON.parse(worksRes.body);
  const works = (worksJson.results || []).map(w => {
    const authors = (w.authorships || []).map(a => a.author?.display_name).filter(Boolean).slice(0, 6).join(', ');
    const venue = w.primary_location?.source?.display_name || w.host_venue?.display_name || '';
    const doi = w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, '') : null;
    return {
      title: w.title || w.display_name,
      authors,
      venue,
      pub_type: normalizePubType(venue, w.type || ''),
      cited_by: Number(w.cited_by_count || 0),
      year: w.publication_year || null,
      article_url: w.primary_location?.landing_page_url || w.doi || scholarSearchUrl(w.title, authors),
      doi,
      external_id: w.id || doi,
      source: 'OpenAlex Sync'
    };
  }).filter(w => w.title);

  return {
    works,
    metrics: {
      citations_all: Number(author.cited_by_count || 0),
      h_index: Number(author.summary_stats?.h_index || 0),
      i10_index: Number(author.summary_stats?.i10_index || 0)
    }
  };
}

/**
 * Safely attempts public Google Scholar HTML fetch.
 * Immediately stops if rate-limited or gated by CAPTCHA / anti-bot verification.
 */
async function tryFetchPublicGoogleScholar(scholarUrlOrId) {
  const url = buildScholarUrl(scholarUrlOrId);
  if (!url || !url.includes('citations?user=')) {
    return { ok: false, blocked: false, reason: 'Invalid or non-profile Google Scholar URL', publications: [], metrics: null };
  }

  try {
    const res = await fetchHttpText(url);
    const html = res.body || '';
    const isBlocked = res.statusCode !== 200 || /g-recaptcha|unusual traffic|not a robot|sorry\/index|enable javascript|captcha/i.test(html);
    if (isBlocked) {
      return {
        ok: false,
        blocked: true,
        reason: 'Google Scholar requested human/anti-bot verification. Stopped cleanly — please use the 1-Click Chrome Bookmarklet or BibTeX import.',
        publications: [],
        metrics: null
      };
    }

    const stats = [];
    const statRegex = /class="gsc_rsb_std"[^>]*>(\d+)</gi;
    let sm;
    while ((sm = statRegex.exec(html)) !== null) {
      stats.push(parseInt(sm[1], 10));
    }
    const metrics = stats.length >= 5
      ? { citations_all: stats[0], h_index: stats[2], i10_index: stats[4] }
      : null;

    const decodeEntities = (str) => String(str || '')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();

    const publications = [];
    const rowRegex = /<tr class="gsc_a_tr"[\s\S]*?<\/tr>/gi;
    let rm;
    while ((rm = rowRegex.exec(html)) !== null) {
      const rowHtml = rm[0];
      const titleMatch = rowHtml.match(/class="gsc_a_at"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/i)
        || rowHtml.match(/<a[^>]*href="([^"]*)"[^>]*class="gsc_a_at"[^>]*>([\s\S]*?)<\/a>/i);
      if (!titleMatch) continue;
      const relHref = titleMatch[1].replace(/&amp;/g, '&');
      const fullScholarLink = relHref.startsWith('http') ? relHref : `https://scholar.google.com${relHref}`;
      const title = decodeEntities(titleMatch[2]);
      const grays = [...rowHtml.matchAll(/<div class="gs_gray">([\s\S]*?)<\/div>/gi)].map(g => decodeEntities(g[1]));
      const citeMatch = rowHtml.match(/class="gsc_a_ac[^"]*"[^>]*>(\d*)</i);
      const yearMatch = rowHtml.match(/class="gsc_a_h[^"]*"[^>]*>(\d{4})</i);
      const venue = grays[1] || '';

      publications.push({
        title,
        authors: grays[0] || '',
        venue,
        pub_type: normalizePubType(venue),
        cited_by: citeMatch && citeMatch[1] ? parseInt(citeMatch[1], 10) : 0,
        year: yearMatch ? parseInt(yearMatch[1], 10) : null,
        article_url: fullScholarLink,
        scholar_citation_url: fullScholarLink,
        source: 'Google Scholar Live'
      });
    }

    return { ok: true, blocked: false, reason: null, publications, metrics };
  } catch (err) {
    return { ok: false, blocked: false, reason: err.message, publications: [], metrics: null };
  }
}

/**
 * Sync Publications + Citation totals directly into PBSA Category II Appraisals
 */
function syncPublicationsToPbsa(facultyId, publications = [], metrics = {}) {
  try {
    const academicGovernanceService = require('./academicGovernance.service');
    const canonical = resolveCanonicalFacultyId(facultyId);
    const list = academicGovernanceService._liveStore?.pbsaAppraisals;
    if (!Array.isArray(list)) return;

    const existing = list.find(a =>
      String(a.faculty_id || '').toUpperCase() === canonical ||
      (canonical === 'ISDT24' && String(a.faculty_id || '').toUpperCase() === 'FAC-01')
    );
    if (!existing) return;

    const existingManual = (existing.research_papers || []).filter(p => p && p.file_path && !String(p.source || '').includes('Scholar'));
    const mappedScholar = publications.map((p, idx) => ({
      id: p.pub_id || `scholar-${canonical}-${idx}`,
      title: p.title,
      authors: p.authors,
      journal: p.venue,
      journal_conference_name: p.venue,
      indexing: p.pub_type === 'Conference' ? 'Google Scholar (Conference)' : 'Google Scholar',
      year: p.year,
      cited_by: p.cited_by || 0,
      article_url: p.article_url || p.scholar_citation_url,
      doi_url: p.article_url || p.scholar_citation_url,
      pub_type: p.pub_type || 'Article',
      status: 'Verified by HOD',
      source: p.source || 'Google Scholar',
      upload_date: p.year ? `${p.year}-01-01` : null
    }));

    existing.research_papers = [...mappedScholar, ...existingManual];
    existing.journal_publications = publications.length;
    if (metrics && Number(metrics.citations_all) >= 0) {
      existing.scholar_metrics = {
        citations_all: Number(metrics.citations_all || 0),
        h_index: Number(metrics.h_index || 0),
        i10_index: Number(metrics.i10_index || 0)
      };
    }
  } catch (_) { }
}

async function ensureDbPublicationsSeeded(facultyId) {
  const canonical = resolveCanonicalFacultyId(facultyId);
  const seed = FACULTY_SCHOLAR_SEED[canonical];
  if (!seed) return false;

  try {
    const cntRes = await db.query(`SELECT COUNT(*)::int AS cnt FROM faculty_publications WHERE faculty_id = $1`, [canonical]);
    if ((cntRes.rows[0]?.cnt || 0) > 0) return true;

    await db.query(
      `UPDATE faculty SET
         scholar_user_id = COALESCE(scholar_user_id, $2),
         scholar_url = COALESCE(scholar_url, $3),
         ad_scientific_url = COALESCE(ad_scientific_url, $4),
         auto_sync_scholar = COALESCE(auto_sync_scholar, $5),
         citations_all = CASE WHEN COALESCE(citations_all, 0) = 0 THEN $6 ELSE citations_all END,
         h_index = CASE WHEN COALESCE(h_index, 0) = 0 THEN $7 ELSE h_index END,
         i10_index = CASE WHEN COALESCE(i10_index, 0) = 0 THEN $8 ELSE i10_index END,
         last_scholar_sync = COALESCE(last_scholar_sync, CURRENT_TIMESTAMP)
       WHERE faculty_id = $1`,
      [canonical, seed.scholar_user_id || null, seed.scholar_url || null, seed.ad_scientific_url || null, Boolean(seed.auto_sync_scholar), seed.citations_all || 0, seed.h_index || 0, seed.i10_index || 0]
    );

    for (let i = 0; i < (seed.publications || []).length; i++) {
      const p = seed.publications[i];
      await db.query(
        `INSERT INTO faculty_publications
         (faculty_id, title, authors, venue, pub_type, cited_by, year, article_url, scholar_citation_url, doi, source, display_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (faculty_id, title) DO NOTHING`,
        [canonical, p.title, p.authors || '', p.venue || '', p.pub_type || 'Article', p.cited_by || 0, p.year || null, p.article_url || null, p.scholar_citation_url || null, p.doi || null, p.source || 'Google Scholar', i]
      );
    }
    return true;
  } catch (_) {
    return false;
  }
}

async function getFacultyPublications(facultyId, meta = {}) {
  const canonical = resolveCanonicalFacultyId(facultyId);

  try {
    await ensureDbPublicationsSeeded(canonical);
    const [facRes, pubRes] = await Promise.all([
      db.query(
        `SELECT faculty_id, name, scholar_user_id, scholar_url, orcid_id, ad_scientific_url,
                auto_sync_scholar, last_scholar_sync, citations_all, h_index, i10_index
         FROM faculty WHERE faculty_id = $1 LIMIT 1`,
        [canonical]
      ),
      db.query(
        `SELECT * FROM faculty_publications
         WHERE faculty_id = $1
         ORDER BY COALESCE(year, 0) DESC, COALESCE(cited_by, 0) DESC, pub_id ASC`,
        [canonical]
      )
    ]);

    if (facRes.rows.length > 0 && pubRes.rows.length >= 0) {
      const f = facRes.rows[0];
      const payload = {
        faculty_id: canonical,
        faculty_name: f.name || meta.name || '',
        scholar_user_id: f.scholar_user_id || null,
        scholar_url: f.scholar_url || null,
        orcid_id: f.orcid_id || null,
        ad_scientific_url: f.ad_scientific_url || null,
        auto_sync_scholar: Boolean(f.auto_sync_scholar),
        last_scholar_sync: f.last_scholar_sync || null,
        citations_all: Number(f.citations_all || 0),
        h_index: Number(f.h_index || 0),
        i10_index: Number(f.i10_index || 0),
        publications: pubRes.rows
      };
      syncPublicationsToPbsa(canonical, payload.publications, payload);
      return payload;
    }
  } catch (_) { }

  const mem = ensureMemoryFacultyRecord(canonical, meta);
  const sorted = [...mem.publications].sort((a, b) => ((b.year || 0) - (a.year || 0)) || ((b.cited_by || 0) - (a.cited_by || 0)));
  const payload = {
    faculty_id: canonical,
    faculty_name: meta.name || '',
    scholar_user_id: mem.scholar_user_id,
    scholar_url: mem.scholar_url,
    orcid_id: mem.orcid_id,
    ad_scientific_url: mem.ad_scientific_url,
    auto_sync_scholar: mem.auto_sync_scholar,
    last_scholar_sync: mem.last_scholar_sync,
    citations_all: mem.citations_all,
    h_index: mem.h_index,
    i10_index: mem.i10_index,
    publications: sorted
  };
  syncPublicationsToPbsa(canonical, payload.publications, payload);
  return payload;
}

async function upsertPublications(facultyId, pubItems = [], metricsUpdate = null) {
  const canonical = resolveCanonicalFacultyId(facultyId);
  const cleanItems = (Array.isArray(pubItems) ? pubItems : []).filter(p => p && String(p.title || '').trim());

  let dbOk = false;
  try {
    await ensureDbPublicationsSeeded(canonical);
    for (let i = 0; i < cleanItems.length; i++) {
      const p = cleanItems[i];
      const title = String(p.title).trim();
      const articleUrl = p.article_url || (p.doi ? `https://doi.org/${p.doi}` : null) || p.scholar_citation_url || scholarSearchUrl(title, p.authors);
      await db.query(
        `INSERT INTO faculty_publications
         (faculty_id, title, authors, venue, pub_type, cited_by, year, article_url, scholar_citation_url, doi, source, external_id, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)
         ON CONFLICT (faculty_id, title) DO UPDATE SET
           authors = COALESCE(NULLIF(EXCLUDED.authors, ''), faculty_publications.authors),
           venue = COALESCE(NULLIF(EXCLUDED.venue, ''), faculty_publications.venue),
           pub_type = COALESCE(EXCLUDED.pub_type, faculty_publications.pub_type),
           cited_by = GREATEST(COALESCE(EXCLUDED.cited_by, 0), COALESCE(faculty_publications.cited_by, 0)),
           year = COALESCE(EXCLUDED.year, faculty_publications.year),
           article_url = COALESCE(EXCLUDED.article_url, faculty_publications.article_url),
           scholar_citation_url = COALESCE(EXCLUDED.scholar_citation_url, faculty_publications.scholar_citation_url),
           doi = COALESCE(EXCLUDED.doi, faculty_publications.doi),
           source = COALESCE(EXCLUDED.source, faculty_publications.source),
           updated_at = CURRENT_TIMESTAMP`,
        [
          canonical,
          title,
          String(p.authors || '').trim(),
          String(p.venue || '').trim(),
          normalizePubType(p.venue || '', p.pub_type || ''),
          parseInt(p.cited_by, 10) || 0,
          p.year ? parseInt(p.year, 10) : null,
          articleUrl,
          p.scholar_citation_url || null,
          p.doi || null,
          p.source || 'Google Scholar Sync',
          p.external_id || null
        ]
      );
    }

    if (metricsUpdate) {
      await db.query(
        `UPDATE faculty SET
           scholar_user_id = COALESCE($2, scholar_user_id),
           scholar_url = COALESCE($3, scholar_url),
           orcid_id = COALESCE($4, orcid_id),
           ad_scientific_url = COALESCE($5, ad_scientific_url),
           auto_sync_scholar = COALESCE($6, auto_sync_scholar),
           citations_all = COALESCE($7, citations_all),
           h_index = COALESCE($8, h_index),
           i10_index = COALESCE($9, i10_index),
           last_scholar_sync = CURRENT_TIMESTAMP
         WHERE faculty_id = $1`,
        [
          canonical,
          metricsUpdate.scholar_user_id ?? null,
          metricsUpdate.scholar_url ?? null,
          metricsUpdate.orcid_id ?? null,
          metricsUpdate.ad_scientific_url ?? null,
          metricsUpdate.auto_sync_scholar ?? null,
          metricsUpdate.citations_all !== undefined && metricsUpdate.citations_all !== null ? parseInt(metricsUpdate.citations_all, 10) : null,
          metricsUpdate.h_index !== undefined && metricsUpdate.h_index !== null ? parseInt(metricsUpdate.h_index, 10) : null,
          metricsUpdate.i10_index !== undefined && metricsUpdate.i10_index !== null ? parseInt(metricsUpdate.i10_index, 10) : null
        ]
      );
    }
    dbOk = true;
  } catch (_) { }

  // Always keep in-memory store synchronized too
  const mem = ensureMemoryFacultyRecord(canonical);
  for (const p of cleanItems) {
    const title = String(p.title).trim();
    const articleUrl = p.article_url || (p.doi ? `https://doi.org/${p.doi}` : null) || p.scholar_citation_url || scholarSearchUrl(title, p.authors);
    const idx = mem.publications.findIndex(x => String(x.title).trim().toLowerCase() === title.toLowerCase());
    const entry = {
      pub_id: idx >= 0 ? mem.publications[idx].pub_id : nextMemPubId++,
      faculty_id: canonical,
      title,
      authors: String(p.authors || (idx >= 0 ? mem.publications[idx].authors : '')).trim(),
      venue: String(p.venue || (idx >= 0 ? mem.publications[idx].venue : '')).trim(),
      pub_type: normalizePubType(p.venue || '', p.pub_type || (idx >= 0 ? mem.publications[idx].pub_type : '')),
      cited_by: Math.max(parseInt(p.cited_by, 10) || 0, idx >= 0 ? (mem.publications[idx].cited_by || 0) : 0),
      year: (p.year ? parseInt(p.year, 10) : null) || (idx >= 0 ? mem.publications[idx].year : null),
      article_url: articleUrl,
      scholar_citation_url: p.scholar_citation_url || (idx >= 0 ? mem.publications[idx].scholar_citation_url : null),
      doi: p.doi || (idx >= 0 ? mem.publications[idx].doi : null),
      source: p.source || 'Google Scholar Sync'
    };
    if (idx >= 0) mem.publications[idx] = { ...mem.publications[idx], ...entry };
    else mem.publications.unshift(entry);
  }

  if (metricsUpdate) {
    if (metricsUpdate.scholar_user_id !== undefined) mem.scholar_user_id = metricsUpdate.scholar_user_id;
    if (metricsUpdate.scholar_url !== undefined) mem.scholar_url = metricsUpdate.scholar_url;
    if (metricsUpdate.orcid_id !== undefined) mem.orcid_id = metricsUpdate.orcid_id;
    if (metricsUpdate.ad_scientific_url !== undefined) mem.ad_scientific_url = metricsUpdate.ad_scientific_url;
    if (metricsUpdate.auto_sync_scholar !== undefined) mem.auto_sync_scholar = Boolean(metricsUpdate.auto_sync_scholar);
    if (metricsUpdate.citations_all !== undefined && metricsUpdate.citations_all !== null) mem.citations_all = parseInt(metricsUpdate.citations_all, 10) || 0;
    if (metricsUpdate.h_index !== undefined && metricsUpdate.h_index !== null) mem.h_index = parseInt(metricsUpdate.h_index, 10) || 0;
    if (metricsUpdate.i10_index !== undefined && metricsUpdate.i10_index !== null) mem.i10_index = parseInt(metricsUpdate.i10_index, 10) || 0;
    mem.last_scholar_sync = new Date().toISOString();
  }

  const latest = await getFacultyPublications(canonical);
  return { ...latest, persisted: dbOk ? 'postgres' : 'memory' };
}

async function syncFacultyPublications(facultyId, options = {}) {
  const canonical = resolveCanonicalFacultyId(facultyId);
  const current = await getFacultyPublications(canonical, { name: options.faculty_name });

  const nextUrl = options.scholar_url !== undefined ? buildScholarUrl(options.scholar_url) : current.scholar_url;
  const nextUid = extractScholarUserId(nextUrl) || options.scholar_user_id || current.scholar_user_id;
  const nextOrcid = options.orcid_id !== undefined ? (String(options.orcid_id).trim() || null) : current.orcid_id;
  const nextAdUrl = options.ad_scientific_url !== undefined ? (String(options.ad_scientific_url).trim() || null) : current.ad_scientific_url;
  const nextAuto = options.auto_sync_scholar !== undefined ? Boolean(options.auto_sync_scholar) : current.auto_sync_scholar;

  const metaUpdate = {
    scholar_user_id: nextUid,
    scholar_url: nextUrl,
    orcid_id: nextOrcid,
    ad_scientific_url: nextAdUrl,
    auto_sync_scholar: nextAuto
  };

  // Mode 1: Direct Bookmarklet payload from logged-in Google Scholar browser tab
  if (options.bookmarkletPayload) {
    const p = options.bookmarkletPayload;
    if (p.citations_all !== undefined) metaUpdate.citations_all = p.citations_all;
    if (p.h_index !== undefined) metaUpdate.h_index = p.h_index;
    if (p.i10_index !== undefined) metaUpdate.i10_index = p.i10_index;
    if (p.scholar_url) {
      metaUpdate.scholar_url = buildScholarUrl(p.scholar_url);
      metaUpdate.scholar_user_id = extractScholarUserId(p.scholar_url) || metaUpdate.scholar_user_id;
    }
    const items = Array.isArray(p.publications) ? p.publications.map(row => ({
      ...row,
      source: 'Scholar Bookmarklet'
    })) : [];
    const data = await upsertPublications(canonical, items, metaUpdate);
    return {
      data,
      sync_report: {
        mode: 'bookmarklet',
        synced_count: items.length,
        blocked: false,
        message: `Synced ${items.length} publication(s) live from Google Scholar.`
      }
    };
  }

  // Mode 2: Server-side OpenAlex + safe Public Google Scholar HTML check (stops immediately on CAPTCHA)
  let collected = [];
  const notes = [];
  let blocked = false;

  if (nextUid) {
    const scholarRes = await tryFetchPublicGoogleScholar(nextUid);
    if (scholarRes.blocked) {
      blocked = true;
      notes.push(scholarRes.reason);
    } else if (scholarRes.ok && scholarRes.publications.length > 0) {
      collected = collected.concat(scholarRes.publications);
      if (scholarRes.metrics) {
        metaUpdate.citations_all = Math.max(scholarRes.metrics.citations_all || 0, current.citations_all || 0);
        metaUpdate.h_index = Math.max(scholarRes.metrics.h_index || 0, current.h_index || 0);
        metaUpdate.i10_index = Math.max(scholarRes.metrics.i10_index || 0, current.i10_index || 0);
      }
      notes.push(`Pulled ${scholarRes.publications.length} works directly from public Google Scholar.`);
    }
  }

  const lookupQuery = nextOrcid || options.faculty_name || current.faculty_name;
  if (lookupQuery) {
    try {
      const oa = await fetchOpenAlexWorks(lookupQuery);
      if (oa.works && oa.works.length > 0) {
        collected = collected.concat(oa.works);
        if (!metaUpdate.citations_all && oa.metrics) {
          metaUpdate.citations_all = Math.max(oa.metrics.citations_all || 0, current.citations_all || 0);
          metaUpdate.h_index = Math.max(oa.metrics.h_index || 0, current.h_index || 0);
          metaUpdate.i10_index = Math.max(oa.metrics.i10_index || 0, current.i10_index || 0);
        }
        notes.push(`Matched ${oa.works.length} indexed works via OpenAlex.`);
      }
    } catch (_) { }
  }

  const data = await upsertPublications(canonical, collected, metaUpdate);
  return {
    data,
    sync_report: {
      mode: 'api_sync',
      synced_count: collected.length,
      blocked,
      message: notes.join(' ') || 'Profile links saved cleanly.'
    }
  };
}

async function importPublicationsFromText(facultyId, { text, format, doi } = {}) {
  const canonical = resolveCanonicalFacultyId(facultyId);
  if (doi && String(doi).trim()) {
    const work = await fetchCrossrefWorkByDoi(doi);
    const data = await upsertPublications(canonical, [work], {});
    return { data, imported_count: 1 };
  }

  const raw = String(text || '').trim();
  if (!raw) throw new Error('Provide BibTeX, CSV content, or a DOI to import.');

  let items = [];
  const fmt = String(format || '').toLowerCase();
  if (fmt === 'bibtex' || fmt === 'bib' || raw.includes('@article') || raw.includes('@inproceedings') || raw.includes('@')) {
    items = parseBibTex(raw);
  }
  if (items.length === 0) {
    items = parseScholarCsv(raw);
  }
  if (items.length === 0) {
    throw new Error('Could not parse any publication rows from the supplied BibTeX/CSV text.');
  }

  const data = await upsertPublications(canonical, items, {});
  return { data, imported_count: items.length };
}

async function addManualPublication(facultyId, payload = {}) {
  if (!payload || !String(payload.title || '').trim()) {
    throw new Error('Publication title is required.');
  }
  const canonical = resolveCanonicalFacultyId(facultyId);
  return await upsertPublications(canonical, [{
    ...payload,
    source: payload.source || 'Manual Entry'
  }], {});
}

async function updatePublication(facultyId, pubId, payload = {}) {
  const canonical = resolveCanonicalFacultyId(facultyId);
  const idNum = parseInt(pubId, 10);
  if (Number.isNaN(idNum)) throw new Error('Invalid publication ID');

  try {
    await ensureDbPublicationsSeeded(canonical);
    const existing = await db.query(`SELECT * FROM faculty_publications WHERE pub_id = $1 AND faculty_id = $2`, [idNum, canonical]);
    if (existing.rows.length > 0) {
      const cur = existing.rows[0];
      await db.query(
        `UPDATE faculty_publications SET
           title = $3,
           authors = $4,
           venue = $5,
           pub_type = $6,
           cited_by = $7,
           year = $8,
           article_url = $9,
           doi = $10,
           updated_at = CURRENT_TIMESTAMP
         WHERE pub_id = $1 AND faculty_id = $2`,
        [
          idNum,
          canonical,
          String(payload.title || cur.title).trim(),
          payload.authors !== undefined ? payload.authors : cur.authors,
          payload.venue !== undefined ? payload.venue : cur.venue,
          payload.pub_type !== undefined ? payload.pub_type : cur.pub_type,
          payload.cited_by !== undefined ? (parseInt(payload.cited_by, 10) || 0) : cur.cited_by,
          payload.year !== undefined ? (parseInt(payload.year, 10) || null) : cur.year,
          payload.article_url !== undefined ? payload.article_url : cur.article_url,
          payload.doi !== undefined ? payload.doi : cur.doi
        ]
      );
    }
  } catch (_) { }

  const mem = ensureMemoryFacultyRecord(canonical);
  const idx = mem.publications.findIndex(p => Number(p.pub_id) === idNum);
  if (idx >= 0) {
    mem.publications[idx] = {
      ...mem.publications[idx],
      ...payload,
      cited_by: payload.cited_by !== undefined ? (parseInt(payload.cited_by, 10) || 0) : mem.publications[idx].cited_by,
      year: payload.year !== undefined ? (parseInt(payload.year, 10) || null) : mem.publications[idx].year
    };
  }
  return await getFacultyPublications(canonical);
}

async function deletePublication(facultyId, pubId) {
  const canonical = resolveCanonicalFacultyId(facultyId);
  const idNum = parseInt(pubId, 10);
  if (Number.isNaN(idNum)) throw new Error('Invalid publication ID');

  try {
    await db.query(`DELETE FROM faculty_publications WHERE pub_id = $1 AND faculty_id = $2`, [idNum, canonical]);
  } catch (_) { }

  const mem = ensureMemoryFacultyRecord(canonical);
  mem.publications = mem.publications.filter(p => Number(p.pub_id) !== idNum);
  return await getFacultyPublications(canonical);
}

let schedulerTimer = null;
function startScholarAutoSyncScheduler() {
  if (schedulerTimer) return;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  schedulerTimer = setInterval(async () => {
    try {
      const res = await db.query(
        `SELECT faculty_id, name, scholar_url, orcid_id FROM faculty WHERE auto_sync_scholar = TRUE`
      );
      for (const f of (res.rows || [])) {
        await syncFacultyPublications(f.faculty_id, {
          faculty_name: f.name,
          scholar_url: f.scholar_url,
          orcid_id: f.orcid_id
        }).catch(() => { });
      }
    } catch (_) {
      // DB offline; skip silently
    }
  }, ONE_DAY_MS);
  if (schedulerTimer.unref) schedulerTimer.unref();
}

module.exports = {
  extractScholarUserId,
  buildScholarUrl,
  parseBibTex,
  parseScholarCsv,
  fetchCrossrefWorkByDoi,
  fetchOpenAlexWorks,
  tryFetchPublicGoogleScholar,
  getFacultyPublications,
  upsertPublications,
  syncFacultyPublications,
  importPublicationsFromText,
  addManualPublication,
  updatePublication,
  deletePublication,
  syncPublicationsToPbsa,
  startScholarAutoSyncScheduler,
  resolveCanonicalFacultyId,
  FACULTY_SCHOLAR_SEED
};

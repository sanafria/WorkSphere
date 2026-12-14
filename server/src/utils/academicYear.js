/**
 * Shared Academic Year & Roman Numeral Normalization Helpers
 */

const ROMAN_SEM_MAP = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
  VIII: 8
};

/**
 * Normalize academic year strings like "2025-26", "2025 - 26", "2025-2026" -> "2025-2026".
 * Returns null if empty or "ALL".
 */
function normalizeAcademicYear(raw) {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim();
  if (!str || str.toUpperCase() === 'ALL') return null;

  const compact = str.replace(/\s+/g, '');
  const shortMatch = compact.match(/^(\d{4})[-/](\d{2})$/);
  if (shortMatch) {
    const startYear = shortMatch[1];
    const endTwoDigits = shortMatch[2];
    const century = startYear.slice(0, 2);
    return `${startYear}-${century}${endTwoDigits}`;
  }

  const fullMatch = compact.match(/^(\d{4})[-/](\d{4})$/);
  if (fullMatch) {
    return `${fullMatch[1]}-${fullMatch[2]}`;
  }

  return compact;
}

/**
 * Parse Arabic ("1".."8") or Roman ("I".."VIII") semester values into integer 1..8.
 */
function parseSemesterValue(raw) {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim().toUpperCase();
  if (!s) return null;
  if (ROMAN_SEM_MAP[s]) return ROMAN_SEM_MAP[s];
  const cleaned = s.replace(/\bSEMESTER\b|\bSEM\b/gi, '').replace(/(ST|ND|RD|TH)\b/gi, '').replace(/[^A-Z0-9]/g, ' ').trim();
  if (ROMAN_SEM_MAP[cleaned]) return ROMAN_SEM_MAP[cleaned];
  const numMatch = cleaned.match(/\b([1-8])\b/);
  if (numMatch) return parseInt(numMatch[1], 10);
  const romanMatch = cleaned.match(/\b(VIII|VII|III|IV|VI|II|I|V)\b/);
  if (romanMatch && ROMAN_SEM_MAP[romanMatch[1]]) return ROMAN_SEM_MAP[romanMatch[1]];
  return null;
}

module.exports = {
  normalizeAcademicYear,
  parseSemesterValue
};

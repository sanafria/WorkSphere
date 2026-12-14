/**
 * Smart Faculty Name Matcher
 * Resolves free-text faculty names (including variations in titles, punctuation,
 * initials, spelling/maiden names, and multi-instructor comma/slash-separated strings)
 * against the department `faculty` table.
 */

const TITLE_REGEX = /\b(dr|prof|professor|mr|mrs|ms|miss|shri|smt|er|engr)\.?\s*/gi;
const ROLE_TAG_REGEX = /\(\s*(i\/c|ic|incharge|in-charge|co-?instructor|asst|assistant|ise|non-ise)\s*\)/gi;

/**
 * Known spelling / maiden-name / abbreviation aliases mapped to canonical tokens or faculty IDs.
 */
const KNOWN_ALIASES = [
  { pattern: /\b(deepa\b.*\b(bendigeri|kalasad)|bendigeri\b.*\bdeepa|kalasad\b.*\bdeepa)/i, faculty_id: 'ISDT28' },
  { pattern: /\b(tanw?eer|tanveer)\b.*\bahm[ae]d\b/i, faculty_id: 'ISDT16' },
  { pattern: /\b(s\.?\s*r\.?\s*biradar|sangappa\b.*\bbiradar)\b/i, faculty_id: 'ISDT37' },
  { pattern: /\b(p\.?\s*s\.?\s*nikkam|pushpalath?a\b.*\b(nikkam|s\.?\s*n))\b/i, faculty_id: 'ISDT09' },
  { pattern: /\b(j\.?\s*d\.?\s*pujari|jagadeesh\b.*\bpu[ja]{2}ri)\b/i, faculty_id: 'ISDT15' },
  { pattern: /\b(pratibha\b.*\b(nadiger|badiger))\b/i, faculty_id: 'ISDT42' },
  { pattern: /\b(varsha\b.*\bjadhav)\b/i, faculty_id: 'ISDT24' },
  { pattern: /\b(arati\b.*\bnayak)\b/i, faculty_id: 'ISDT32' },
  { pattern: /\b(anita\b.*\bdixit)\b/i, faculty_id: 'ISDT31' },
  { pattern: /\b(sachidanand\b.*\bjoshi)\b/i, faculty_id: 'ISDT33' },
  { pattern: /\b(rajashekhar?appa)\b/i, faculty_id: 'ISDT34' },
  { pattern: /\b(v\.?\s*k\.?\s*parvati|vasudev\b.*\bparvati)\b/i, faculty_id: 'ISDT17' }
];

function normalizeNameForMatch(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(ROLE_TAG_REGEX, ' ')
    .replace(TITLE_REGEX, ' ')
    .replace(/[^a-zA-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function getSignificantTokens(normalized) {
  return normalized.split(' ').filter(t => t.length >= 2);
}

/**
 * Match a single person's name against a list of DB faculty rows [{ faculty_id, name, email? }]
 */
function matchSingleFaculty(rawName, dbFaculty = []) {
  if (!rawName || !Array.isArray(dbFaculty) || dbFaculty.length === 0) return null;
  const trimmed = String(rawName).trim();
  if (!trimmed) return null;

  // 0. Exact faculty_id match
  const byId = dbFaculty.find(f => String(f.faculty_id || '').toUpperCase() === trimmed.toUpperCase());
  if (byId) return byId;

  // 1. Known aliases (handles maiden names, spelling variations, initials)
  for (const alias of KNOWN_ALIASES) {
    if (alias.pattern.test(trimmed)) {
      const found = dbFaculty.find(f => f.faculty_id === alias.faculty_id);
      if (found) return found;
    }
  }

  const normInput = normalizeNameForMatch(trimmed);
  if (!normInput) return null;

  // 2. Exact normalized name match (strips Dr./Prof./Ms. and periods)
  for (const f of dbFaculty) {
    const normF = normalizeNameForMatch(f.name);
    if (normF && normF === normInput) return f;
  }

  // 3. Token-based matching (handles missing/extra middle initials like "Varsha S Jadhav" vs "Varsha Jadhav")
  const inputTokens = getSignificantTokens(normInput);
  if (inputTokens.length === 0) return null;

  let bestMatch = null;
  let bestScore = 0;

  for (const f of dbFaculty) {
    const normF = normalizeNameForMatch(f.name);
    const facTokens = getSignificantTokens(normF);
    if (facTokens.length === 0) continue;

    // Count exact token hits + prefix/initials hits
    let matchedCount = 0;
    for (const it of inputTokens) {
      if (facTokens.some(ft => ft === it || (it.length >= 4 && ft.startsWith(it)) || (ft.length >= 4 && it.startsWith(ft)))) {
        matchedCount++;
      }
    }

    // Require at least 2 significant tokens to match (e.g. first + last name),
    // OR 1 token if the DB faculty name itself only has 1 significant token (e.g. "Rajashekarappa")
    const minRequired = Math.min(2, facTokens.length, inputTokens.length);
    if (matchedCount >= minRequired) {
      // Avoid false positive where only first name matches a different person (e.g. "Dr. Varsha Joshi" vs "Dr. Varsha Jadhav")
      if (inputTokens.length >= 2 && facTokens.length >= 2 && matchedCount < 2) {
        continue;
      }
      const score = matchedCount / Math.max(inputTokens.length, facTokens.length);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = f;
      }
    }
  }

  // 4. Fallback: check email local-part match (e.g. "deepabendigeri12@gmail.com" matches "Deepa Bendigeri")
  if (!bestMatch && inputTokens.length >= 2) {
    for (const f of dbFaculty) {
      if (!f.email) continue;
      const localPart = String(f.email).split('@')[0].toLowerCase().replace(/[^a-z]/g, '');
      if (inputTokens.every(tok => tok.length >= 3 && localPart.includes(tok))) {
        return f;
      }
    }
  }

  return bestMatch;
}

/**
 * Split a potentially multi-faculty string like:
 *   "Prof. Arati S Nayak (I/C), Dr. Varsha S Jadhav"
 *   "Dr Sachidanand S Joshi (I/C), Prof. Arati S Nayak, Dr Rajashekarappa"
 * into primary + assistant + all matched faculty objects.
 */
function matchFacultyList(rawName, dbFaculty = []) {
  if (!rawName || !Array.isArray(dbFaculty) || dbFaculty.length === 0) {
    return { primary: null, assistant: null, all: [] };
  }

  const trimmed = String(rawName).trim();
  if (!trimmed) return { primary: null, assistant: null, all: [] };

  // Split by comma, slash (not inside I/C), semicolon, ampersand, or newline
  const protectedStr = trimmed.replace(/I\/C/gi, 'I_SLASH_C');
  const parts = protectedStr
    .split(/[,;\n&]+|\s+\/\s+|(?<!\bI)\/(?!C\b)/)
    .map(p => p.replace(/I_SLASH_C/g, 'I/C').trim())
    .filter(Boolean);

  const matched = [];
  const seenIds = new Set();

  for (const part of parts) {
    const m = matchSingleFaculty(part, dbFaculty);
    if (m && !seenIds.has(m.faculty_id)) {
      seenIds.add(m.faculty_id);
      matched.push(m);
    }
  }

  // If splitting produced nothing, try matching the whole string
  if (matched.length === 0) {
    const m = matchSingleFaculty(trimmed, dbFaculty);
    if (m) matched.push(m);
  }

  return {
    primary: matched[0] || null,
    assistant: matched[1] || null,
    all: matched
  };
}

/**
 * Check if a timetable entry row's faculty_name or assistant_name mentions a given faculty member.
 * Useful when a lab entry has 3+ instructors (where only 2 fit in faculty_id/assistant_faculty_id)
 * or when legacy rows have NULL faculty_id.
 */
function entryMentionsFaculty(entry, targetFaculty, dbFaculty = []) {
  if (!entry || !targetFaculty) return false;
  const targetId = String(targetFaculty.faculty_id || '').trim();
  if (!targetId) return false;

  if (entry.faculty_id && String(entry.faculty_id) === targetId) return true;
  if (entry.assistant_faculty_id && String(entry.assistant_faculty_id) === targetId) return true;

  const list = dbFaculty.length > 0 ? dbFaculty : [targetFaculty];
  if (entry.faculty_name) {
    const res = matchFacultyList(entry.faculty_name, list);
    if (res.all.some(f => f.faculty_id === targetId)) return true;
  }
  if (entry.assistant_name) {
    const res = matchFacultyList(entry.assistant_name, list);
    if (res.all.some(f => f.faculty_id === targetId)) return true;
  }
  return false;
}

module.exports = {
  normalizeNameForMatch,
  matchSingleFaculty,
  matchFacultyList,
  entryMentionsFaculty
};

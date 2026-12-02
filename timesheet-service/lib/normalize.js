// IDs arrive with stray whitespace and lowercase letters. No usable id = null
export function normalizeId(raw) {
    if (typeof raw !== 'string') return null
    if (raw.trim() === '') return null
    return raw.trim().toUpperCase()
}

// Statuses arrive as 'Active', ' active', 'On Hold'. We want to return one uniform lowercase spelling
export function normalizeStatus(raw) {
    if (typeof raw !== 'string') return 'unknown'
    const status = raw.trim().toLowerCase()
    if (status === 'on hold') return 'on-hold'
    return status
}

// Number('') is 0 and Number(null) is 0, so guard before converting.
export function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  // '$1,250' becomes '1250'.
  const cleaned = value.replaceAll('$', '').replaceAll(',', '').trim();
  if (cleaned === '') return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return n;
}

// Two patterns that answer yes or no: starts like 2026-11-16, or is exactly 11/16/2026.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;
const US_DATE = /^\d{2}\/\d{2}\/\d{4}$/;

// Accepts YYYY-MM-DD, an ISO timestamp, or MM/DD/YYYY. Returns YYYY-MM-DD or null.
export function parseDate(value) {
  if (typeof value !== 'string') return null;
  if (ISO_DATE.test(value)) return value.slice(0, 10);
  if (US_DATE.test(value)) {
    const [month, day, year] = value.split('/');
    return `${year}-${month}-${day}`;
  }
  return null;
}

// Every spelling of yes and no found in the data.
const YES = [true, 'true', 'yes', 1];
const NO = [false, 'false', 'no', 0];

export function parseBillable(value) {
  if (YES.includes(value)) return true;
  if (NO.includes(value)) return false;
  return null;
}

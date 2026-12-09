// Same rule as the server's lib/normalize.js. Duplicated on purpose, for now.
const STATUS_ALIASES = { 'on hold': 'on-hold' };

// REMEMBER: only exported names can be imported; STATUS_ALIASES stays private to this file.
export function normalizeStatus(raw) {
  if (typeof raw !== 'string') return 'unknown';
  const status = raw.trim().toLowerCase();
  return STATUS_ALIASES[status] ?? status;
}

export const STATUS_LABELS = { active: 'Active', 'on-hold': 'On hold', closed: 'Closed', proposed: 'Proposed' };
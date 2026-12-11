import { pool, checkConnection } from './lib/db.js';

import { PgTimeEntryStore } from './lib/pg-time-entry-store.js';

const store = new PgTimeEntryStore();
// console.log(await store.get(`TE-50001`));

const mine = await store.list({ consultantId: 'C-1027', from: '2026-10-01', to: '2026-11-13' });
const ids = mine.items.map((entry) => entry.id);
console.log('filtered:', mine.total, 'entries:', ids.join(' '));
// checkConnection();

// // REMEMBER: $1 is a placeholder; the value travels separately in the array, never in the SQL text.
// const result = await pool.query(
//   'SELECT id, consultant_id, work_date, hours, billable FROM time_entries WHERE id = $1',
//   ['TE-50001'],
// );
// console.log(result.rowCount, 'row');
// console.log(result.rows[0]);

// const row = result.rows[0];
// console.log('hours:', typeof row.hours, '| hours + 1 =', row.hours + 1);
// console.log('work_date as JSON:', JSON.stringify(row.work_date));

// Close the pool's connections so the script can exit.
await pool.end();

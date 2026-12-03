import { loadAll } from './lib/data-store.js';
import { buildEngagementReport } from './lib/report.js';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const data = await loadAll();
const { rows, rejected, acceptedCount } = buildEngagementReport(data);

console.log(`Loaded ${data.timeEntries.length} time entries, ${acceptedCount} accepted, ${rejected.length} rejected.`);

for (const row of rows.slice(0, 5)) {
  const client = row.client.padEnd(22);
  const hours = row.billableHours.toFixed(1).padStart(7);
  const amount = usd.format(row.billableAmount).padStart(12);
  console.log(`${row.engagementId}  ${client} ${hours} h  ${amount}`);
}
console.log(`... ${rows.length} engagements with time logged`);
console.log('Rejected:');
for (const r of rejected) console.log(`  ${r.id}: ${r.reason}`);

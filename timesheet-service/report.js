import { loadAll } from './lib/data-store.js';
import { buildEngagementReport } from './lib/report.js';

const data = await loadAll();
const { rows, rejected, acceptedCount } = buildEngagementReport(data);

console.log(`Loaded ${data.timeEntries.length} time entries, ${acceptedCount} accepted, ${rejected.length} rejected.`);
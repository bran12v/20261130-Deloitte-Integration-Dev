// package imports
import { createApp } from './app.js';
import { loadAll } from './lib/data-store.js'
import { buildEngagementReport, validateEntries } from './lib/report.js'
import { TimeEntryStore } from './lib/time-entry-store.js'

// load in all our data all at once before the server is started. (once at startup.)
const data = await loadAll();
const { accepted } = validateEntries(data);
const { acceptedCount, rejected, rows } = buildEngagementReport(data);
const store = new TimeEntryStore(accepted);

const app = createApp({
    store,
    engagements: data.engagements,
    billingReport: { acceptedCount, rejectedCount: rejected.length, rows }
});

// make the app available on a port
const port = Number(process.env.PORT ?? 3000);
app.listen(port, (error) => {
    if (error) throw error;
    console.log(`timesheet-service listening on http://localhost:${port} (${accepted.length} time entries)`)
});
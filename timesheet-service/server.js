import { createApp } from './app.js';
import { checkConnection } from './lib/db.js';
import { loadEngagements } from './lib/pg-engagements.js';
import { getBillingReport } from './lib/pg-billing-report.js';
import { PgTimeEntryStore } from './lib/pg-time-entry-store.js';

// REMEMBER: check the connection before listen, so a bad DATABASE_URL stops the start.
await checkConnection();

// Engagements change rarely, so load them once, exactly as Week 01 loaded the JSON.
const engagements = await loadEngagements();
const store = new PgTimeEntryStore();

const app = createApp({ store, engagements, getBillingReport });

// Environment variables are always strings, so convert with Number().
const port = Number(process.env.PORT ?? 3000);
app.listen(port, (error) => {
  if (error) throw error;
  console.log(
    `timesheet-service listening on http://localhost:${port} (${engagements.length} engagements from Postgres)`,
  );
});
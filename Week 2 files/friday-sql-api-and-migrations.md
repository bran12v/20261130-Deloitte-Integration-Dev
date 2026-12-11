# Friday Walkthrough — Engagements and the Billing Report from SQL, Then Migrations

## Objective

This handout walks through two pieces of Friday's work on `timesheet-service`, so you can rebuild them on your own and understand each line.

- **Part 1** moves the last two things the API still read from JSON files into Postgres: the list of engagements and the billing report. Two new files do the work, `lib/pg-engagements.js` and `lib/pg-billing-report.js`, and `server.js` changes to use them.
- **Part 2** replaces the "drop everything and rebuild" schema file with **migrations**: numbered SQL files that a small runner applies once per database, in order. The second migration adds two indexes.

## Prerequisites

- Your `timesheet-service` from Friday morning, with `lib/db.js` (the connection pool) and `lib/pg-time-entry-store.js` (`PgTimeEntryStore`) in place.
- The `timesheets` database, created from `db/schema.sql` and loaded from `db/seed.sql`.
- `DATABASE_URL=postgres://admin:1234@localhost:5432/timesheets` in `.env`.
- Node.js 24.15+ or 26.x.

Run every shell command from the `timesheet-service/` folder. Start psql from that folder too, because psql looks for files relative to where it was started.

## Where things stood

After the morning's store swap, time entries were read from and written to Postgres. Two things were not:

- **Engagements** still came from `data/engagements.json`, with its messy values (`"Relecloud  "` with trailing spaces, statuses like `"ACTIVE"`).
- **The billing report** was still computed once, at startup, from the JSON files. An entry you saved through the form went into Postgres, but the dashboard totals never moved, because the report was a finished object built before the server started listening.

## Files in this walkthrough

| File | Change | Purpose |
|------|--------|---------|
| `lib/pg-engagements.js` | Created | `loadEngagements()`: every engagement, in the Week 01 JSON shape, from a join |
| `lib/pg-billing-report.js` | Created | `getBillingReport()`: the billing query, run on every request |
| `app.js` | Modified (2 lines) | Takes a function, `getBillingReport`, and awaits it in the route |
| `server.js` | Modified | Loads engagements from SQL and passes the report function in |
| `db/schema.sql` → `db/migrations/001-initial-schema.sql` | Moved, then edited | The schema as migration 001, without the `DROP` statements |
| `package.json` | Modified (1 line) | A `migrate` script |
| `db/migrate.js` | Created | The migration runner |
| `db/migrations/002-time-entry-indexes.sql` | Created | Two indexes |

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `GET /reports/billing` returns `{}` | The route is missing `await`. `res.json()` of a Promise that has not finished sends an empty object. |
| Report totals arrive as text, such as `"hours": "97.50"` | A `Number(...)` is missing in `getBillingReport`. Postgres `numeric` values arrive in JavaScript as strings. |
| The API stops at startup with a message about `DATABASE_URL` | `checkConnection()` could not reach Postgres. Check that the server is running and that `.env` has the `DATABASE_URL` line above. |
| `npm error Missing script: "migrate"` | The script is not in `package.json`, or you are not in `timesheet-service/`. |
| `Cannot find module ... lib/db.js` when running the migration | `migrate.js` lives in `db/`, so its import is `'../lib/db.js'`, with two dots. |
| `FAILED 001-initial-schema.sql: relation "clients" already exists` | Expected on a database that was built from `schema.sql`. See step 5 of Part 2. |
| `FAILED 002-time-entry-indexes.sql: relation "time_entries_consultant_date_idx" already exists` | The index was created by hand in psql. Drop the index the message names, for example `DROP INDEX time_entries_consultant_date_idx;`, then run `npm run migrate` again. |
---

## Part 1: Engagements and the Billing Report from SQL

**Goal:** The API reads nothing from the `data/` folder. Engagements come from the normalized tables, and the billing report is recomputed on every request, so a new entry shows up in the next report.

### 1. `lib/pg-engagements.js`

Create the file with this content.

```js
import { pool } from './db.js';

// Same shape as the Week 01 JSON objects, so routes/engagements.js does not change.
function toEngagement(row) {
  return {
    id: row.id,
    client: row.client,
    name: row.name,
    practice: row.practice,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    budgetHours: row.budget_hours,
    blendedRate: Number(row.blended_rate),
    ownerId: row.owner_id,
  };
}

export async function loadEngagements() {
  // The client name now comes from the clients table through the foreign key.
  const { rows } = await pool.query(
    `SELECT e.id, c.name AS client, e.name, e.practice, e.status, e.start_date, e.end_date,
            e.budget_hours, e.blended_rate, e.owner_id
       FROM engagements e
       JOIN clients c ON c.id = e.client_id
      ORDER BY e.id`,
  );
  return rows.map(toEngagement);
}
```

What each piece does:

- **`toEngagement` is a row mapper.** The database names its columns in `snake_case` (`start_date`, `owner_id`). The rest of the API expects the Week 01 JSON shape in `camelCase` (`startDate`, `ownerId`). This one function translates, so `routes/engagements.js` and the portal do not change at all. It is the same idea as the row mapper in `PgTimeEntryStore`.
- **The join supplies the client name.** The `engagements` table stores `client_id`, a number. `JOIN clients c ON c.id = e.client_id` follows that foreign key to the `clients` table, and `c.name AS client` returns the name under the field name the API already uses. The name is stored in one place, so it is spelled one way.
- **`Number(row.blended_rate)`.** `blended_rate` is `numeric(8, 2)`. The `pg` library hands `numeric` values to JavaScript as strings, so that no precision is lost without your say. Convert it yourself. `budget_hours` is `integer`, which already arrives as a number.
- **`end_date` can be `NULL`.** It arrives as JavaScript `null` and is sent as JSON `null`. No special handling is needed.
- **It is a startup snapshot, on purpose.** `server.js` calls `loadEngagements()` once, exactly as Week 01 loaded the JSON once. Engagements change rarely, and the routes keep receiving a plain array. The cost: a status you change in psql is not seen by the API until it restarts.

### 2. `lib/pg-billing-report.js`

Create the file with this content. The SQL is the billing query you built in psql in the morning, without its `LIMIT 5`.

```js
import { pool } from './db.js';

// This morning's query from db/queries.sql, minus LIMIT 5: the API returns every engagement.
const BILLING_SQL = `
  SELECT e.id AS engagement_id,
         c.name AS client,
         e.name,
         sum(t.hours) AS hours,
         sum(t.hours) FILTER (WHERE t.billable) AS billable_hours,
         round(sum(t.hours * co.bill_rate) FILTER (WHERE t.billable), 2) AS billable_amount
    FROM time_entries t
    JOIN engagements e ON e.id = t.engagement_id
    JOIN clients c ON c.id = e.client_id
    JOIN consultants co ON co.id = t.consultant_id
   GROUP BY e.id, c.name, e.name
   ORDER BY billable_amount DESC NULLS LAST, e.id`;

// Runs on every request, so an entry POSTed a second ago is already in the totals.
export async function getBillingReport() {
  const [report, count] = await Promise.all([
    pool.query(BILLING_SQL),
    pool.query('SELECT count(*)::int AS accepted FROM time_entries'),
  ]);
  return {
    acceptedCount: count.rows[0].accepted,
    rejectedCount: 0, // constraints refuse bad rows at write time, so nothing is rejected on read
    // REMEMBER: sum() over numeric arrives as a string too, so Number() every aggregate.
    rows: report.rows.map((row) => ({
      engagementId: row.engagement_id,
      client: row.client,
      name: row.name,
      hours: Number(row.hours),
      billableHours: Number(row.billable_hours),
      billableAmount: Number(row.billable_amount),
    })),
  };
}
```

Reading the query:

- **Three joins.** Each time entry is joined to its engagement, the engagement to its client, and the entry to its consultant. The consultant is there for `bill_rate`.
- **`GROUP BY e.id, c.name, e.name`** makes one output row per engagement. `sum(t.hours)` adds up the hours in each group.
- **`FILTER (WHERE t.billable)`** makes an aggregate count only some rows of the group. `sum(t.hours)` is all hours; `sum(t.hours) FILTER (WHERE t.billable)` is billable hours only. One pass over the data gives both.
- **`ORDER BY billable_amount DESC NULLS LAST, e.id`.** Largest amount first. An engagement with no billable time has `NULL` for its amount, and `NULLS LAST` puts those at the bottom instead of the top. `e.id` breaks ties, so the order is the same every time.

Reading the function:

- **No placeholders, and that is fine.** `BILLING_SQL` is a constant. Nothing from the request goes into it, so there is nothing to inject. Placeholders (`$1`) are for values that come from outside.
- **`Promise.all` runs both queries at the same time.** The report and the count do not depend on each other, so neither waits for the other. Each uses its own connection from the pool.
- **`count(*)::int`.** `count(*)` returns a `bigint`, which `pg` also hands over as a string. `::int` casts it to a regular integer in SQL, so it arrives as a number.
- **`Number()` on every aggregate.** `sum` over a `numeric` column is `numeric`, so all three totals are strings until you convert them. For an engagement with no billable time, the two filtered sums are `null`, and `Number(null)` is `0`, so the API reports a zero.
- **`rejectedCount: 0`.** Week 01's report rejected 18 entries while reading messy JSON. Postgres refuses an invalid row when it is written, through the constraints in the schema, so there is never anything to reject when reading. The field stays in the response because the portal and your Postman tests read it.

### 3. `app.js`: a function instead of a finished object

Two lines change. The third argument of the factory is renamed:

```js
export function createApp({ store, engagements, getBillingReport }) {
```

and the report route calls it and awaits the result:

```js
  app.get('/reports/billing', async (req, res) => {
    res.json(await getBillingReport());
  });
```

Before, `createApp` received `billingReport`, an object computed once before the server started, and the route sent that same object forever. Now it receives `getBillingReport`, an async function, and the route calls it on each request. The name changed because a value and a function that produces the value are different things, and a reader should be able to tell which one they are holding.

Two details matter. The handler is now `async`, and the call has `await`. Without the `await`, `res.json()` receives a Promise and sends `{}`.

### 4. `server.js`: what changed and why

Before this step, after the morning's store swap (your comments may differ):

```js
import { createApp } from './app.js';
import { loadAll } from './lib/data-store.js';
import { buildEngagementReport } from './lib/report.js';
import { checkConnection } from './lib/db.js';
import { PgTimeEntryStore } from './lib/pg-time-entry-store.js';

// REMEMBER: check the connection before listen, so a bad DATABASE_URL stops the start.
await checkConnection();

// Engagements and the report still come from JSON for now; only the store moves.
const data = await loadAll();
const { acceptedCount, rejected, rows } = buildEngagementReport(data);
const store = new PgTimeEntryStore();

const app = createApp({
  store,
  engagements: data.engagements,
  billingReport: { acceptedCount, rejectedCount: rejected.length, rows },
});

// Environment variables are always strings, so convert with Number().
const port = Number(process.env.PORT ?? 3000);
app.listen(port, (error) => {
  if (error) throw error;
  console.log(`timesheet-service listening on http://localhost:${port} (time entries in Postgres)`);
});
```

After:

```js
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
```

Line by line:

| Before | After | Why |
|--------|-------|-----|
| `import { loadAll } from './lib/data-store.js'` | `import { loadEngagements } from './lib/pg-engagements.js'` | Engagements come from a query, not a file |
| `import { buildEngagementReport } from './lib/report.js'` | `import { getBillingReport } from './lib/pg-billing-report.js'` | The report is computed by SQL, not by JavaScript over arrays |
| `const data = await loadAll();` | `const engagements = await loadEngagements();` | Still loaded once at startup, but from Postgres |
| `const { acceptedCount, rejected, rows } = buildEngagementReport(data);` | (removed) | Nothing is computed at startup any more |
| `billingReport: { acceptedCount, ... }` | `getBillingReport` | `server.js` hands over the function itself. It does not call it: there are no parentheses |
| `(time entries in Postgres)` | `(${engagements.length} engagements from Postgres)` | The startup line now proves the query ran |

Three things to notice:

- **`getBillingReport` is passed, not called.** `createApp({ store, engagements, getBillingReport })` gives the app the function. The route calls it later, once per request. Writing `getBillingReport()` here would run it once at startup and bring back the frozen report.
- **`app.js` never imports a Postgres file.** `server.js` builds the store, loads the engagements, and picks the report function, then hands all three in. This is **dependency injection**: the app is given what it depends on instead of fetching it. A test can pass `async () => ({ acceptedCount: 0, rejectedCount: 0, rows: [] })` and exercise the route with no database.
- **The API no longer reads `data/`.** `lib/data-store.js`, `lib/report.js`, and the JSON files are unused by the server now. Leave them in place; they are the Week 01 history.

### 5. Check it

1. Save `server.js`. The API terminal (`npm run dev`) restarts and prints:

   ```
   timesheet-service listening on http://localhost:3001 (64 engagements from Postgres)
   ```

2. In Postman, send:

   ```http
   GET http://localhost:3001/reports/billing
   ```

   You should get `200 OK` with `rejectedCount: 0` and 25 rows. On the seed data alone, `acceptedCount` is `302` and the first row is:

   ```json
   {
     "engagementId": "ENG-2225",
     "client": "Coho Vineyards",
     "name": "Coho SOC 2 Readiness",
     "hours": 97.5,
     "billableHours": 90,
     "billableAmount": 26100
   }
   ```

   If you have saved entries of your own today, your count is higher and some totals differ. That is correct.

3. Send `GET http://localhost:3001/engagements/ENG-2213`. It returns `"client": "Relecloud"` and `"status": "active"`. From the JSON files it returned `"Relecloud  "` (two trailing spaces) and `"ACTIVE"`.

4. Now prove the report is live. Note the `acceptedCount` from step 2, then send:

   ```http
   POST http://localhost:3001/time-entries
   Content-Type: application/json

   {
     "consultantId": "C-1027",
     "engagementId": "ENG-2213",
     "date": "2026-12-11",
     "hours": 2,
     "billable": true,
     "description": "Report check"
   }
   ```

   You should get `201 Created` and a new id. Send `GET /reports/billing` again: `acceptedCount` is one higher, and the `ENG-2213` row has 2 more hours. No restart was needed. To put things back, send `DELETE http://localhost:3001/time-entries/<the id you were given>`.

5. Open the portal at `http://localhost:3000/`. The dashboard loads with no code changes.

**Checkpoint:** the startup line says `64 engagements from Postgres`, and a new entry changes the next report.

**Why it works:** the portal, `api.js`, and the routes depend on the HTTP contract: URLs, JSON shapes, and status codes. Storage sits behind the store and two functions. A browser cannot tell what is behind an API, which is the reason to have one.

---

## Part 2: Migrations

**Goal:** The schema is built by numbered SQL files that each run exactly once per database, and a table in the database records which ones have run.

A **migration** is a SQL file that makes one change to the schema. A **runner** applies the files in order and records each one in a **ledger** table. An applied migration is never edited. Every later change is a new file.

**Why:** `db/schema.sql` starts with five `DROP` statements. That made it a good reset button on a practice database. Run against a database with real data, it deletes everything. A migration never destroys data, and it runs once.

### 1. Turn the schema into migration 001

```bash
mkdir db/migrations
mv db/schema.sql db/migrations/001-initial-schema.sql
```

Both commands work in PowerShell too. If `db/schema.sql` was already committed, use `git mv` for the second one, so git records a rename.

Open `db/migrations/001-initial-schema.sql`. Delete the two comment lines and the five `DROP` lines at the top, and put this one line in their place:

```sql
-- 001: the initial schema. Applied once per database by db/migrate.js.
```

The four `CREATE TABLE` statements and the `CREATE SEQUENCE` stay exactly as they were.

### 2. Add the `migrate` script

In `package.json`, add one line to `"scripts"`. Remember the comma on the line before it.

```json
"migrate": "node --env-file=.env db/migrate.js"
```

`--env-file=.env` loads `DATABASE_URL`, the same way `npm run dev` does. A script means the runner starts the same way on every machine.

### 3. Write the runner

Create `db/migrate.js` with this content.

```js
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pool } from '../lib/db.js';

const MIGRATIONS_DIR = join(import.meta.dirname, 'migrations');

// REMEMBER: a file in this ledger never runs again; change the schema with a new numbered file.
await pool.query(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    version    text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
const { rows } = await pool.query('SELECT version FROM schema_migrations');
const applied = new Set(rows.map((row) => row.version));

// Zero-padded names sort correctly as plain strings: 001, 002, ... 010.
const files = (await readdir(MIGRATIONS_DIR)).filter((name) => name.endsWith('.sql')).sort();
const pending = files.filter((name) => !applied.has(name));

for (const file of pending) {
  const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
  const client = await pool.connect();
  try {
    // The migration and its ledger row commit together, or neither does.
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
    await client.query('COMMIT');
    console.log(`applied ${file}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(`FAILED ${file}: ${err.message}`);
    process.exitCode = 1;
    break; // later migrations may depend on this one
  } finally {
    client.release();
  }
}
if (pending.length === 0) console.log(`up to date: ${applied.size} migration(s) already applied`);
await pool.end();
```

The file does two jobs.

**First half: work out what is pending.**

- **`schema_migrations` is the ledger.** One row per applied file, keyed by the file name. `CREATE TABLE IF NOT EXISTS` creates it on the first run against a database and does nothing on every later run. Migration tools such as Flyway, Liquibase, and node-pg-migrate all keep a table like this.
- **`applied` is a `Set`** of the file names already in the ledger, so `applied.has(name)` is one lookup.
- **Order comes from the file names.** `readdir` lists the folder, and `.sort()` orders the names as strings. Zero-padding is what makes that work: `002` sorts before `010`, but `2` would sort after `10`.
- **`pending`** is every `.sql` file whose name is not in the ledger.
- **`import.meta.dirname`** is the folder this file is in, so the runner finds `db/migrations/` no matter which folder you run it from.

**Second half: apply each pending file inside a transaction.**

- **`BEGIN`, `COMMIT`, `ROLLBACK`.** `BEGIN` opens a transaction. `COMMIT` keeps everything since. `ROLLBACK` throws it all away. The file's changes and its ledger row are inside the same transaction, so they are saved together or not at all. A migration that fails halfway leaves no tables and no ledger row. Postgres can roll back `CREATE TABLE`; many databases cannot.
- **`pool.connect()` and `client.release()`.** A transaction lives on one connection. `pool.query` may use a different connection for each statement, so it cannot run a transaction. The runner checks one client out of the pool, runs everything on it, and gives it back in `finally`, whether the migration worked or not. A client that is never released is a connection the pool never gets back.
- **`client.query(sql)` runs the whole file.** A query with no placeholders may contain many statements.
- **`break`.** A failure stops the run, because later migrations may depend on the one that failed.
- **`process.exitCode = 1`.** This tells whatever ran `npm run migrate` that it failed, and still lets `finally` and `pool.end()` run. Calling `process.exit(1)` would cut them off.
- **`await pool.end()`** closes the pool. Without it the script would sit idle until the pool's connections timed out.

### 4. Run it, and read the failure

```bash
npm run migrate
```

On the database you built in the morning, you get:

```
> timesheet-service@1.0.0 migrate
> node --env-file=.env db/migrate.js

FAILED 001-initial-schema.sql: relation "clients" already exists
```

The runner is right to refuse. Your database was built by `schema.sql`, outside the runner, so the ledger is empty and 001 looks pending. Running it fails on the first `CREATE TABLE`, the transaction rolls back, and nothing changes. In psql, `\dt` now shows a fifth table, `schema_migrations`, with no rows.

### 5. Baseline the database

You have two honest options. You could drop the database, recreate it, run every migration, and reseed, which loses every entry saved today. Or you can record that 001 is already applied, which is true: this database was created from exactly that SQL. The second is called **baselining**, and it is what teams do when they adopt migrations on a database that already exists.

In psql, connected to the `timesheets` database:

```sql
INSERT INTO schema_migrations (version) VALUES ('001-initial-schema.sql');
```

```
INSERT 0 1
```

Run `npm run migrate` again:

```
up to date: 1 migration(s) already applied
```

> **Aside — a brand-new database skips this step.** On an empty database, `npm run migrate` applies 001 itself and records it, then applies every later file in order. Then load the data with `psql "postgres://admin:1234@localhost:5432/timesheets" -f db/seed.sql`. This is how a teammate, or a build server, gets the same schema as you.

### 6. Migration 002: two indexes

An **index** is a sorted copy of some columns, with pointers back to the rows, like the index at the back of a book. Without one, Postgres answers a filter by reading every row of the table. With one, it looks up the value and goes straight to the matching rows.

Create `db/migrations/002-time-entry-indexes.sql`:

```sql
-- 002: indexes for the two lookups the API makes most.
-- GET /time-entries?consultantId=...&from=...&to=...
CREATE INDEX time_entries_consultant_date_idx ON time_entries (consultant_id, work_date);
-- REMEMBER: Postgres does not index foreign keys; GET /engagements/:id/time-entries needs this.
CREATE INDEX time_entries_engagement_idx ON time_entries (engagement_id);
```

- **Column order matters in a two-column index.** `(consultant_id, work_date)` is sorted by consultant, then by date within each consultant. "C-1027, September to November" is one continuous stretch of it. The same index serves "all of C-1027". It does not help a query that filters only on `work_date`.
- **Postgres does not index foreign keys for you.** A primary key gets an index automatically. A foreign key such as `engagement_id` does not, until you create one.
- **An index is not free.** Every `INSERT` and `UPDATE` has to maintain it. Add one for a query you can name, not on every column by habit.

### 7. Apply it

```bash
npm run migrate
```

```
applied 002-time-entry-indexes.sql
```

Run it once more and it prints `up to date: 2 migration(s) already applied`. In psql, `\d time_entries` lists both new indexes under the primary key's, and `SELECT * FROM schema_migrations;` shows two rows.

**Checkpoint:** `npm run migrate` prints `up to date: 2 migration(s) already applied`, and `\d time_entries` shows the two new indexes beside the primary key's.

**Why it works:** typing `CREATE INDEX` in psql changes one database, yours. A migration is a file in git, so every teammate's database, the build server's, and production all get the same change, in the same order, and each one records that it has it.

---

## Rules to keep

- **Never edit a migration that has been applied.** It is in the ledger, so it will not run again, and your database would silently differ from everyone else's.
- **Every schema change is a new file** with the next number, zero-padded: `003-...sql`.
- **A migration never destroys data** it was not written to remove. No `DROP TABLE IF EXISTS` at the top.
- **Schema changes go through a migration, not psql.** Use psql to explore and to try a statement out; put the final statement in a file.
- **Convert `numeric` and `bigint` yourself.** They arrive from `pg` as strings: `Number(...)` in JavaScript, or `::int` in the SQL.
- **`await` every async function** before sending its result.

## Check yourself

1. A teammate edits `001-initial-schema.sql` to add a column and runs `npm run migrate`. What happens?
2. Why does the runner use `pool.connect()` instead of `pool.query()` inside the loop?
3. `server.js` passes `getBillingReport` to `createApp`. What would change if it passed `await getBillingReport()` instead?
4. An engagement has time entries, but none are billable. What does the API send for its `billableAmount`, and why?
5. Would the index on `(consultant_id, work_date)` help a query that filters only on `work_date`?

**Answers**

1. Nothing. 001 is in the ledger, so it never runs again, and their database does not get the column. The change belongs in a new file, `003-...sql`.
2. A transaction lives on one connection. `pool.query()` may use a different connection for each statement, so `BEGIN`, the migration, and `COMMIT` could land on three different connections.
3. The report would be computed once at startup and never again, which is the problem Part 1 set out to fix. The route would also fail, because it would try to call an object as a function.
4. `0`. The filtered `sum` has no rows to add, so it is `NULL`, which arrives as `null`, and `Number(null)` is `0`.
5. No. The index is sorted by consultant first, so the dates for one day are scattered across it. That query would need its own index on `work_date`.

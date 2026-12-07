# Project 1: Req Tracker, a Recruiting System for Northlight Talent Partners

You will build a working recruiting system on your own, from an empty folder to a demo, over three weeks: an Express API, a Postgres database, and an Angular client, all running on your laptop. It is the first time you design and ship a whole system instead of finishing exercises inside one.

**What a recruiting system is.** A staffing agency's recruiting system is where its recruiters live. It answers three questions: *who are we hiring for* (clients), *who owns each opening there* (hiring managers), and *which roles are we trying to fill, and how close are we* (requisitions moving through the hiring funnel). The agency earns a placement fee when a requisition is filled, so the funnel is also its revenue forecast. Week 08 of this program is Salesforce development. Salesforce has no standard object for a requisition; staffing firms that run on Salesforce build these three as custom objects joined by lookup relationships, with the status as a picklist and the funnel as a summary report. When you open a Salesforce org in Week 08, you will already know that data model, because you built it here.

---

## The Scenario

Northlight Talent Partners is a staffing agency that places engineers, nurses, analysts, project managers, and warehouse supervisors with mid-size employers. Its recruiters have tracked everything in a shared spreadsheet for six years. Leadership wants a real system: one place to see every client, the hiring managers there, and every requisition in flight, plus a hiring-funnel view that shows how much placement-fee revenue sits in each status.

You are the engineer. Recruiting Operations has handed you a full export of the old tracker (`resources/`), with a note warning that the data is messy. Your system must import that export, clean what can be cleaned, reject what cannot, and report exactly what it did.

---

## Prerequisites

- **Tools:** Node.js 26 LTS (24.15 or later also works), Postgres 18, Postman, VS Code, Git, and a GitHub account. These are the tools you installed in Weeks 01 and 02.
- **Pinned packages:** use exactly these versions, with `--save-exact`:

| Where | Install command |
|-------|-----------------|
| `api/` | `npm install express@5.3.0 zod@4.6.7 pg@8.23.1 --save-exact` |
| `api/` | `npm install prettier@3.10.1 --save-dev --save-exact` |
| `web/` | `npx @angular/cli@22.2.7 new web --test-runner=karma --style=css --ssr=false --skip-install`, run from `recruiting-project/` |
| `web/` | `npm install @angular/common@22.2.6 @angular/compiler@22.2.6 @angular/core@22.2.6 @angular/forms@22.2.6 @angular/platform-browser@22.2.6 @angular/router@22.2.6 @angular/build@22.2.7 @angular/cli@22.2.7 @angular/compiler-cli@22.2.6 --save-exact`, run from `web/`. This one command installs everything; do not run a plain `npm install` first |
| `web/` | `npm install @angular/material@22.2.6 @angular/cdk@22.2.6 --save-exact`, then `npx ng add @angular/material@22.2.6 --theme=azure-blue --skip-confirmation` |

> **Where to do this project.** Create a new **private** GitHub repository named `recruiting-project`, separate from `mean-labs`, and clone it **beside** your `mean-labs` folder, not inside it. It holds two projects, `api/` and `web/`, plus your `README.md` and `DESIGN.md` at the root. It becomes a portfolio piece, so commit early and often with meaningful messages.

```
recruiting-project/
├── README.md          # how to run it from a clean clone
├── DESIGN.md          # ERD, endpoint table, design decisions
├── .gitignore         # node_modules/, .env, dist/, .angular/
├── api/               # Express 5 + pg
│   ├── data/          # the four export files, copied unchanged
│   └── db/migrations/ # 001-..., 002-...
└── web/               # Angular 22
```

Inside `api/` and `web/`, organize files the way the Week 01–03 lectures did (`app.js`, `server.js`, `routes/`, `lib/`, `middleware/`; Angular feature folders). You decide the details.

---

## The Data Model

```
┌──────────────────────┐ 1          * ┌──────────────────────┐
│       clients        │─────────────▶│   hiring managers    │
│  CLT-1001 ...        │              │  HMG-2001 ...        │
└──────────────────────┘              └──────────────────────┘
           │ 1                                   ▲ 0..1
           │                                     │ hiring manager
           │ *                                   │
┌──────────────────────┐                         │
│     requisitions     │─────────────────────────┘
│  REQ-3001 ...        │ *
└──────────────────────┘
```

- A **client** has many hiring managers and many requisitions (two one-to-many relationships).
- A **requisition** belongs to exactly one client, and may name one **hiring manager** (a many-to-one relationship), who must work at that same client.

### Data dictionary

The JSON field names below are the API contract. Column names in Postgres are yours to choose (snake_case, as in Week 02). Every resource also has server-managed `createdAt` and `updatedAt` timestamps.

**Client**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `CLT-` followed by 4 digits; issued by the database for new clients |
| `name` | string | Required, 1–120 characters, trimmed; **unique ignoring case** (`Vireo Housing Authority` and `vireo housing authority` are the same client) |
| `industry` | string or null | One of `Technology`, `Healthcare`, `Finance`, `Manufacturing`, `Retail`, `Logistics`, `Energy`, `Public Sector` |
| `type` | string | One of `Active`, `Prospect`, `Strategic` |
| `website` | string or null | Up to 200 characters |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `annualHiringBudget` | number or null | Whole dollars, ≥ 0 |

**Hiring manager**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `HMG-` + 4 digits |
| `clientId` | string | Required; must reference an existing client |
| `firstName`, `lastName` | string | Required, 1–60 characters, trimmed |
| `email` | string or null | Valid email, stored lowercase, **unique** when present |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `title` | string or null | Up to 100 characters |

**Requisition**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `REQ-` + 4 digits |
| `clientId` | string | Required; must reference an existing client |
| `clientName` | string | Read-only; returned on every read (a join), ignored on writes |
| `hiringManagerId` | string or null | If present, must be a hiring manager **at the same client** |
| `title` | string | Required, 1–120 characters |
| `status` | string | One of `Open`, `Sourcing`, `Interviewing`, `Offer Extended`, `Filled`, `Closed Unfilled`, in that funnel order. The first four are **open** |
| `placementFee` | number | Required, ≥ 0, at most 2 decimal places; **`Filled` requires `placementFee > 0`** |
| `targetStartDate` | string | `YYYY-MM-DD` |

> **Aside — Why fix the contract before you write code.** In a real team, the API contract is what the front-end developer, the tester, and the integration partner build against while you are still writing the back end. Fixing field names on day one also means the instructor can test every trainee's API with the same requests. Inside that contract every decision is yours: table names, how you enforce "unique ignoring case", where each rule lives (zod, SQL constraint, or both), and how you structure the code.

---

## Importing the Legacy Export

Your `npm run seed` script reads the four files from `api/data/`, normalizes every record, and inserts the survivors **in one transaction**. Either the whole import lands or none of it does. Running it twice must give the same result, so it deletes existing rows first (requisitions, then hiring managers, then clients) inside the same transaction. Touchpoints are imported only if you build that stretch goal.

Process each file in order (clients, then hiring managers, then requisitions) and each record in file order. Apply these rules exactly, because the expected counts below depend on them.

**Every record:** trim every string; a string that is empty after trimming counts as missing.

**Clients**
1. `name` missing: reject as `missing_field`.
2. Same name as a client already kept, ignoring case: **merge**. Do not insert it. Remember that its id now means the kept client's id, because hiring managers and requisitions in the later files still point at the duplicate's id.
3. `industry`: match the list ignoring case. Missing or unrecognized: `null`.
4. `type`: match the list ignoring case. Missing or unrecognized: `Prospect`.
5. `annualHiringBudget`: a number, or a string such as `"$1,785,000"`; strip `$` and `,` before converting. Missing: `null`.
6. `phone`: keep only the digits. If 11 digits starting with `1`, drop the `1`. Exactly 10 digits: format as `NNN-NNN-NNNN`. Anything else: `null`.

**Hiring managers**
1. `firstName` or `lastName` missing: reject as `missing_field`.
2. Replace a merged client id with the kept client's id. If the client still does not exist: reject as `unknown_client`.
3. `email`: lowercase. Missing: `null`. Already used by a hiring manager you kept: reject as `duplicate_email`.
4. `phone`: the client phone rule.

**Requisitions**
1. `title`, `status`, `placementFee`, or `targetStartDate` missing: reject as `missing_field`.
2. Replace a merged client id with the kept client's id. Unknown client: reject as `unknown_client`.
3. `status`: replace `-` and `_` with spaces, collapse repeated spaces, then match the list ignoring case. No match: reject as `invalid_status`.
4. `placementFee`: the `annualHiringBudget` conversion. Negative: reject as `negative_amount`. `Filled` with `0`: reject as `filled_zero` (the export has none, but the rule exists).
5. `targetStartDate`: accept `YYYY-MM-DD`, an ISO timestamp (keep the first 10 characters), or `MM/DD/YYYY`.
6. `hiringManagerId`: if it names a hiring manager you did not keep, or a hiring manager at a different client (after merging), set it to `null` and count it as **cleared**. The requisition itself still loads.

### Expected result

Your seed script prints a summary. The wording is yours, but the numbers must match:

```
clients:            64 read,  60 loaded, 4 merged into an existing client
hiring managers:   301 read, 289 loaded, 12 rejected (missing_field 3, unknown_client 6, duplicate_email 3)
requisitions:      200 read, 188 loaded, 12 rejected (missing_field 4, unknown_client 3, invalid_status 2, negative_amount 3)
                   8 hiring managers cleared
```

Two more checks after seeding. The merged client `Vireo Housing Authority` (`CLT-1036`) has **6** hiring managers and **4** requisitions, including `HMG-2082`, `REQ-3059`, and `REQ-3103`, which the export filed under its duplicate `CLT-1061`. And `HMG-2177`, whose email is an uppercase copy of `HMG-2092`'s, is rejected.

> **Aside — Merge, reject, or repair.** Each rule above is a business decision, made here on Recruiting Operations' behalf. Merging duplicates keeps the history attached to both copies. Rejecting an orphan hiring manager loses a person, but inventing a client for them would be worse. Clearing a bad hiring manager keeps a real requisition in the funnel. Real migrations always produce a list like this, and the engineer who writes it down, and prints counts that prove it ran, is the one people trust. In `DESIGN.md`, name one rule you would push back on and say why.

> **Tip:** write the normalization as pure functions in their own module (`lib/normalize.js`) the first week, while the API still runs in memory. Your seed script imports the same module in Week 02 Friday. This is the move Week 01's `lib/normalize.js` and Week 02's Postgres store made: the rules stay put, only the storage changes.

---

## API Requirements (`api/`)

Use the Week 01–02 architecture: an app factory (`createApp`) that does not listen, a `server.js` that does, one router per resource, async store classes with the same method names in memory and in Postgres, zod schemas shared by `POST` and `PUT`, custom error classes, and one error-handling middleware. Configuration comes from `.env` through `node --env-file` (`PORT`, `DATABASE_URL`, `CORS_ORIGIN`); commit `.env.example`, never `.env`.

### Endpoints

| Method and path | Success | Notes |
|-----------------|---------|-------|
| `GET /health` | 200 | `{ "status": "ok" }` |
| `GET /clients` | 200 | `?q=` (case-insensitive name contains), `?industry=`, `?type=`, `?limit=`, `?offset=` |
| `GET /clients/:id` | 200 | |
| `GET /clients/:id/hiring-managers` | 200 | `{ count, items }` for one client |
| `GET /clients/:id/requisitions` | 200 | `{ count, items }` for one client |
| `POST /clients` | 201 | `Location` header |
| `PUT /clients/:id` | 200 | Full replace |
| `DELETE /clients/:id` | 204 | **409** while the client has hiring managers or requisitions |
| `GET /hiring-managers` | 200 | `?clientId=`, `?q=` (first or last name contains), `?limit=`, `?offset=` |
| `GET /hiring-managers/:id`, `POST /hiring-managers`, `PUT /hiring-managers/:id` | 200 / 201 / 200 | |
| `DELETE /hiring-managers/:id` | 204 | Requisitions that named this hiring manager keep loading, with `hiringManagerId: null` |
| `GET /requisitions` | 200 | `?status=`, `?clientId=`, `?limit=`, `?offset=` |
| `GET /requisitions/:id`, `POST /requisitions`, `PUT /requisitions/:id`, `DELETE /requisitions/:id` | 200 / 201 / 200 / 204 | |
| `GET /reports/hiring-funnel` | 200 | See below |

**Pagination.** Paged lists return `{ count, total, limit, offset, items }`, as in Week 01. Default `limit` 20, maximum 200, minimum 1; `offset` ≥ 0; anything else is a 400. Sort by a stable order (name then id for clients and hiring managers, `targetStartDate` then id for requisitions) so paging never repeats or skips a row.

**Status codes.** Use the Week 01 contract: 400 for any bad input (`{ "error": "validation_failed", "field": "...", "message": "..." }`), 404 for an unknown id, 409 when the request is well-formed but breaks a business rule or a uniqueness rule, 500 only for bugs. Specifically:

| Situation | Status | `field` |
|-----------|--------|---------|
| `clientId` that does not exist on a hiring manager or requisition | 400 | `clientId` |
| `hiringManagerId` that does not exist, or works at another client | 400 | `hiringManagerId` |
| Client name already taken (ignoring case) | 409 | |
| Hiring manager email already taken | 409 | |
| `Filled` with `placementFee` 0 | 409 | |
| Deleting a client that still has hiring managers or requisitions | 409 | |
| A query parameter repeated (`?status=a&status=b`) | 400 | the parameter |

### The hiring funnel report

`GET /reports/hiring-funnel` is computed in SQL with `GROUP BY`, not in JavaScript. It returns all six statuses in funnel order, **including statuses with no requisitions** (count 0, amount 0), plus open totals. `amount` is the sum of `placementFee`, and `open` totals the four open statuses, not only the one named `Open`:

```json
{
  "statuses": [
    { "status": "Open", "count": 27, "amount": 580500 },
    { "status": "Sourcing", "count": 23, "amount": 470500 },
    { "status": "Interviewing", "count": 29, "amount": 631000 },
    { "status": "Offer Extended", "count": 14, "amount": 325000 },
    { "status": "Filled", "count": 53, "amount": 1228000 },
    { "status": "Closed Unfilled", "count": 42, "amount": 1013500 }
  ],
  "open": { "count": 93, "amount": 2007000 }
}
```

These are the numbers for a freshly seeded database. `count` and `amount` are JSON numbers, not strings.

> **Aside — Why the report belongs in SQL.** You could fetch 188 rows and `reduce` them in JavaScript, and with 188 rows it would even be fast. But the database already has the rows, an index, and an engine built for set-based aggregation. Week 02 Thursday rebuilt the billing report as one query for the same reason. The hard part is the zero rows: `GROUP BY` only produces groups for values that exist. A small list of the six statuses, `LEFT JOIN`ed to requisitions, is one way to solve it.

### Database

- Database `recruiting`, owned by the `mean` role from Week 02. Create it once with `psql -U postgres -c "CREATE DATABASE recruiting OWNER mean"`. `DATABASE_URL=postgres://mean:mean@localhost:5432/recruiting`.
- Schema changes live in numbered migration files run by your own runner (`npm run migrate`), as in Week 02 Friday: `001-...sql` for tables, keys, `CHECK`, `UNIQUE`, and foreign keys; `002-...sql` for indexes on every foreign-key column.
- New ids come from sequences, as Week 02 did with `TE-` ids. Start each sequence above the highest id in the export (clients 1101, hiring managers 2401, requisitions 3301) so new rows never collide with imported ones.
- Every query is parameterized (`$1`, `$2`). No string-built SQL anywhere.
- Enforce every rule you can in the schema as well as in zod. The database is the last line of defense when someone bypasses the API.

> **Tip:** two constraints in this schema go beyond Week 02's examples. "Unique ignoring case" is a unique index on an expression: `CREATE UNIQUE INDEX clients_name_lower_key ON clients (lower(name));`. "Clear the hiring manager when the hiring manager is deleted" is a foreign-key action: `REFERENCES hiring_managers (id) ON DELETE SET NULL`. "The hiring manager works at the same client" cannot be a simple `CHECK`, because it involves two tables, so the API enforces it.

---

## Front-End Requirements (`web/`)

An Angular 22 standalone application, built the Week 03 way: signals for component state, `inject()` for services, typed models in a `models.ts`, `HttpClient` services, typed reactive forms, the built-in control flow (`@if`, `@for`), Angular Material, and `environment.ts` holding `apiBaseUrl: 'http://localhost:3000'`.

### Pages

| Route | Page | Must do |
|-------|------|---------|
| `/` | Redirect | To `/dashboard` |
| `/dashboard` | Hiring funnel dashboard (**lazy-loaded**) | One card per status with count and placement fees (`currency` pipe), open totals; each card links to the requisitions list filtered by that status |
| `/clients` | Clients list | Material table with sort and paginator; name search; industry filter; row click opens the detail; "New client" button |
| `/clients/new`, `/clients/:id/edit` | Client form | Create and edit; native `<select>` for industry and type |
| `/clients/:id` | Client detail | Client fields; **its hiring managers** and **its requisitions** in two tables; Edit, Delete, Add hiring manager, Add requisition |
| `/clients/:id/hiring-managers/new`, `/hiring-managers/:id/edit` | Hiring manager form | Create (client pre-filled from the route) and edit |
| `/requisitions` | Requisitions list | Material table with sort and paginator; status filter that also reads `?status=` from the URL; client name links to the client |
| `/requisitions/new`, `/requisitions/:id/edit` | Requisition form | Client `<select>`; a hiring-manager `<select>` that **reloads with the chosen client's hiring managers** whenever the client changes; native `<input type="date">` for the target start date |
| `**` | Not found | |

### Behavior

- **Forms.** Client-side validators mirror the data dictionary (required, lengths, `placementFee ≥ 0`, phone pattern). When the API answers 400 or 409, the message appears on the matching control (`setErrors`), not only in a banner. A form with unsaved changes asks before navigating away (`canDeactivate`).
- **Deletes.** Confirm in a `MatDialog`. A 409 (a client that still has hiring managers) appears as a readable `MatSnackBar` message, not as a silent failure.
- **States.** Every list shows a loading state, an empty state ("No requisitions in Offer Extended"), and an error state. Rendering never throws on a `null` phone, a `null` industry, or a missing hiring manager.
- **Interceptor.** One functional interceptor prefixes `apiBaseUrl` onto relative URLs and shows a snackbar when the API is unreachable (status 0) or answers 5xx.
- **Formatting.** Money with the `currency` pipe, dates with the `date` pipe.

> **Aside — The dependent dropdown.** The hiring-manager list depends on the client. Every time the client control changes, fetch that client's hiring managers and drop any response still in flight for the previous client. Week 03 Wednesday taught the operator built for exactly this: `switchMap`. Also clear the selected hiring manager when the client changes, or you will submit a hiring manager from the wrong client and meet your own 400.

---

## Testing Requirements

- **API: checked by hand in Postman.** Against a freshly seeded database, send at least one request to every endpoint and one for every row of the status-code table above, and confirm the status code and body. Nothing from Postman is submitted; the instructor repeats a sample of these requests when grading.
- **Web: Jasmine specs** that pass with `npx ng test --watch=false --browsers=ChromeHeadless`: at least **8** `it` blocks across at least **3** spec files, covering all three styles from Week 03 Thursday:
  1. a pure function, tested as a function (for example, a helper that totals the open statuses or picks a status's badge color);
  2. a component with `TestBed` (for example, the dashboard renders one card per status from a stubbed service);
  3. a service with `HttpTestingController` (for example, `list({ q: 'vireo' })` sends `GET /clients?q=vireo`).
- Name every `it` as a full sentence. Edge cases first.

---

## Documentation Requirements

**`README.md`** at the repo root: what the system is, prerequisites with versions, and the exact steps from a clean clone to a running app: create the database, copy `.env.example` to `.env`, `npm install`, `npm run migrate`, `npm run seed`, start the API, start the web app. A reviewer follows it word for word on demo day.

**`DESIGN.md`** at the repo root:
1. An ASCII diagram of your tables, keys, and foreign keys.
2. Your endpoint table.
3. At least **six design decisions**, each stated in one sentence with a one-sentence justification. Choose from these or add your own:
   - Where each business rule is enforced (zod, SQL, or both), and why.
   - `ON DELETE SET NULL` versus blocking the delete of a hiring manager who is named on a requisition.
   - What happens to a hiring manager's requisitions when the hiring manager moves to another client (`PUT` with a new `clientId`).
   - Filtering in SQL versus in JavaScript, for one specific endpoint.
   - Client-side versus server-side sorting and paging in the Material tables.
   - Signal versus observable for one specific piece of state in the Angular app.
   - One import rule you would push back on with Recruiting Operations.

---

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `placementFee` comes back as `"24000.00"` and the dashboard total reads `0580500.00…` | `pg` returns `numeric` as a string. Convert in your row mapper with `Number(...)`, as Week 02 Friday did for hours. |
| A target start date comes back one day earlier than you stored | The `DATE` time-zone trap. Register the `DATE` type parser that returns the raw string, as in Week 02 Friday. |
| `total` or `count` is a string | `count(*)` is `bigint`. Cast in SQL: `count(*)::int`. |
| Seed fails with `23503` on hiring managers | Insert clients before hiring managers, and hiring managers before requisitions, and merge duplicate client ids *before* checking that the client exists. |
| Seed reports 11 hiring managers cleared instead of 8 | You compared the hiring manager's client with the requisition's client *before* replacing the requisition's merged client id. Replace first, then compare. |
| `duplicate key value violates unique constraint "clients_name_lower_key"` reaches the caller as 500 | Map Postgres error code `23505` to a 409 in your error handler, alongside the `23503` mapping from Week 02. |
| New client ids skip a number (`CLT-1102` after a failed insert) | Normal. Sequences are not rolled back with a failed transaction. Ids are identifiers, not counters. |
| Browser console: `blocked by CORS policy` | `CORS_ORIGIN=http://localhost:4200` in the API's `.env`, and the middleware answers `OPTIONS` with 204. Postman works either way, because only browsers enforce CORS. |
| `?status=Sourcing&status=Interviewing` returns 500 | Express 5 parses a repeated key into an array. Reject anything that is not a single string with a 400. |
| The hiring-manager dropdown shows the previous client's people | Use `switchMap` on the client control's `valueChanges`, and reset the hiring-manager control. |
| Material table does not sort or page | Assign `dataSource.sort` and `dataSource.paginator` in `ngAfterViewInit`, from `viewChild.required(MatSort)` and `viewChild.required(MatPaginator)`, as in Week 03 Friday. In the constructor the template does not exist yet. |
| `npm install` after `ng new` fails with `ERESOLVE` | Pin the Angular packages right after `ng new --skip-install`, before the first plain `npm install`, exactly in the order shown under Prerequisites. |
| A `POST /clients` that returned 201 earlier now returns 409 | You sent the same client name twice, and names are unique ignoring case. Change the name, or run `npm run seed` to start from clean data. |

---

## Stretch Goals

None of these is required to pass. Each is genuinely hard, and a finished one counts in your favor at grading.

1. **Touchpoints.** Import `touchpoints.json`. Reject a touchpoint whose hiring manager was not kept (`unknown_hiring_manager`), clear a `requisitionId` that was not kept, match `type` (`Call`, `Email`, `Meeting`) ignoring case, and accept `occurredAt` as an ISO timestamp or as `YYYY-MM-DD HH:mm` in UTC. Expect 420 read, 405 loaded, 15 rejected, 7 requisition links cleared. Then add `/hiring-managers/:id/touchpoints` and `POST /touchpoints`, and build a hiring manager detail page with a timeline.
2. **Kanban hiring board.** Requisitions as cards in status columns, moved with buttons or drag-and-drop, with an optimistic update that rolls back when the API refuses (a `Filled` requisition with `placementFee` 0).
3. **Optimistic concurrency.** `PUT` requires the `updatedAt` the client last saw. If the row changed since, answer 409 and show "Someone else edited this client" in the form.
4. **API specs with Jasmine and supertest.** Call `createApp` with an in-memory store and cover the status-code table.
5. **Server-side paging and sorting** for requisitions, driven by the Material paginator and sort events.
6. **Run it in containers.** After Week 04 Tuesday, a `compose.yaml` that starts Postgres, runs migrations and the seed, and serves the API and the built Angular app behind nginx.

---

## What to Turn In

- **Deliverables:**
  1. The `recruiting-project` GitHub repository, with `api/`, `web/`, `README.md`, and `DESIGN.md`.
  2. A 3–5 minute live demo on Week 04 Friday afternoon, from a freshly seeded database: run the seed and show its summary, walk the UI from the status dashboard to a record and its parent, create a record with the dependent person dropdown, and show `ng test` passing. Expect one question about your `DESIGN.md`.
- **Submission:** add your instructor as a collaborator on the private repository and submit its URL. The commit at the code-freeze time your instructor announces is the one graded.
- **Done when:**
  - [ ] Following `README.md` from a clean clone produces a running API and web app.
  - [ ] `npm run seed` prints the expected counts.
  - [ ] `GET /reports/hiring-funnel` matches the numbers above on a fresh seed.
  - [ ] `npx ng test --watch=false --browsers=ChromeHeadless` passes with at least 8 specs.
  - [ ] Every page in the Pages table works, including delete with a 409, a server error shown on a form field, and the dependent hiring-manager dropdown.
  - [ ] `DESIGN.md` states at least six decisions with justifications.

---

## Quick Command Reference

| Command (directory) | What it does |
|---------------------|--------------|
| `npm run dev` (`api/`) | Start the API with `--watch` and `--env-file=.env` |
| `npm run migrate` (`api/`) | Apply pending migrations |
| `npm run seed` (`api/`) | Reload the export into a clean database |
| `psql -U mean -d recruiting` | Open a SQL prompt on the project database |
| `npx ng serve` (`web/`) | Serve the Angular app on `http://localhost:4200` |
| `npx ng test --watch=false --browsers=ChromeHeadless` (`web/`) | Run the Jasmine specs once in headless Chrome |
| `npx ng build` (`web/`) | Production build; catches template type errors `serve` may let slide |

---

## Troubleshooting

- **The API starts, then exits with `ECONNREFUSED 127.0.0.1:5432`.** Postgres is not running, or `DATABASE_URL` points at the wrong port. Start the Postgres service, and check `.env`.
- **`password authentication failed for user "mean"`.** The role exists with a different password, or not at all. Recreate it as the Week 02 Thursday lecture did, then `CREATE DATABASE recruiting OWNER mean`.
- **`relation "clients" does not exist`.** You seeded before migrating, or migrated a different database. Run `npm run migrate`, then `npm run seed`.
- **The Angular app shows the error snackbar on every page.** The API is not running on the port in `environment.ts`, or CORS is refusing the request. Open the browser's Network tab: a request with status 0 and a CORS message in the Console means CORS; `ERR_CONNECTION_REFUSED` means the API is down.
- **Stuck for more than 30 minutes on one thing.** Write down what you expected, what happened, and what you tried, then ask. That habit is part of the job, not a failure.

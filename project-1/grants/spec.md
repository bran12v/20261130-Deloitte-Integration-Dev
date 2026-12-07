# Project 1: Grant Tracker, a Grants Management System for Riverside Community Partners

You will build a working grants management system on your own, from an empty folder to a demo, over three weeks: an Express API, a Postgres database, and an Angular client, all running on your laptop. It is the first time you design and ship a whole system instead of finishing exercises inside one.

**What a grants management system is.** A grants management system is where a nonprofit's development office lives. It answers three questions: *who funds work like ours* (funders: private foundations and government agencies), *who do we talk to there* (program officers), and *what have we asked each funder for, and where does each request stand* (applications moving from a draft, through submission, review, and due diligence, to a decision). Week 08 of this program is Salesforce development. The Salesforce Developer Edition org you use there has no standard object for a grant application, so in Week 08 you would build these three as custom objects: an application with lookup relationships to its funder and its program officer, a picklist for the application status, and a summary report like the one you build here. The pattern is the one Salesforce's own sales objects use, so when you open a Salesforce org in Week 08 you will already know how to model it.

---

## The Scenario

Riverside Community Partners is a nonprofit that runs food security, housing, workforce, and youth programs across three counties, and most of its budget comes from grants. Its development office has tracked every funder and every request in a shared spreadsheet for six years. The executive director and the board want a real system: one place to see every funder, the program officers there, and every application in flight, plus a grant pipeline view that shows how much money is requested in each status.

You are the engineer. The Development Office has handed you a full export of the old tracker (`resources/`), with a note warning that the data is messy. Your system must import that export, clean what can be cleaned, reject what cannot, and report exactly what it did.

---

## Prerequisites

- **Tools:** Node.js 26 LTS (24.15 or later also works), Postgres 18, Postman, VS Code, Git, and a GitHub account. These are the tools you installed in Weeks 01 and 02.
- **Pinned packages:** use exactly these versions, with `--save-exact`:

| Where | Install command |
|-------|-----------------|
| `api/` | `npm install express@5.3.0 zod@4.6.7 pg@8.23.1 --save-exact` |
| `api/` | `npm install prettier@3.10.1 --save-dev --save-exact` |
| `web/` | `npx @angular/cli@22.2.7 new web --test-runner=karma --style=css --ssr=false --skip-install`, run from `grants-project/` |
| `web/` | `npm install @angular/common@22.2.6 @angular/compiler@22.2.6 @angular/core@22.2.6 @angular/forms@22.2.6 @angular/platform-browser@22.2.6 @angular/router@22.2.6 @angular/build@22.2.7 @angular/cli@22.2.7 @angular/compiler-cli@22.2.6 --save-exact`, run from `web/`. This one command installs everything; do not run a plain `npm install` first |
| `web/` | `npm install @angular/material@22.2.6 @angular/cdk@22.2.6 --save-exact`, then `npx ng add @angular/material@22.2.6 --theme=azure-blue --skip-confirmation` |

> **Where to do this project.** Create a new **private** GitHub repository named `grants-project`, separate from `mean-labs`, and clone it **beside** your `mean-labs` folder, not inside it. It holds two projects, `api/` and `web/`, plus your `README.md` and `DESIGN.md` at the root. It becomes a portfolio piece, so commit early and often with meaningful messages.

```
grants-project/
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
│       funders        │─────────────▶│   program_officers   │
│  FND-1001 ...        │              │  PGO-2001 ...        │
└──────────────────────┘              └──────────────────────┘
           │ 1                                   ▲ 0..1
           │                                     │ program officer
           │ *                                   │
┌──────────────────────┐                         │
│     applications     │─────────────────────────┘
│  APP-3001 ...        │ *
└──────────────────────┘
```

- A **funder** has many program officers and many applications (two one-to-many relationships).
- An **application** belongs to exactly one funder, and may name one **program officer** (a many-to-one relationship), who must work at that same funder.

### Data dictionary

The JSON field names below are the API contract. Column names in Postgres are yours to choose (snake_case, as in Week 02). Every resource also has server-managed `createdAt` and `updatedAt` timestamps.

**Funder**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `FND-` followed by 4 digits; issued by the database for new funders |
| `name` | string | Required, 1–120 characters, trimmed; **unique ignoring case** (`Ostergaard Hunger Fund` and `ostergaard hunger fund` are the same funder) |
| `focusArea` | string or null | One of `Education`, `Health`, `Housing`, `Environment`, `Arts & Culture`, `Workforce Development`, `Food Security`, `Youth Services` |
| `type` | string | One of `Foundation`, `Prospect`, `Government` |
| `website` | string or null | Up to 200 characters |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `annualGivingBudget` | number or null | Whole dollars, ≥ 0 |

**Program officer**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `PGO-` + 4 digits |
| `funderId` | string | Required; must reference an existing funder |
| `firstName`, `lastName` | string | Required, 1–60 characters, trimmed |
| `email` | string or null | Valid email, stored lowercase, **unique** when present |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `title` | string or null | Up to 100 characters |

**Application**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `APP-` + 4 digits |
| `funderId` | string | Required; must reference an existing funder |
| `funderName` | string | Read-only; returned on every read (a join), ignored on writes |
| `programOfficerId` | string or null | If present, must be a program officer **at the same funder** |
| `name` | string | Required, 1–120 characters |
| `status` | string | One of `Draft`, `Submitted`, `Under Review`, `Due Diligence`, `Awarded`, `Declined`, in that order. The first four are **open** |
| `requestedAmount` | number | Required, ≥ 0, at most 2 decimal places; **`Awarded` requires `requestedAmount > 0`** |
| `decisionDate` | string | `YYYY-MM-DD`; the funder's decision date, or the expected one while the application is open |

> **Aside — Why fix the contract before you write code.** In a real team, the API contract is what the front-end developer, the tester, and the integration partner build against while you are still writing the back end. Fixing field names on day one also means the instructor can test every trainee's API with the same requests. Inside that contract every decision is yours: table names, how you enforce "unique ignoring case", where each rule lives (zod, SQL constraint, or both), and how you structure the code.

---

## Importing the Legacy Export

Your `npm run seed` script reads the four files from `api/data/`, normalizes every record, and inserts the survivors **in one transaction**. Either the whole import lands or none of it does. Running it twice must give the same result, so it deletes existing rows first (applications, then program officers, then funders) inside the same transaction. Interactions are imported only if you build that stretch goal.

Process each file in order (funders, then program officers, then applications) and each record in file order. Apply these rules exactly, because the expected counts below depend on them.

**Every record:** trim every string; a string that is empty after trimming counts as missing.

**Funders**
1. `name` missing: reject as `missing_field`.
2. Same name as a funder already kept, ignoring case: **merge**. Do not insert it. Remember that its id now means the kept funder's id, because program officers and applications in the later files still point at the duplicate's id.
3. `focusArea`: match the list ignoring case. Missing or unrecognized: `null`.
4. `type`: match the list ignoring case. Missing or unrecognized: `Prospect`.
5. `annualGivingBudget`: a number, or a string such as `"$31,250,000"`; strip `$` and `,` before converting. Missing: `null`.
6. `phone`: keep only the digits. If 11 digits starting with `1`, drop the `1`. Exactly 10 digits: format as `NNN-NNN-NNNN`. Anything else: `null`.

**Program officers**
1. `firstName` or `lastName` missing: reject as `missing_field`.
2. Replace a merged funder id with the kept funder's id. If the funder still does not exist: reject as `unknown_funder`.
3. `email`: lowercase. Missing: `null`. Already used by a program officer you kept: reject as `duplicate_email`.
4. `phone`: the funder phone rule.

**Applications**
1. `name`, `status`, `requestedAmount`, or `decisionDate` missing: reject as `missing_field`.
2. Replace a merged funder id with the kept funder's id. Unknown funder: reject as `unknown_funder`.
3. `status`: replace `-` and `_` with spaces, collapse repeated spaces, then match the list ignoring case. No match: reject as `invalid_status`.
4. `requestedAmount`: the `annualGivingBudget` conversion. Negative: reject as `negative_amount`. `Awarded` with `0`: reject as `awarded_zero` (the export has none, but the rule exists).
5. `decisionDate`: accept `YYYY-MM-DD`, an ISO timestamp (keep the first 10 characters), or `MM/DD/YYYY`.
6. `programOfficerId`: if it names a program officer you did not keep, or a program officer at a different funder (after merging), set it to `null` and count it as **cleared**. The application itself still loads.

### Expected result

Your seed script prints a summary. The wording is yours, but the numbers must match:

```
funders:           64 read, 60 loaded, 4 merged into an existing funder
program officers: 284 read, 272 loaded, 12 rejected (missing_field 3, unknown_funder 6, duplicate_email 3)
applications:     198 read, 186 loaded, 12 rejected (missing_field 4, unknown_funder 3, invalid_status 2, negative_amount 3)
                  8 program officers cleared
```

Two more checks after seeding. The merged funder `Ostergaard Hunger Fund` (`FND-1043`) has **6** program officers and **3** applications, including `PGO-2137`, `APP-3001`, and `APP-3126`, which the export filed under its duplicate `FND-1061`. And `PGO-2260`, whose email is an uppercase copy of `PGO-2046`'s, is rejected.

> **Aside — Merge, reject, or repair.** Each rule above is a business decision, made here on the Development Office's behalf. Merging duplicate funders keeps the giving history attached to both copies. Rejecting an orphan program officer loses a person, but inventing a funder for them would be worse. Clearing a bad program officer keeps a real request, and the money it asks for, in the pipeline. Real migrations always produce a list like this, and the engineer who writes it down, and prints counts that prove it ran, is the one people trust. In `DESIGN.md`, name one rule you would push back on and say why.

> **Tip:** write the normalization as pure functions in their own module (`lib/normalize.js`) the first week, while the API still runs in memory. Your seed script imports the same module in Week 02 Friday. This is the move Week 01's `lib/normalize.js` and Week 02's Postgres store made: the rules stay put, only the storage changes.

---

## API Requirements (`api/`)

Use the Week 01–02 architecture: an app factory (`createApp`) that does not listen, a `server.js` that does, one router per resource, async store classes with the same method names in memory and in Postgres, zod schemas shared by `POST` and `PUT`, custom error classes, and one error-handling middleware. Configuration comes from `.env` through `node --env-file` (`PORT`, `DATABASE_URL`, `CORS_ORIGIN`); commit `.env.example`, never `.env`.

### Endpoints

| Method and path | Success | Notes |
|-----------------|---------|-------|
| `GET /health` | 200 | `{ "status": "ok" }` |
| `GET /funders` | 200 | `?q=` (case-insensitive name contains), `?focusArea=`, `?type=`, `?limit=`, `?offset=` |
| `GET /funders/:id` | 200 | |
| `GET /funders/:id/program-officers` | 200 | `{ count, items }` for one funder |
| `GET /funders/:id/applications` | 200 | `{ count, items }` for one funder |
| `POST /funders` | 201 | `Location` header |
| `PUT /funders/:id` | 200 | Full replace |
| `DELETE /funders/:id` | 204 | **409** while the funder has program officers or applications |
| `GET /program-officers` | 200 | `?funderId=`, `?q=` (first or last name contains), `?limit=`, `?offset=` |
| `GET /program-officers/:id`, `POST /program-officers`, `PUT /program-officers/:id` | 200 / 201 / 200 | |
| `DELETE /program-officers/:id` | 204 | Applications that named this program officer keep loading, with `programOfficerId: null` |
| `GET /applications` | 200 | `?status=`, `?funderId=`, `?limit=`, `?offset=` |
| `GET /applications/:id`, `POST /applications`, `PUT /applications/:id`, `DELETE /applications/:id` | 200 / 201 / 200 / 204 | |
| `GET /reports/grant-pipeline` | 200 | See below |

**Pagination.** Paged lists return `{ count, total, limit, offset, items }`, as in Week 01. Default `limit` 20, maximum 200, minimum 1; `offset` ≥ 0; anything else is a 400. Sort by a stable order (name then id for funders and program officers, `decisionDate` then id for applications) so paging never repeats or skips a row.

**Status codes.** Use the Week 01 contract: 400 for any bad input (`{ "error": "validation_failed", "field": "...", "message": "..." }`), 404 for an unknown id, 409 when the request is well-formed but breaks a business rule or a uniqueness rule, 500 only for bugs. Specifically:

| Situation | Status | `field` |
|-----------|--------|---------|
| `funderId` that does not exist on a program officer or application | 400 | `funderId` |
| `programOfficerId` that does not exist, or works at another funder | 400 | `programOfficerId` |
| Funder name already taken (ignoring case) | 409 | |
| Program officer email already taken | 409 | |
| `Awarded` with `requestedAmount` 0 | 409 | |
| Deleting a funder that still has program officers or applications | 409 | |
| A query parameter repeated (`?status=a&status=b`) | 400 | the parameter |

### The grant pipeline report

`GET /reports/grant-pipeline` is computed in SQL with `GROUP BY`, not in JavaScript. It returns all six statuses in order, **including statuses with no applications** (count 0, amount 0), plus open totals:

```json
{
  "statuses": [
    { "status": "Draft", "count": 26, "amount": 3167000 },
    { "status": "Submitted", "count": 28, "amount": 3488000 },
    { "status": "Under Review", "count": 30, "amount": 3279000 },
    { "status": "Due Diligence", "count": 19, "amount": 2886000 },
    { "status": "Awarded", "count": 38, "amount": 6777000 },
    { "status": "Declined", "count": 45, "amount": 6290000 }
  ],
  "open": { "count": 103, "amount": 12820000 }
}
```

These are the numbers for a freshly seeded database. `amount` is the sum of `requestedAmount`. `count` and `amount` are JSON numbers, not strings.

> **Aside — Why the report belongs in SQL.** You could fetch 186 rows and `reduce` them in JavaScript, and with 186 rows it would even be fast. But the database already has the rows, an index, and an engine built for set-based aggregation. Week 02 Thursday rebuilt the billing report as one query for the same reason. The hard part is the zero rows: `GROUP BY` only produces groups for values that exist. A small list of the six statuses, `LEFT JOIN`ed to applications, is one way to solve it.

### Database

- Database `grants`, owned by the `mean` role from Week 02. Create it once with `psql -U postgres -c "CREATE DATABASE grants OWNER mean"`. `DATABASE_URL=postgres://mean:mean@localhost:5432/grants`.
- Schema changes live in numbered migration files run by your own runner (`npm run migrate`), as in Week 02 Friday: `001-...sql` for tables, keys, `CHECK`, `UNIQUE`, and foreign keys; `002-...sql` for indexes on every foreign-key column.
- New ids come from sequences, as Week 02 did with `TE-` ids. Start each sequence above the highest id in the export (funders 1101, program officers 2301, applications 3201) so new rows never collide with imported ones.
- Every query is parameterized (`$1`, `$2`). No string-built SQL anywhere.
- Enforce every rule you can in the schema as well as in zod. The database is the last line of defense when someone bypasses the API.

> **Tip:** two constraints in this schema go beyond Week 02's examples. "Unique ignoring case" is a unique index on an expression: `CREATE UNIQUE INDEX funders_name_lower_key ON funders (lower(name));`. "Clear the program officer when the program officer is deleted" is a foreign-key action: `REFERENCES program_officers (id) ON DELETE SET NULL`. "The program officer works at the same funder" cannot be a simple `CHECK`, because it involves two tables, so the API enforces it.

---

## Front-End Requirements (`web/`)

An Angular 22 standalone application, built the Week 03 way: signals for component state, `inject()` for services, typed models in a `models.ts`, `HttpClient` services, typed reactive forms, the built-in control flow (`@if`, `@for`), Angular Material, and `environment.ts` holding `apiBaseUrl: 'http://localhost:3000'`.

### Pages

| Route | Page | Must do |
|-------|------|---------|
| `/` | Redirect | To `/dashboard` |
| `/dashboard` | Grant pipeline dashboard (**lazy-loaded**) | One card per status with count and requested amount (`currency` pipe), open totals; each card links to the applications list filtered by that status |
| `/funders` | Funders list | Material table with sort and paginator; name search; focus area filter; row click opens the detail; "New funder" button |
| `/funders/new`, `/funders/:id/edit` | Funder form | Create and edit; native `<select>` for focus area and type |
| `/funders/:id` | Funder detail | Funder fields; **its program officers** and **its applications** in two tables; Edit, Delete, Add program officer, Add application |
| `/funders/:id/program-officers/new`, `/program-officers/:id/edit` | Program officer form | Create (funder pre-filled from the route) and edit |
| `/applications` | Applications list | Material table with sort and paginator; status filter that also reads `?status=` from the URL; funder name links to the funder |
| `/applications/new`, `/applications/:id/edit` | Application form | Funder `<select>`; a program-officer `<select>` that **reloads with the chosen funder's program officers** whenever the funder changes; native `<input type="date">` for the decision date |
| `**` | Not found | |

### Behavior

- **Forms.** Client-side validators mirror the data dictionary (required, lengths, `requestedAmount ≥ 0`, phone pattern). When the API answers 400 or 409, the message appears on the matching control (`setErrors`), not only in a banner. A form with unsaved changes asks before navigating away (`canDeactivate`).
- **Deletes.** Confirm in a `MatDialog`. A 409 (a funder that still has program officers) appears as a readable `MatSnackBar` message, not as a silent failure.
- **States.** Every list shows a loading state, an empty state ("No applications in Due Diligence"), and an error state. Rendering never throws on a `null` phone, a `null` focus area, or a missing program officer.
- **Interceptor.** One functional interceptor prefixes `apiBaseUrl` onto relative URLs and shows a snackbar when the API is unreachable (status 0) or answers 5xx.
- **Formatting.** Money with the `currency` pipe, dates with the `date` pipe.

> **Aside — The dependent dropdown.** The program-officer list depends on the funder. Every time the funder control changes, fetch that funder's program officers and drop any response still in flight for the previous funder. Week 03 Wednesday taught the operator built for exactly this: `switchMap`. Also clear the selected program officer when the funder changes, or you will submit a program officer from the wrong funder and meet your own 400.

---

## Testing Requirements

- **API: checked by hand in Postman.** Against a freshly seeded database, send at least one request to every endpoint and one for every row of the status-code table above, and confirm the status code and body. Nothing from Postman is submitted; the instructor repeats a sample of these requests when grading.
- **Web: Jasmine specs** that pass with `npx ng test --watch=false --browsers=ChromeHeadless`: at least **8** `it` blocks across at least **3** spec files, covering all three styles from Week 03 Thursday:
  1. a pure function, tested as a function (for example, a helper that totals open statuses or picks a status's badge color);
  2. a component with `TestBed` (for example, the dashboard renders one card per status from a stubbed service);
  3. a service with `HttpTestingController` (for example, `list({ q: 'ostergaard' })` sends `GET /funders?q=ostergaard`).
- Name every `it` as a full sentence. Edge cases first.

---

## Documentation Requirements

**`README.md`** at the repo root: what the system is, prerequisites with versions, and the exact steps from a clean clone to a running app: create the database, copy `.env.example` to `.env`, `npm install`, `npm run migrate`, `npm run seed`, start the API, start the web app. A reviewer follows it word for word on demo day.

**`DESIGN.md`** at the repo root:
1. An ASCII diagram of your tables, keys, and foreign keys.
2. Your endpoint table.
3. At least **six design decisions**, each stated in one sentence with a one-sentence justification. Choose from these or add your own:
   - Where each business rule is enforced (zod, SQL, or both), and why.
   - `ON DELETE SET NULL` versus blocking the delete of a program officer who is named on an application.
   - What happens to a program officer's applications when the program officer moves to another funder (`PUT` with a new `funderId`).
   - Filtering in SQL versus in JavaScript, for one specific endpoint.
   - Client-side versus server-side sorting and paging in the Material tables.
   - Signal versus observable for one specific piece of state in the Angular app.
   - One import rule you would push back on with the Development Office.

---

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `requestedAmount` comes back as `"181000.00"` and the dashboard total reads `03167000.00…` | `pg` returns `numeric` as a string. Convert in your row mapper with `Number(...)`, as Week 02 Friday did for hours. |
| A decision date comes back one day earlier than you stored | The `DATE` time-zone trap. Register the `DATE` type parser that returns the raw string, as in Week 02 Friday. |
| `?focusArea=Arts & Culture` comes back empty, or with a 400, instead of the `Arts & Culture` rows | The `&` ended the query string's value early, so the server received `focusArea=Arts ` and a stray parameter. Never build a query string by concatenation: pass the filters as `this.http.get(url, { params: { focusArea: value } })`, and Angular encodes `&` as `%26` for you. In Postman, type the value as `Arts %26 Culture`. |
| `total` or `count` is a string | `count(*)` is `bigint`. Cast in SQL: `count(*)::int`. |
| Seed fails with `23503` on program officers | Insert funders before program officers, and program officers before applications, and merge duplicate funder ids *before* checking that the funder exists. |
| Seed reports 14 program officers cleared instead of 8 | You compared the program officer's funder with the application's funder *before* replacing the application's merged funder id. Replace first, then compare. |
| `duplicate key value violates unique constraint "funders_name_lower_key"` reaches the client as 500 | Map Postgres error code `23505` to a 409 in your error handler, alongside the `23503` mapping from Week 02. |
| New funder ids skip a number (`FND-1102` after a failed insert) | Normal. Sequences are not rolled back with a failed transaction. Ids are identifiers, not counters. |
| Browser console: `blocked by CORS policy` | `CORS_ORIGIN=http://localhost:4200` in the API's `.env`, and the middleware answers `OPTIONS` with 204. Postman works either way, because only browsers enforce CORS. |
| `?status=Draft&status=Submitted` returns 500 | Express 5 parses a repeated key into an array. Reject anything that is not a single string with a 400. |
| The program-officer dropdown shows the previous funder's people | Use `switchMap` on the funder control's `valueChanges`, and reset the program-officer control. |
| Material table does not sort or page | Assign `dataSource.sort` and `dataSource.paginator` in `ngAfterViewInit`, from `viewChild.required(MatSort)` and `viewChild.required(MatPaginator)`, as in Week 03 Friday. In the constructor the template does not exist yet. |
| `npm install` after `ng new` fails with `ERESOLVE` | Pin the Angular packages right after `ng new --skip-install`, before the first plain `npm install`, exactly in the order shown under Prerequisites. |
| A `POST /funders` that returned 201 earlier now returns 409 | You sent the same funder name twice, and names are unique ignoring case. Change the name, or run `npm run seed` to start from clean data. |

---

## Stretch Goals

None of these is required to pass. Each is genuinely hard, and a finished one counts in your favor at grading.

1. **Interactions.** Import `interactions.json`. Reject an interaction whose program officer was not kept (`unknown_program_officer`), clear an `applicationId` that was not kept, match `type` (`Call`, `Email`, `Meeting`) ignoring case, and accept `occurredAt` as an ISO timestamp or as `YYYY-MM-DD HH:mm` in UTC. Expect 420 read, 398 loaded, 22 rejected, 4 application links cleared. Then add `/program-officers/:id/interactions` and `POST /interactions`, and build a program officer detail page with a timeline.
2. **Kanban grant board.** Applications as cards in status columns, moved with buttons or drag-and-drop, with an optimistic update that rolls back when the API refuses (an `Awarded` application with requested amount 0).
3. **Optimistic concurrency.** `PUT` requires the `updatedAt` the client last saw. If the row changed since, answer 409 and show "Someone else edited this funder" in the form.
4. **API specs with Jasmine and supertest.** Call `createApp` with an in-memory store and cover the status-code table.
5. **Server-side paging and sorting** for applications, driven by the Material paginator and sort events.
6. **Run it in containers.** After Week 04 Tuesday, a `compose.yaml` that starts Postgres, runs migrations and the seed, and serves the API and the built Angular app behind nginx.

---

## What to Turn In

- **Deliverables:**
  1. The `grants-project` GitHub repository, with `api/`, `web/`, `README.md`, and `DESIGN.md`.
  2. A 3–5 minute live demo on Week 04 Friday afternoon, from a freshly seeded database: run the seed and show its summary, walk the UI from the status dashboard to a record and its parent, create a record with the dependent person dropdown, and show `ng test` passing. Expect one question about your `DESIGN.md`.
- **Submission:** add your instructor as a collaborator on the private repository and submit its URL. The commit at the code-freeze time your instructor announces is the one graded.
- **Done when:**
  - [ ] Following `README.md` from a clean clone produces a running API and web app.
  - [ ] `npm run seed` prints the expected counts.
  - [ ] `GET /reports/grant-pipeline` matches the numbers above on a fresh seed.
  - [ ] `npx ng test --watch=false --browsers=ChromeHeadless` passes with at least 8 specs.
  - [ ] Every page in the Pages table works, including delete with a 409, a server error shown on a form field, and the dependent program-officer dropdown.
  - [ ] `DESIGN.md` states at least six decisions with justifications.

---

## Quick Command Reference

| Command (directory) | What it does |
|---------------------|--------------|
| `npm run dev` (`api/`) | Start the API with `--watch` and `--env-file=.env` |
| `npm run migrate` (`api/`) | Apply pending migrations |
| `npm run seed` (`api/`) | Reload the export into a clean database |
| `psql -U mean -d grants` | Open a SQL prompt on the project database |
| `npx ng serve` (`web/`) | Serve the Angular app on `http://localhost:4200` |
| `npx ng test --watch=false --browsers=ChromeHeadless` (`web/`) | Run the Jasmine specs once in headless Chrome |
| `npx ng build` (`web/`) | Production build; catches template type errors `serve` may let slide |

---

## Troubleshooting

- **The API starts, then exits with `ECONNREFUSED 127.0.0.1:5432`.** Postgres is not running, or `DATABASE_URL` points at the wrong port. Start the Postgres service, and check `.env`.
- **`password authentication failed for user "mean"`.** The role exists with a different password, or not at all. Recreate it as the Week 02 Thursday lecture did, then `CREATE DATABASE grants OWNER mean`.
- **`relation "funders" does not exist`.** You seeded before migrating, or migrated a different database. Run `npm run migrate`, then `npm run seed`.
- **The Angular app shows the error snackbar on every page.** The API is not running on the port in `environment.ts`, or CORS is refusing the request. Open the browser's Network tab: a request with status 0 and a CORS message in the Console means CORS; `ERR_CONNECTION_REFUSED` means the API is down.
- **Stuck for more than 30 minutes on one thing.** Write down what you expected, what happened, and what you tried, then ask. That habit is part of the job, not a failure.

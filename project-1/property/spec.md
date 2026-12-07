# Project 1: Work Order Hub, a Maintenance System for Stonegable Property Management

You will build a working maintenance system on your own, from an empty folder to a demo, over three weeks: an Express API, a Postgres database, and an Angular client, all running on your laptop. It is the first time you design and ship a whole system instead of finishing exercises inside one.

**What a maintenance system is.** A maintenance system is the tool a property management company's maintenance team runs its day from. It answers three questions: *which buildings do we manage* (properties), *who lives or works there* (residents, and for commercial buildings the tenant contacts), and *what needs fixing, how far along is it, and what is it costing* (work orders moving through statuses from reported to completed). Week 08 of this program is Salesforce development. A management company that runs on Salesforce models this same shape: a property object, a resident object with a lookup to its property, a work order object with lookups to both, a picklist for the status, and a summary report for the status view. When you open a Salesforce org in Week 08, you will already know the data model.

---

## The Scenario

Stonegable Property Management runs 60 properties for their owners: garden apartments, high-rises, senior living, student housing, offices, and retail centers. Its maintenance team has tracked every repair request in a shared spreadsheet for six years. Leadership wants a real system: one place to see every property, the residents there, and every open work order, plus a status view that shows how many work orders, and how much repair cost, sit in each status.

You are the engineer. Maintenance Operations has handed you a full export of the old tracker (`resources/`), with a note warning that the data is messy. Your system must import that export, clean what can be cleaned, reject what cannot, and report exactly what it did.

---

## Prerequisites

- **Tools:** Node.js 26 LTS (24.15 or later also works), Postgres 18, Postman, VS Code, Git, and a GitHub account. These are the tools you installed in Weeks 01 and 02.
- **Pinned packages:** use exactly these versions, with `--save-exact`:

| Where | Install command |
|-------|-----------------|
| `api/` | `npm install express@5.3.0 zod@4.6.7 pg@8.23.1 --save-exact` |
| `api/` | `npm install prettier@3.10.1 --save-dev --save-exact` |
| `web/` | `npx @angular/cli@22.2.7 new web --test-runner=karma --style=css --ssr=false --skip-install`, run from `property-project/` |
| `web/` | `npm install @angular/common@22.2.6 @angular/compiler@22.2.6 @angular/core@22.2.6 @angular/forms@22.2.6 @angular/platform-browser@22.2.6 @angular/router@22.2.6 @angular/build@22.2.7 @angular/cli@22.2.7 @angular/compiler-cli@22.2.6 --save-exact`, run from `web/`. This one command installs everything; do not run a plain `npm install` first |
| `web/` | `npm install @angular/material@22.2.6 @angular/cdk@22.2.6 --save-exact`, then `npx ng add @angular/material@22.2.6 --theme=azure-blue --skip-confirmation` |

> **Where to do this project.** Create a new **private** GitHub repository named `property-project`, separate from `mean-labs`, and clone it **beside** your `mean-labs` folder, not inside it. It holds two projects, `api/` and `web/`, plus your `README.md` and `DESIGN.md` at the root. It becomes a portfolio piece, so commit early and often with meaningful messages.

```
property-project/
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
│      properties      │─────────────▶│      residents       │
│  PRP-1001 ...        │              │  RES-2001 ...        │
└──────────────────────┘              └──────────────────────┘
           │ 1                                   ▲ 0..1
           │                                     │ resident
           │ *                                   │
┌──────────────────────┐                         │
│     work orders      │─────────────────────────┘
│  WO-3001 ...         │ *
└──────────────────────┘
```

- A **property** has many residents and many work orders (two one-to-many relationships).
- A **work order** belongs to exactly one property, and may name one **resident** who reported it (a many-to-one relationship), who must live or work at that same property.

### Data dictionary

The JSON field names below are the API contract. Column names in Postgres are yours to choose (snake_case, as in Week 02). Every resource also has server-managed `createdAt` and `updatedAt` timestamps.

**Property**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `PRP-` followed by 4 digits; issued by the database for new properties |
| `name` | string | Required, 1–120 characters, trimmed; **unique ignoring case** (`Lakeview Senior Residences` and `lakeview senior residences` are the same property) |
| `propertyType` | string or null | One of `Garden Apartments`, `High-Rise`, `Townhomes`, `Senior Living`, `Student Housing`, `Mixed-Use`, `Office`, `Retail Center` |
| `type` | string | The management agreement: one of `Full Service`, `Onboarding`, `Leasing Only` |
| `website` | string or null | Up to 200 characters |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `monthlyRentRoll` | number or null | Whole dollars, ≥ 0 |

**Resident**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `RES-` + 4 digits |
| `propertyId` | string | Required; must reference an existing property |
| `firstName`, `lastName` | string | Required, 1–60 characters, trimmed |
| `email` | string or null | Valid email, stored lowercase, **unique** when present |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `title` | string or null | Up to 100 characters (the resident's role, such as `Primary Leaseholder` or `Office Manager`) |

**Work Order**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `WO-` + 4 digits |
| `propertyId` | string | Required; must reference an existing property |
| `propertyName` | string | Read-only; returned on every read (a join), ignored on writes |
| `residentId` | string or null | If present, must be a resident **at the same property** |
| `title` | string | Required, 1–120 characters |
| `status` | string | One of `Reported`, `Scheduled`, `In Progress`, `Awaiting Parts`, `Completed`, `Cancelled`, in that workflow order. The first four are **open** |
| `cost` | number | Required, ≥ 0, at most 2 decimal places; **`Completed` requires `cost > 0`** |
| `scheduledDate` | string | `YYYY-MM-DD` |

> **Aside — Why fix the contract before you write code.** In a real team, the API contract is what the front-end developer, the tester, and the integration partner build against while you are still writing the back end. Fixing field names on day one also means the instructor can test every trainee's API with the same requests. Inside that contract every decision is yours: table names, how you enforce "unique ignoring case", where each rule lives (zod, SQL constraint, or both), and how you structure the code.

---

## Importing the Legacy Export

Your `npm run seed` script reads the four files from `api/data/`, normalizes every record, and inserts the survivors **in one transaction**. Either the whole import lands or none of it does. Running it twice must give the same result, so it deletes existing rows first (work orders, then residents, then properties) inside the same transaction. Resident logs are imported only if you build that stretch goal.

Process each file in order (properties, then residents, then work orders) and each record in file order. Apply these rules exactly, because the expected counts below depend on them.

**Every record:** trim every string; a string that is empty after trimming counts as missing.

**Properties**
1. `name` missing: reject as `missing_field`.
2. Same name as a property already kept, ignoring case: **merge**. Do not insert it. Remember that its id now means the kept property's id, because residents and work orders in the later files still point at the duplicate's id.
3. `propertyType`: match the list ignoring case. Missing or unrecognized: `null`.
4. `type`: match the list ignoring case. Missing or unrecognized: `Onboarding`.
5. `monthlyRentRoll`: a number, or a string such as `"$1,099,000"`; strip `$` and `,` before converting. Missing: `null`.
6. `phone`: keep only the digits. If 11 digits starting with `1`, drop the `1`. Exactly 10 digits: format as `NNN-NNN-NNNN`. Anything else: `null`.

**Residents**
1. `firstName` or `lastName` missing: reject as `missing_field`.
2. Replace a merged property id with the kept property's id. If the property still does not exist: reject as `unknown_property`.
3. `email`: lowercase. Missing: `null`. Already used by a resident you kept: reject as `duplicate_email`.
4. `phone`: the property phone rule.

**Work orders**
1. `title`, `status`, `cost`, or `scheduledDate` missing: reject as `missing_field`.
2. Replace a merged property id with the kept property's id. Unknown property: reject as `unknown_property`.
3. `status`: replace `-` and `_` with spaces, collapse repeated spaces, then match the list ignoring case. No match: reject as `invalid_status`.
4. `cost`: the `monthlyRentRoll` conversion. Negative: reject as `negative_amount`. `Completed` with `0`: reject as `completed_zero` (the export has none, but the rule exists).
5. `scheduledDate`: accept `YYYY-MM-DD`, an ISO timestamp (keep the first 10 characters), or `MM/DD/YYYY`.
6. `residentId`: if it names a resident you did not keep, or a resident at a different property (after merging), set it to `null` and count it as **cleared**. The work order itself still loads.

### Expected result

Your seed script prints a summary. The wording is yours, but the numbers must match:

```
properties:   64 read, 60 loaded, 4 merged into an existing property
residents:   280 read, 268 loaded, 12 rejected (missing_field 3, unknown_property 6, duplicate_email 3)
work orders: 192 read, 180 loaded, 12 rejected (missing_field 4, unknown_property 3, invalid_status 2, negative_amount 3)
             8 residents cleared
```

Two more checks after seeding. The merged property `Lakeview Senior Residences` (`PRP-1047`) has **4** residents and **2** work orders, including `RES-2067`, `RES-2274`, `WO-3107`, and `WO-3184`, which the export filed under its duplicate `PRP-1063`. And `RES-2214`, whose email is an uppercase copy of `RES-2058`'s, is rejected.

> **Aside — Merge, reject, or repair.** Each rule above is a business decision, made here on Maintenance Operations' behalf. Merging duplicates keeps the repair history attached to both copies. Rejecting an orphan resident loses a person, but inventing a property for them would be worse. Clearing a bad resident link keeps a real repair in the work queue. Real migrations always produce a list like this, and the engineer who writes it down, and prints counts that prove it ran, is the one people trust. In `DESIGN.md`, name one rule you would push back on and say why.

> **Tip:** write the normalization as pure functions in their own module (`lib/normalize.js`) the first week, while the API still runs in memory. Your seed script imports the same module in Week 02 Friday. This is the move Week 01's `lib/normalize.js` and Week 02's Postgres store made: the rules stay put, only the storage changes.

---

## API Requirements (`api/`)

Use the Week 01–02 architecture: an app factory (`createApp`) that does not listen, a `server.js` that does, one router per resource, async store classes with the same method names in memory and in Postgres, zod schemas shared by `POST` and `PUT`, custom error classes, and one error-handling middleware. Configuration comes from `.env` through `node --env-file` (`PORT`, `DATABASE_URL`, `CORS_ORIGIN`); commit `.env.example`, never `.env`.

### Endpoints

| Method and path | Success | Notes |
|-----------------|---------|-------|
| `GET /health` | 200 | `{ "status": "ok" }` |
| `GET /properties` | 200 | `?q=` (case-insensitive name contains), `?propertyType=`, `?type=`, `?limit=`, `?offset=` |
| `GET /properties/:id` | 200 | |
| `GET /properties/:id/residents` | 200 | `{ count, items }` for one property |
| `GET /properties/:id/work-orders` | 200 | `{ count, items }` for one property |
| `POST /properties` | 201 | `Location` header |
| `PUT /properties/:id` | 200 | Full replace |
| `DELETE /properties/:id` | 204 | **409** while the property has residents or work orders |
| `GET /residents` | 200 | `?propertyId=`, `?q=` (first or last name contains), `?limit=`, `?offset=` |
| `GET /residents/:id`, `POST /residents`, `PUT /residents/:id` | 200 / 201 / 200 | |
| `DELETE /residents/:id` | 204 | Work orders that named this resident keep loading, with `residentId: null` |
| `GET /work-orders` | 200 | `?status=`, `?propertyId=`, `?limit=`, `?offset=` |
| `GET /work-orders/:id`, `POST /work-orders`, `PUT /work-orders/:id`, `DELETE /work-orders/:id` | 200 / 201 / 200 / 204 | |
| `GET /reports/work-order-status` | 200 | See below |

**Pagination.** Paged lists return `{ count, total, limit, offset, items }`, as in Week 01. Default `limit` 20, maximum 200, minimum 1; `offset` ≥ 0; anything else is a 400. Sort by a stable order (name then id for properties and residents, `scheduledDate` then id for work orders) so paging never repeats or skips a row.

**Status codes.** Use the Week 01 contract: 400 for any bad input (`{ "error": "validation_failed", "field": "...", "message": "..." }`), 404 for an unknown id, 409 when the request is well-formed but breaks a business rule or a uniqueness rule, 500 only for bugs. Specifically:

| Situation | Status | `field` |
|-----------|--------|---------|
| `propertyId` that does not exist on a resident or work order | 400 | `propertyId` |
| `residentId` that does not exist, or belongs to another property | 400 | `residentId` |
| Property name already taken (ignoring case) | 409 | |
| Resident email already taken | 409 | |
| `Completed` with `cost` 0 | 409 | |
| Deleting a property that still has residents or work orders | 409 | |
| A query parameter repeated (`?status=a&status=b`) | 400 | the parameter |

### The work order status report

`GET /reports/work-order-status` is computed in SQL with `GROUP BY`, not in JavaScript. It returns all six statuses in workflow order, **including statuses with no work orders** (count 0, amount 0), plus open totals:

```json
{
  "statuses": [
    { "status": "Reported", "count": 26, "amount": 63650 },
    { "status": "Scheduled", "count": 30, "amount": 96375 },
    { "status": "In Progress", "count": 22, "amount": 66825 },
    { "status": "Awaiting Parts", "count": 17, "amount": 51500 },
    { "status": "Completed", "count": 50, "amount": 169125 },
    { "status": "Cancelled", "count": 35, "amount": 95100 }
  ],
  "open": { "count": 95, "amount": 278350 }
}
```

These are the numbers for a freshly seeded database. `count` and `amount` are JSON numbers, not strings. `amount` is the total `cost` of the work orders in that status.

> **Aside — Why the report belongs in SQL.** You could fetch 180 rows and `reduce` them in JavaScript, and with 180 rows it would even be fast. But the database already has the rows, an index, and an engine built for set-based aggregation. Week 02 Thursday rebuilt the billing report as one query for the same reason. The hard part is the zero rows: `GROUP BY` only produces groups for values that exist. A small list of the six statuses, `LEFT JOIN`ed to work orders, is one way to solve it.

### Database

- Database `property`, owned by the `mean` role from Week 02. Create it once with `psql -U postgres -c "CREATE DATABASE property OWNER mean"`. `DATABASE_URL=postgres://mean:mean@localhost:5432/property`.
- Schema changes live in numbered migration files run by your own runner (`npm run migrate`), as in Week 02 Friday: `001-...sql` for tables, keys, `CHECK`, `UNIQUE`, and foreign keys; `002-...sql` for indexes on every foreign-key column.
- New ids come from sequences, as Week 02 did with `TE-` ids. Start each sequence above the highest id in the export (properties 1101, residents 2301, work orders 3201) so new rows never collide with imported ones.
- Every query is parameterized (`$1`, `$2`). No string-built SQL anywhere.
- Enforce every rule you can in the schema as well as in zod. The database is the last line of defense when someone bypasses the API.

> **Tip:** two constraints in this schema go beyond Week 02's examples. "Unique ignoring case" is a unique index on an expression: `CREATE UNIQUE INDEX properties_name_lower_key ON properties (lower(name));`. "Clear the resident when the resident is deleted" is a foreign-key action: `REFERENCES residents (id) ON DELETE SET NULL`. "The resident belongs to the same property" cannot be a simple `CHECK`, because it involves two tables, so the API enforces it.

---

## Front-End Requirements (`web/`)

An Angular 22 standalone application, built the Week 03 way: signals for component state, `inject()` for services, typed models in a `models.ts`, `HttpClient` services, typed reactive forms, the built-in control flow (`@if`, `@for`), Angular Material, and `environment.ts` holding `apiBaseUrl: 'http://localhost:3000'`.

### Pages

| Route | Page | Must do |
|-------|------|---------|
| `/` | Redirect | To `/dashboard` |
| `/dashboard` | Work order dashboard (**lazy-loaded**) | One card per status with count and amount (`currency` pipe), open totals; each card links to the work orders list filtered by that status |
| `/properties` | Properties list | Material table with sort and paginator; name search; property type filter; row click opens the detail; "New property" button |
| `/properties/new`, `/properties/:id/edit` | Property form | Create and edit; native `<select>` for property type and type |
| `/properties/:id` | Property detail | Property fields; **its residents** and **its work orders** in two tables; Edit, Delete, Add resident, Add work order |
| `/properties/:id/residents/new`, `/residents/:id/edit` | Resident form | Create (property pre-filled from the route) and edit |
| `/work-orders` | Work orders list | Material table with sort and paginator; status filter that also reads `?status=` from the URL; property name links to the property |
| `/work-orders/new`, `/work-orders/:id/edit` | Work order form | Property `<select>`; a resident `<select>` that **reloads with the chosen property's residents** whenever the property changes; native `<input type="date">` for the scheduled date |
| `**` | Not found | |

### Behavior

- **Forms.** Client-side validators mirror the data dictionary (required, lengths, `cost ≥ 0`, phone pattern). When the API answers 400 or 409, the message appears on the matching control (`setErrors`), not only in a banner. A form with unsaved changes asks before navigating away (`canDeactivate`).
- **Deletes.** Confirm in a `MatDialog`. A 409 (a property that still has residents) appears as a readable `MatSnackBar` message, not as a silent failure.
- **States.** Every list shows a loading state, an empty state ("No work orders in Awaiting Parts"), and an error state. Rendering never throws on a `null` phone, a `null` property type, or a missing resident.
- **Interceptor.** One functional interceptor prefixes `apiBaseUrl` onto relative URLs and shows a snackbar when the API is unreachable (status 0) or answers 5xx.
- **Formatting.** Money with the `currency` pipe, dates with the `date` pipe.

> **Aside — The dependent dropdown.** The resident list depends on the property. Every time the property control changes, fetch that property's residents and drop any response still in flight for the previous property. Week 03 Wednesday taught the operator built for exactly this: `switchMap`. Also clear the selected resident when the property changes, or you will submit a resident from the wrong building and meet your own 400.

---

## Testing Requirements

- **API: checked by hand in Postman.** Against a freshly seeded database, send at least one request to every endpoint and one for every row of the status-code table above, and confirm the status code and body. Nothing from Postman is submitted; the instructor repeats a sample of these requests when grading.
- **Web: Jasmine specs** that pass with `npx ng test --watch=false --browsers=ChromeHeadless`: at least **8** `it` blocks across at least **3** spec files, covering all three styles from Week 03 Thursday:
  1. a pure function, tested as a function (for example, a helper that totals open statuses or picks a status's badge color);
  2. a component with `TestBed` (for example, the dashboard renders one card per status from a stubbed service);
  3. a service with `HttpTestingController` (for example, `list({ q: 'lakeview' })` sends `GET /properties?q=lakeview`).
- Name every `it` as a full sentence. Edge cases first.

---

## Documentation Requirements

**`README.md`** at the repo root: what the system is, prerequisites with versions, and the exact steps from a clean clone to a running app: create the database, copy `.env.example` to `.env`, `npm install`, `npm run migrate`, `npm run seed`, start the API, start the web app. A reviewer follows it word for word on demo day.

**`DESIGN.md`** at the repo root:
1. An ASCII diagram of your tables, keys, and foreign keys.
2. Your endpoint table.
3. At least **six design decisions**, each stated in one sentence with a one-sentence justification. Choose from these or add your own:
   - Where each business rule is enforced (zod, SQL, or both), and why.
   - `ON DELETE SET NULL` versus blocking the delete of a resident who is named on a work order.
   - What happens to a resident's work orders when the resident moves to another property (`PUT` with a new `propertyId`).
   - Filtering in SQL versus in JavaScript, for one specific endpoint.
   - Client-side versus server-side sorting and paging in the Material tables.
   - Signal versus observable for one specific piece of state in the Angular app.
   - One import rule you would push back on with Maintenance Operations.

---

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `cost` comes back as `"325.00"` and the dashboard total reads `063650.00…` | `pg` returns `numeric` as a string. Convert in your row mapper with `Number(...)`, as Week 02 Friday did for hours. |
| A scheduled date comes back one day earlier than you stored | The `DATE` time-zone trap. Register the `DATE` type parser that returns the raw string, as in Week 02 Friday. |
| `total` or `count` is a string | `count(*)` is `bigint`. Cast in SQL: `count(*)::int`. |
| Seed fails with `23503` on residents | Insert properties before residents, and residents before work orders, and merge duplicate property ids *before* checking that the property exists. |
| Seed reports 14 residents cleared instead of 8 | You compared the resident's property with the work order's property *before* replacing the work order's merged property id. Replace first, then compare. |
| `duplicate key value violates unique constraint "properties_name_lower_key"` reaches the client as 500 | Map Postgres error code `23505` to a 409 in your error handler, alongside the `23503` mapping from Week 02. |
| New property ids skip a number (`PRP-1102` after a failed insert) | Normal. Sequences are not rolled back with a failed transaction. Ids are identifiers, not counters. |
| Browser console: `blocked by CORS policy` | `CORS_ORIGIN=http://localhost:4200` in the API's `.env`, and the middleware answers `OPTIONS` with 204. Postman works either way, because only browsers enforce CORS. |
| `?status=Reported&status=Scheduled` returns 500 | Express 5 parses a repeated key into an array. Reject anything that is not a single string with a 400. |
| The resident dropdown shows the previous property's residents | Use `switchMap` on the property control's `valueChanges`, and reset the resident control. |
| Material table does not sort or page | Assign `dataSource.sort` and `dataSource.paginator` in `ngAfterViewInit`, from `viewChild.required(MatSort)` and `viewChild.required(MatPaginator)`, as in Week 03 Friday. In the constructor the template does not exist yet. |
| `npm install` after `ng new` fails with `ERESOLVE` | Pin the Angular packages right after `ng new --skip-install`, before the first plain `npm install`, exactly in the order shown under Prerequisites. |
| A `POST /properties` that returned 201 earlier now returns 409 | You sent the same property name twice, and names are unique ignoring case. Change the name, or run `npm run seed` to start from clean data. |

---

## Stretch Goals

None of these is required to pass. Each is genuinely hard, and a finished one counts in your favor at grading.

1. **Resident logs.** Import `resident-logs.json`. Reject a log whose resident was not kept (`unknown_resident`), clear a `workOrderId` that was not kept, match `type` (`Call`, `Email`, `Visit`) ignoring case, and accept `occurredAt` as an ISO timestamp or as `YYYY-MM-DD HH:mm` in UTC. Expect 420 read, 401 loaded, 19 rejected, 6 work order links cleared. Then add `/residents/:id/resident-logs` and `POST /resident-logs`, and build a resident detail page with a timeline.
2. **Kanban work order board.** Work orders as cards in status columns, moved with buttons or drag-and-drop, with an optimistic update that rolls back when the API refuses (a `Completed` work order with cost 0).
3. **Optimistic concurrency.** `PUT` requires the `updatedAt` the client last saw. If the row changed since, answer 409 and show "Someone else edited this property" in the form.
4. **API specs with Jasmine and supertest.** Call `createApp` with an in-memory store and cover the status-code table.
5. **Server-side paging and sorting** for work orders, driven by the Material paginator and sort events.
6. **Run it in containers.** After Week 04 Tuesday, a `compose.yaml` that starts Postgres, runs migrations and the seed, and serves the API and the built Angular app behind nginx.

---

## What to Turn In

- **Deliverables:**
  1. The `property-project` GitHub repository, with `api/`, `web/`, `README.md`, and `DESIGN.md`.
  2. A 3–5 minute live demo on Week 04 Friday afternoon, from a freshly seeded database: run the seed and show its summary, walk the UI from the status dashboard to a record and its parent, create a record with the dependent person dropdown, and show `ng test` passing. Expect one question about your `DESIGN.md`.
- **Submission:** add your instructor as a collaborator on the private repository and submit its URL. The commit at the code-freeze time your instructor announces is the one graded.
- **Done when:**
  - [ ] Following `README.md` from a clean clone produces a running API and web app.
  - [ ] `npm run seed` prints the expected counts.
  - [ ] `GET /reports/work-order-status` matches the numbers above on a fresh seed.
  - [ ] `npx ng test --watch=false --browsers=ChromeHeadless` passes with at least 8 specs.
  - [ ] Every page in the Pages table works, including delete with a 409, a server error shown on a form field, and the dependent resident dropdown.
  - [ ] `DESIGN.md` states at least six decisions with justifications.

---

## Quick Command Reference

| Command (directory) | What it does |
|---------------------|--------------|
| `npm run dev` (`api/`) | Start the API with `--watch` and `--env-file=.env` |
| `npm run migrate` (`api/`) | Apply pending migrations |
| `npm run seed` (`api/`) | Reload the export into a clean database |
| `psql -U mean -d property` | Open a SQL prompt on the project database |
| `npx ng serve` (`web/`) | Serve the Angular app on `http://localhost:4200` |
| `npx ng test --watch=false --browsers=ChromeHeadless` (`web/`) | Run the Jasmine specs once in headless Chrome |
| `npx ng build` (`web/`) | Production build; catches template type errors `serve` may let slide |

---

## Troubleshooting

- **The API starts, then exits with `ECONNREFUSED 127.0.0.1:5432`.** Postgres is not running, or `DATABASE_URL` points at the wrong port. Start the Postgres service, and check `.env`.
- **`password authentication failed for user "mean"`.** The role exists with a different password, or not at all. Recreate it as the Week 02 Thursday lecture did, then `CREATE DATABASE property OWNER mean`.
- **`relation "properties" does not exist`.** You seeded before migrating, or migrated a different database. Run `npm run migrate`, then `npm run seed`.
- **The Angular app shows the error snackbar on every page.** The API is not running on the port in `environment.ts`, or CORS is refusing the request. Open the browser's Network tab: a request with status 0 and a CORS message in the Console means CORS; `ERR_CONNECTION_REFUSED` means the API is down.
- **Stuck for more than 30 minutes on one thing.** Write down what you expected, what happened, and what you tried, then ask. That habit is part of the job, not a failure.

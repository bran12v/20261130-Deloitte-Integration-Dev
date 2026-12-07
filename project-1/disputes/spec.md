# Project 1: Dispute Desk, a Chargeback Management System for Ledgerpoint Payments

You will build a working chargeback management system on your own, from an empty folder to a demo, over three weeks: an Express API, a Postgres database, and an Angular client, all running on your laptop. It is the first time you design and ship a whole system instead of finishing exercises inside one.

**What a chargeback management system is.** When a cardholder tells their bank a charge was wrong, the bank pulls the money back from the merchant. That reversal is a chargeback, and the merchant has a deadline to answer it with evidence (a delivery receipt, a signed invoice, a refund policy). A payment processor sits between the merchant and the card networks and runs a disputes team to work those cases. Its system answers three questions: *whose payments do we process* (merchants), *who do we work with there* (merchant contacts), and *which charges are being disputed, how much money is at stake, and where each case stands* (disputes moving through statuses until the network decides them Won or Lost). Week 08 of this program is Salesforce development. Salesforce has no standard object for a payment dispute; a processor that runs on Salesforce builds these three as custom objects joined by lookup relationships, with the status as a picklist and the status view as a summary report. When you open a Salesforce org in Week 08, you will already know that data model, because you built it here.

---

## The Scenario

Ledgerpoint Payments processes card payments for small and mid-size merchants: restaurants, apparel shops, electronics stores, travel operators, subscription boxes, and ticket sellers. When a cardholder disputes a charge, Ledgerpoint's Disputes Operations team works the case with the merchant until the card network rules on it. The team has tracked everything in a shared spreadsheet for six years. Leadership wants a real system: one place to see every merchant, the people there who answer for disputes, and every dispute in flight, plus a status view that shows how much disputed money sits in each status.

You are the engineer. Disputes Operations has handed you a full export of the old tracker (`resources/`), with a note warning that the data is messy. Your system must import that export, clean what can be cleaned, reject what cannot, and report exactly what it did.

---

## Prerequisites

- **Tools:** Node.js 26 LTS (24.15 or later also works), Postgres 18, Postman, VS Code, Git, and a GitHub account. These are the tools you installed in Weeks 01 and 02.
- **Pinned packages:** use exactly these versions, with `--save-exact`:

| Where | Install command |
|-------|-----------------|
| `api/` | `npm install express@5.3.0 zod@4.6.7 pg@8.23.1 --save-exact` |
| `api/` | `npm install prettier@3.10.1 --save-dev --save-exact` |
| `web/` | `npx @angular/cli@22.2.7 new web --test-runner=karma --style=css --ssr=false --skip-install`, run from `disputes-project/` |
| `web/` | `npm install @angular/common@22.2.6 @angular/compiler@22.2.6 @angular/core@22.2.6 @angular/forms@22.2.6 @angular/platform-browser@22.2.6 @angular/router@22.2.6 @angular/build@22.2.7 @angular/cli@22.2.7 @angular/compiler-cli@22.2.6 --save-exact`, run from `web/`. This one command installs everything; do not run a plain `npm install` first |
| `web/` | `npm install @angular/material@22.2.6 @angular/cdk@22.2.6 --save-exact`, then `npx ng add @angular/material@22.2.6 --theme=azure-blue --skip-confirmation` |

> **Where to do this project.** Create a new **private** GitHub repository named `disputes-project`, separate from `mean-labs`, and clone it **beside** your `mean-labs` folder, not inside it. It holds two projects, `api/` and `web/`, plus your `README.md` and `DESIGN.md` at the root. It becomes a portfolio piece, so commit early and often with meaningful messages.

```
disputes-project/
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
│      merchants       │─────────────▶│  merchant contacts   │
│  MER-1001 ...        │              │  MCT-2001 ...        │
└──────────────────────┘              └──────────────────────┘
           │ 1                                   ▲ 0..1
           │                                     │ merchant contact
           │ *                                   │
┌──────────────────────┐                         │
│       disputes       │─────────────────────────┘
│  DSP-3001 ...        │ *
└──────────────────────┘
```

- A **merchant** has many merchant contacts and many disputes (two one-to-many relationships).
- A **dispute** belongs to exactly one merchant, and may name one **merchant contact** (a many-to-one relationship), who must work at that same merchant.

### Data dictionary

The JSON field names below are the API contract. Column names in Postgres are yours to choose (snake_case, as in Week 02). Every resource also has server-managed `createdAt` and `updatedAt` timestamps.

**Merchant**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `MER-` followed by 4 digits; issued by the database for new merchants |
| `name` | string | Required, 1–120 characters, trimmed; **unique ignoring case** (`Quince Taqueria` and `quince taqueria` are the same merchant) |
| `merchantCategory` | string or null | One of `Restaurants`, `Apparel`, `Electronics`, `Travel`, `Subscriptions`, `Home Goods`, `Health & Beauty`, `Ticketing` |
| `type` | string | One of `Standard`, `Onboarding`, `High Risk` |
| `website` | string or null | Up to 200 characters |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `monthlyVolume` | number or null | Card volume processed per month, whole dollars, ≥ 0 |

**Merchant contact**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `MCT-` + 4 digits |
| `merchantId` | string | Required; must reference an existing merchant |
| `firstName`, `lastName` | string | Required, 1–60 characters, trimmed |
| `email` | string or null | Valid email, stored lowercase, **unique** when present |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `title` | string or null | Up to 100 characters |

**Dispute**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `DSP-` + 4 digits |
| `merchantId` | string | Required; must reference an existing merchant |
| `merchantName` | string | Read-only; returned on every read (a join), ignored on writes |
| `merchantContactId` | string or null | If present, must be a merchant contact **at the same merchant** |
| `name` | string | Required, 1–120 characters |
| `status` | string | One of `Opened`, `Evidence Requested`, `Evidence Submitted`, `Under Review`, `Won`, `Lost`, in that order. The first four are **open** |
| `disputedAmount` | number | Required, ≥ 0, at most 2 decimal places; **`Won` requires `disputedAmount > 0`** |
| `responseDueDate` | string | `YYYY-MM-DD` |

> **Aside — Why fix the contract before you write code.** In a real team, the API contract is what the front-end developer, the tester, and the integration partner build against while you are still writing the back end. Fixing field names on day one also means the instructor can test every trainee's API with the same requests. Inside that contract every decision is yours: table names, how you enforce "unique ignoring case", where each rule lives (zod, SQL constraint, or both), and how you structure the code.

---

## Importing the Legacy Export

Your `npm run seed` script reads the four files from `api/data/`, normalizes every record, and inserts the survivors **in one transaction**. Either the whole import lands or none of it does. Running it twice must give the same result, so it deletes existing rows first (disputes, then merchant contacts, then merchants) inside the same transaction. Dispute notes are imported only if you build that stretch goal.

Process each file in order (merchants, then merchant contacts, then disputes) and each record in file order. Apply these rules exactly, because the expected counts below depend on them.

**Every record:** trim every string; a string that is empty after trimming counts as missing.

**Merchants**
1. `name` missing: reject as `missing_field`.
2. Same name as a merchant already kept, ignoring case: **merge**. Do not insert it. Remember that its id now means the kept merchant's id, because merchant contacts and disputes in the later files still point at the duplicate's id.
3. `merchantCategory`: match the list ignoring case. Missing or unrecognized: `null`.
4. `type`: match the list ignoring case. Missing or unrecognized: `Onboarding`.
5. `monthlyVolume`: a number, or a string such as `"$1,374,000"`; strip `$` and `,` before converting. Missing: `null`.
6. `phone`: keep only the digits. If 11 digits starting with `1`, drop the `1`. Exactly 10 digits: format as `NNN-NNN-NNNN`. Anything else: `null`.

**Merchant contacts**
1. `firstName` or `lastName` missing: reject as `missing_field`.
2. Replace a merged merchant id with the kept merchant's id. If the merchant still does not exist: reject as `unknown_merchant`.
3. `email`: lowercase. Missing: `null`. Already used by a merchant contact you kept: reject as `duplicate_email`.
4. `phone`: the merchant phone rule.

**Disputes**
1. `name`, `status`, `disputedAmount`, or `responseDueDate` missing: reject as `missing_field`.
2. Replace a merged merchant id with the kept merchant's id. Unknown merchant: reject as `unknown_merchant`.
3. `status`: replace `-` and `_` with spaces, collapse repeated spaces, then match the list ignoring case. No match: reject as `invalid_status`.
4. `disputedAmount`: the `monthlyVolume` conversion. Negative: reject as `negative_amount`. `Won` with `0`: reject as `won_zero` (the export has none, but the rule exists).
5. `responseDueDate`: accept `YYYY-MM-DD`, an ISO timestamp (keep the first 10 characters), or `MM/DD/YYYY`.
6. `merchantContactId`: if it names a merchant contact you did not keep, or a merchant contact at a different merchant (after merging), set it to `null` and count it as **cleared**. The dispute itself still loads.

### Expected result

Your seed script prints a summary. The wording is yours, but the numbers must match:

```
merchants:           64 read,  60 loaded, 4 merged into an existing merchant
merchant contacts:  295 read, 283 loaded, 12 rejected (missing_field 3, unknown_merchant 6, duplicate_email 3)
disputes:           186 read, 174 loaded, 12 rejected (missing_field 4, unknown_merchant 3, invalid_status 2, negative_amount 3)
                    8 merchant contacts cleared
```

Two more checks after seeding. The merged merchant `Quince Taqueria` (`MER-1039`) has **5** merchant contacts and **2** disputes, including `MCT-2118`, `MCT-2252`, `DSP-3024`, and `DSP-3030`, which the export filed under its duplicate `MER-1061`. And `MCT-2280`, whose email is an uppercase copy of `MCT-2003`'s, is rejected.

> **Aside — Merge, reject, or repair.** Each rule above is a business decision, made here on Disputes Operations' behalf. Merging duplicates keeps the history attached to both copies. Rejecting an orphan merchant contact loses a person, but inventing a merchant for them would be worse. Clearing a bad merchant contact keeps a real dispute, and its deadline, in front of the team. Real migrations always produce a list like this, and the engineer who writes it down, and prints counts that prove it ran, is the one people trust. In `DESIGN.md`, name one rule you would push back on and say why.

> **Tip:** write the normalization as pure functions in their own module (`lib/normalize.js`) the first week, while the API still runs in memory. Your seed script imports the same module in Week 02 Friday. This is the move Week 01's `lib/normalize.js` and Week 02's Postgres store made: the rules stay put, only the storage changes.

---

## API Requirements (`api/`)

Use the Week 01–02 architecture: an app factory (`createApp`) that does not listen, a `server.js` that does, one router per resource, async store classes with the same method names in memory and in Postgres, zod schemas shared by `POST` and `PUT`, custom error classes, and one error-handling middleware. Configuration comes from `.env` through `node --env-file` (`PORT`, `DATABASE_URL`, `CORS_ORIGIN`); commit `.env.example`, never `.env`.

### Endpoints

| Method and path | Success | Notes |
|-----------------|---------|-------|
| `GET /health` | 200 | `{ "status": "ok" }` |
| `GET /merchants` | 200 | `?q=` (case-insensitive name contains), `?merchantCategory=`, `?type=`, `?limit=`, `?offset=` |
| `GET /merchants/:id` | 200 | |
| `GET /merchants/:id/merchant-contacts` | 200 | `{ count, items }` for one merchant |
| `GET /merchants/:id/disputes` | 200 | `{ count, items }` for one merchant |
| `POST /merchants` | 201 | `Location` header |
| `PUT /merchants/:id` | 200 | Full replace |
| `DELETE /merchants/:id` | 204 | **409** while the merchant has merchant contacts or disputes |
| `GET /merchant-contacts` | 200 | `?merchantId=`, `?q=` (first or last name contains), `?limit=`, `?offset=` |
| `GET /merchant-contacts/:id`, `POST /merchant-contacts`, `PUT /merchant-contacts/:id` | 200 / 201 / 200 | |
| `DELETE /merchant-contacts/:id` | 204 | Disputes that named this merchant contact keep loading, with `merchantContactId: null` |
| `GET /disputes` | 200 | `?status=`, `?merchantId=`, `?limit=`, `?offset=` |
| `GET /disputes/:id`, `POST /disputes`, `PUT /disputes/:id`, `DELETE /disputes/:id` | 200 / 201 / 200 / 204 | |
| `GET /reports/dispute-status` | 200 | See below |

**Pagination.** Paged lists return `{ count, total, limit, offset, items }`, as in Week 01. Default `limit` 20, maximum 200, minimum 1; `offset` ≥ 0; anything else is a 400. Sort by a stable order (name then id for merchants and merchant contacts, `responseDueDate` then id for disputes) so paging never repeats or skips a row.

**Status codes.** Use the Week 01 contract: 400 for any bad input (`{ "error": "validation_failed", "field": "...", "message": "..." }`), 404 for an unknown id, 409 when the request is well-formed but breaks a business rule or a uniqueness rule, 500 only for bugs. Specifically:

| Situation | Status | `field` |
|-----------|--------|---------|
| `merchantId` that does not exist on a merchant contact or dispute | 400 | `merchantId` |
| `merchantContactId` that does not exist, or works at another merchant | 400 | `merchantContactId` |
| Merchant name already taken (ignoring case) | 409 | |
| Merchant contact email already taken | 409 | |
| `Won` with `disputedAmount` 0 | 409 | |
| Deleting a merchant that still has merchant contacts or disputes | 409 | |
| A query parameter repeated (`?status=a&status=b`) | 400 | the parameter |

### The dispute status report

`GET /reports/dispute-status` is computed in SQL with `GROUP BY`, not in JavaScript. It returns all six statuses in order, **including statuses with no disputes** (count 0, amount 0), plus open totals. `amount` is the sum of `disputedAmount`:

```json
{
  "statuses": [
    { "status": "Opened", "count": 29, "amount": 31930 },
    { "status": "Evidence Requested", "count": 19, "amount": 19340 },
    { "status": "Evidence Submitted", "count": 25, "amount": 33205 },
    { "status": "Under Review", "count": 22, "amount": 21135 },
    { "status": "Won", "count": 40, "amount": 34305 },
    { "status": "Lost", "count": 39, "amount": 37215 }
  ],
  "open": { "count": 95, "amount": 105610 }
}
```

These are the numbers for a freshly seeded database. `count` and `amount` are JSON numbers, not strings.

> **Aside — Why the report belongs in SQL.** You could fetch 174 rows and `reduce` them in JavaScript, and with 174 rows it would even be fast. But the database already has the rows, an index, and an engine built for set-based aggregation. Week 02 Thursday rebuilt the billing report as one query for the same reason. The hard part is the zero rows: `GROUP BY` only produces groups for values that exist. A small list of the six statuses, `LEFT JOIN`ed to disputes, is one way to solve it.

### Database

- Database `disputes`, owned by the `mean` role from Week 02. Create it once with `psql -U postgres -c "CREATE DATABASE disputes OWNER mean"`. `DATABASE_URL=postgres://mean:mean@localhost:5432/disputes`.
- Schema changes live in numbered migration files run by your own runner (`npm run migrate`), as in Week 02 Friday: `001-...sql` for tables, keys, `CHECK`, `UNIQUE`, and foreign keys; `002-...sql` for indexes on every foreign-key column.
- New ids come from sequences, as Week 02 did with `TE-` ids. Start each sequence above the highest id in the export (merchants 1101, merchant contacts 2301, disputes 3201) so new rows never collide with imported ones.
- Every query is parameterized (`$1`, `$2`). No string-built SQL anywhere.
- Enforce every rule you can in the schema as well as in zod. The database is the last line of defense when someone bypasses the API.

> **Tip:** two constraints in this schema go beyond Week 02's examples. "Unique ignoring case" is a unique index on an expression: `CREATE UNIQUE INDEX merchants_name_lower_key ON merchants (lower(name));`. "Clear the merchant contact when the merchant contact is deleted" is a foreign-key action: `REFERENCES merchant_contacts (id) ON DELETE SET NULL`. "The merchant contact works at the same merchant" cannot be a simple `CHECK`, because it involves two tables, so the API enforces it.

---

## Front-End Requirements (`web/`)

An Angular 22 standalone application, built the Week 03 way: signals for component state, `inject()` for services, typed models in a `models.ts`, `HttpClient` services, typed reactive forms, the built-in control flow (`@if`, `@for`), Angular Material, and `environment.ts` holding `apiBaseUrl: 'http://localhost:3000'`.

### Pages

| Route | Page | Must do |
|-------|------|---------|
| `/` | Redirect | To `/dashboard` |
| `/dashboard` | Dispute status dashboard (**lazy-loaded**) | One card per status with count and disputed amount (`currency` pipe), open totals; each card links to the disputes list filtered by that status |
| `/merchants` | Merchants list | Material table with sort and paginator; name search; merchant category filter; row click opens the detail; "New merchant" button |
| `/merchants/new`, `/merchants/:id/edit` | Merchant form | Create and edit; native `<select>` for merchant category and type |
| `/merchants/:id` | Merchant detail | Merchant fields; **its merchant contacts** and **its disputes** in two tables; Edit, Delete, Add merchant contact, Add dispute |
| `/merchants/:id/merchant-contacts/new`, `/merchant-contacts/:id/edit` | Merchant contact form | Create (merchant pre-filled from the route) and edit |
| `/disputes` | Disputes list | Material table with sort and paginator; status filter that also reads `?status=` from the URL; merchant name links to the merchant |
| `/disputes/new`, `/disputes/:id/edit` | Dispute form | Merchant `<select>`; a merchant-contact `<select>` that **reloads with the chosen merchant's contacts** whenever the merchant changes; native `<input type="date">` for the response due date |
| `**` | Not found | |

### Behavior

- **Forms.** Client-side validators mirror the data dictionary (required, lengths, `disputedAmount ≥ 0`, phone pattern). When the API answers 400 or 409, the message appears on the matching control (`setErrors`), not only in a banner. A form with unsaved changes asks before navigating away (`canDeactivate`).
- **Deletes.** Confirm in a `MatDialog`. A 409 (a merchant that still has merchant contacts) appears as a readable `MatSnackBar` message, not as a silent failure.
- **States.** Every list shows a loading state, an empty state ("No disputes in Under Review"), and an error state. Rendering never throws on a `null` phone, a `null` merchant category, or a missing merchant contact.
- **Interceptor.** One functional interceptor prefixes `apiBaseUrl` onto relative URLs and shows a snackbar when the API is unreachable (status 0) or answers 5xx.
- **Formatting.** Money with the `currency` pipe, dates with the `date` pipe.

> **Aside — The dependent dropdown.** The merchant-contact list depends on the merchant. Every time the merchant control changes, fetch that merchant's contacts and drop any response still in flight for the previous merchant. Week 03 Wednesday taught the operator built for exactly this: `switchMap`. Also clear the selected merchant contact when the merchant changes, or you will submit a contact from the wrong merchant and meet your own 400.

---

## Testing Requirements

- **API: checked by hand in Postman.** Against a freshly seeded database, send at least one request to every endpoint and one for every row of the status-code table above, and confirm the status code and body. Nothing from Postman is submitted; the instructor repeats a sample of these requests when grading.
- **Web: Jasmine specs** that pass with `npx ng test --watch=false --browsers=ChromeHeadless`: at least **8** `it` blocks across at least **3** spec files, covering all three styles from Week 03 Thursday:
  1. a pure function, tested as a function (for example, a helper that totals the open statuses or picks a status's badge color);
  2. a component with `TestBed` (for example, the dashboard renders one card per status from a stubbed service);
  3. a service with `HttpTestingController` (for example, `list({ q: 'quince' })` sends `GET /merchants?q=quince`).
- Name every `it` as a full sentence. Edge cases first.

---

## Documentation Requirements

**`README.md`** at the repo root: what the system is, prerequisites with versions, and the exact steps from a clean clone to a running app: create the database, copy `.env.example` to `.env`, `npm install`, `npm run migrate`, `npm run seed`, start the API, start the web app. A reviewer follows it word for word on demo day.

**`DESIGN.md`** at the repo root:
1. An ASCII diagram of your tables, keys, and foreign keys.
2. Your endpoint table.
3. At least **six design decisions**, each stated in one sentence with a one-sentence justification. Choose from these or add your own:
   - Where each business rule is enforced (zod, SQL, or both), and why.
   - `ON DELETE SET NULL` versus blocking the delete of a merchant contact who is named on an open dispute.
   - What happens to a merchant contact's disputes when the contact moves to another merchant (`PUT` with a new `merchantId`).
   - Filtering in SQL versus in JavaScript, for one specific endpoint.
   - Client-side versus server-side sorting and paging in the Material tables.
   - Signal versus observable for one specific piece of state in the Angular app.
   - One import rule you would push back on with Disputes Operations.

---

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `disputedAmount` comes back as `"1550.00"` and the dashboard total reads `031930.00…` | `pg` returns `numeric` as a string. Convert in your row mapper with `Number(...)`, as Week 02 Friday did for hours. |
| A response due date comes back one day earlier than you stored | The `DATE` time-zone trap. Register the `DATE` type parser that returns the raw string, as in Week 02 Friday. On a disputes desk a deadline shown a day early is wasted time, and a day late is a lost case. |
| `?merchantCategory=Health & Beauty` comes back empty, or with a 400, instead of the `Health & Beauty` rows | The `&` ended the query string's value early, so the server received `merchantCategory=Health ` and a stray parameter. Never build a query string by concatenation: pass the filters as `this.http.get(url, { params: { merchantCategory: value } })`, and Angular encodes `&` as `%26` for you. In Postman, type the value as `Health %26 Beauty`. |
| `total` or `count` is a string | `count(*)` is `bigint`. Cast in SQL: `count(*)::int`. |
| Seed fails with `23503` on merchant contacts | Insert merchants before merchant contacts, and merchant contacts before disputes, and merge duplicate merchant ids *before* checking that the merchant exists. |
| Seed reports 11 merchant contacts cleared instead of 8 | You compared the merchant contact's merchant with the dispute's merchant *before* replacing the dispute's merged merchant id. Replace first, then compare. |
| `duplicate key value violates unique constraint "merchants_name_lower_key"` reaches the client as 500 | Map Postgres error code `23505` to a 409 in your error handler, alongside the `23503` mapping from Week 02. |
| New merchant ids skip a number (`MER-1102` after a failed insert) | Normal. Sequences are not rolled back with a failed transaction. Ids are identifiers, not counters. |
| Browser console: `blocked by CORS policy` | `CORS_ORIGIN=http://localhost:4200` in the API's `.env`, and the middleware answers `OPTIONS` with 204. Postman works either way, because only browsers enforce CORS. |
| `?status=Won&status=Lost` returns 500 | Express 5 parses a repeated key into an array. Reject anything that is not a single string with a 400. |
| The merchant-contact dropdown shows the previous merchant's people | Use `switchMap` on the merchant control's `valueChanges`, and reset the merchant-contact control. |
| Material table does not sort or page | Assign `dataSource.sort` and `dataSource.paginator` in `ngAfterViewInit`, from `viewChild.required(MatSort)` and `viewChild.required(MatPaginator)`, as in Week 03 Friday. In the constructor the template does not exist yet. |
| `npm install` after `ng new` fails with `ERESOLVE` | Pin the Angular packages right after `ng new --skip-install`, before the first plain `npm install`, exactly in the order shown under Prerequisites. |
| A `POST /merchants` that returned 201 earlier now returns 409 | You sent the same merchant name twice, and names are unique ignoring case. Change the name, or run `npm run seed` to start from clean data. |

---

## Stretch Goals

None of these is required to pass. Each is genuinely hard, and a finished one counts in your favor at grading.

1. **Dispute notes.** Import `dispute-notes.json`. Reject a note whose merchant contact was not kept (`unknown_merchant_contact`), clear a `disputeId` that was not kept, match `type` (`Call`, `Email`, `Portal Message`) ignoring case, and accept `occurredAt` as an ISO timestamp or as `YYYY-MM-DD HH:mm` in UTC. Expect 420 read, 406 loaded, 14 rejected, 5 dispute links cleared. Then add `/merchant-contacts/:id/dispute-notes` and `POST /dispute-notes`, and build a merchant contact detail page with a timeline.
2. **Kanban dispute board.** Disputes as cards in status columns, moved with buttons or drag-and-drop, with an optimistic update that rolls back when the API refuses (a `Won` dispute with `disputedAmount` 0).
3. **Optimistic concurrency.** `PUT` requires the `updatedAt` the client last saw. If the row changed since, answer 409 and show "Someone else edited this merchant" in the form.
4. **API specs with Jasmine and supertest.** Call `createApp` with an in-memory store and cover the status-code table.
5. **Server-side paging and sorting** for disputes, driven by the Material paginator and sort events.
6. **Run it in containers.** After Week 04 Tuesday, a `compose.yaml` that starts Postgres, runs migrations and the seed, and serves the API and the built Angular app behind nginx.

---

## What to Turn In

- **Deliverables:**
  1. The `disputes-project` GitHub repository, with `api/`, `web/`, `README.md`, and `DESIGN.md`.
  2. A 3–5 minute live demo on Week 04 Friday afternoon, from a freshly seeded database: run the seed and show its summary, walk the UI from the status dashboard to a record and its parent, create a record with the dependent person dropdown, and show `ng test` passing. Expect one question about your `DESIGN.md`.
- **Submission:** add your instructor as a collaborator on the private repository and submit its URL. The commit at the code-freeze time your instructor announces is the one graded.
- **Done when:**
  - [ ] Following `README.md` from a clean clone produces a running API and web app.
  - [ ] `npm run seed` prints the expected counts.
  - [ ] `GET /reports/dispute-status` matches the numbers above on a fresh seed.
  - [ ] `npx ng test --watch=false --browsers=ChromeHeadless` passes with at least 8 specs.
  - [ ] Every page in the Pages table works, including delete with a 409, a server error shown on a form field, and the dependent merchant-contact dropdown.
  - [ ] `DESIGN.md` states at least six decisions with justifications.

---

## Quick Command Reference

| Command (directory) | What it does |
|---------------------|--------------|
| `npm run dev` (`api/`) | Start the API with `--watch` and `--env-file=.env` |
| `npm run migrate` (`api/`) | Apply pending migrations |
| `npm run seed` (`api/`) | Reload the export into a clean database |
| `psql -U mean -d disputes` | Open a SQL prompt on the project database |
| `npx ng serve` (`web/`) | Serve the Angular app on `http://localhost:4200` |
| `npx ng test --watch=false --browsers=ChromeHeadless` (`web/`) | Run the Jasmine specs once in headless Chrome |
| `npx ng build` (`web/`) | Production build; catches template type errors `serve` may let slide |

---

## Troubleshooting

- **The API starts, then exits with `ECONNREFUSED 127.0.0.1:5432`.** Postgres is not running, or `DATABASE_URL` points at the wrong port. Start the Postgres service, and check `.env`.
- **`password authentication failed for user "mean"`.** The role exists with a different password, or not at all. Recreate it as the Week 02 Thursday lecture did, then `CREATE DATABASE disputes OWNER mean`.
- **`relation "merchants" does not exist`.** You seeded before migrating, or migrated a different database. Run `npm run migrate`, then `npm run seed`.
- **The Angular app shows the error snackbar on every page.** The API is not running on the port in `environment.ts`, or CORS is refusing the request. Open the browser's Network tab: a request with status 0 and a CORS message in the Console means CORS; `ERR_CONNECTION_REFUSED` means the API is down.
- **Stuck for more than 30 minutes on one thing.** Write down what you expected, what happened, and what you tried, then ask. That habit is part of the job, not a failure.

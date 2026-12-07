# Project 1: Supplier Ledger, a Purchasing System for Calloway Precision Components

You will build a working purchasing system on your own, from an empty folder to a demo, over three weeks: an Express API, a Postgres database, and an Angular client, all running on your laptop. It is the first time you design and ship a whole system instead of finishing exercises inside one.

**What a purchasing system is.** A purchasing system is the system a purchasing team lives in. It answers three questions: *who do we buy from* (vendors), *who do we deal with there* (vendor contacts), and *what have we ordered, and where is it* (purchase orders moving from draft through approval to received). Week 08 of this program is Salesforce development. In Salesforce you would build these three as custom objects: a vendor object, a vendor contact object with a lookup to its vendor, and a purchase order object with lookups to both, plus a picklist for the status and a summary report for the order-status view. When you open a Salesforce org in Week 08, you will already know the shape of that data model.

---

## The Scenario

Calloway Precision Components machines shafts, housings, and brackets for industrial equipment makers. Its purchasing team has tracked every supplier and every order in a shared spreadsheet for six years. Leadership wants a real system: one place to see every vendor, the people there, and every purchase order in flight, plus an order-status view that shows how much money is committed at each status.

You are the engineer. Purchasing has handed you a full export of the old tracker (`resources/`), with a note warning that the data is messy. Your system must import that export, clean what can be cleaned, reject what cannot, and report exactly what it did.

---

## Prerequisites

- **Tools:** Node.js 26 LTS (24.15 or later also works), Postgres 18, Postman, VS Code, Git, and a GitHub account. These are the tools you installed in Weeks 01 and 02.
- **Pinned packages:** use exactly these versions, with `--save-exact`:

| Where | Install command |
|-------|-----------------|
| `api/` | `npm install express@5.3.0 zod@4.6.7 pg@8.23.1 --save-exact` |
| `api/` | `npm install prettier@3.10.1 --save-dev --save-exact` |
| `web/` | `npx @angular/cli@22.2.7 new web --test-runner=karma --style=css --ssr=false --skip-install`, run from `procurement-project/` |
| `web/` | `npm install @angular/common@22.2.6 @angular/compiler@22.2.6 @angular/core@22.2.6 @angular/forms@22.2.6 @angular/platform-browser@22.2.6 @angular/router@22.2.6 @angular/build@22.2.7 @angular/cli@22.2.7 @angular/compiler-cli@22.2.6 --save-exact`, run from `web/`. This one command installs everything; do not run a plain `npm install` first |
| `web/` | `npm install @angular/material@22.2.6 @angular/cdk@22.2.6 --save-exact`, then `npx ng add @angular/material@22.2.6 --theme=azure-blue --skip-confirmation` |

> **Where to do this project.** Create a new **private** GitHub repository named `procurement-project`, separate from `mean-labs`, and clone it **beside** your `mean-labs` folder, not inside it. It holds two projects, `api/` and `web/`, plus your `README.md` and `DESIGN.md` at the root. It becomes a portfolio piece, so commit early and often with meaningful messages.

```
procurement-project/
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
│       vendors        │─────────────▶│   vendor_contacts    │
│  VND-1001 ...        │              │  VCT-2001 ...        │
└──────────────────────┘              └──────────────────────┘
           │ 1                                   ▲ 0..1
           │                                     │ vendor contact
           │ *                                   │
┌──────────────────────┐                         │
│   purchase_orders    │─────────────────────────┘
│  PO-3001 ...         │ *
└──────────────────────┘
```

- A **vendor** has many vendor contacts and many purchase orders (two one-to-many relationships).
- A **purchase order** belongs to exactly one vendor, and may name one **vendor contact** (a many-to-one relationship), who must work at that same vendor.

### Data dictionary

The JSON field names below are the API contract. Column names in Postgres are yours to choose (snake_case, as in Week 02). Every resource also has server-managed `createdAt` and `updatedAt` timestamps.

**Vendor**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `VND-` followed by 4 digits; issued by the database for new vendors |
| `name` | string | Required, 1–120 characters, trimmed; **unique ignoring case** (`Coldbrook Steel` and `coldbrook steel` are the same vendor) |
| `category` | string or null | One of `Raw Materials`, `Electronic Components`, `Packaging`, `MRO Supplies`, `Logistics Services`, `IT Hardware`, `Chemicals`, `Office Supplies` |
| `type` | string | One of `Active`, `Pending Review`, `Preferred` |
| `website` | string or null | Up to 200 characters |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `annualSpend` | number or null | Whole dollars, ≥ 0 |

**Vendor contact**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `VCT-` + 4 digits |
| `vendorId` | string | Required; must reference an existing vendor |
| `firstName`, `lastName` | string | Required, 1–60 characters, trimmed |
| `email` | string or null | Valid email, stored lowercase, **unique** when present |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `title` | string or null | Up to 100 characters |

**Purchase order**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `PO-` + 4 digits |
| `vendorId` | string | Required; must reference an existing vendor |
| `vendorName` | string | Read-only; returned on every read (a join), ignored on writes |
| `vendorContactId` | string or null | If present, must be a vendor contact **at the same vendor** |
| `name` | string | Required, 1–120 characters |
| `status` | string | One of `Draft`, `Pending Approval`, `Approved`, `Shipped`, `Fully Received`, `Cancelled`, in that order. The first four are **open** |
| `orderTotal` | number | Required, ≥ 0, at most 2 decimal places; **`Fully Received` requires `orderTotal > 0`** |
| `expectedDate` | string | `YYYY-MM-DD` |

> **Aside — Why fix the contract before you write code.** In a real team, the API contract is what the front-end developer, the tester, and the integration partner build against while you are still writing the back end. Fixing field names on day one also means the instructor can test every trainee's API with the same requests. Inside that contract every decision is yours: table names, how you enforce "unique ignoring case", where each rule lives (zod, SQL constraint, or both), and how you structure the code.

---

## Importing the Legacy Export

Your `npm run seed` script reads the four files from `api/data/`, normalizes every record, and inserts the survivors **in one transaction**. Either the whole import lands or none of it does. Running it twice must give the same result, so it deletes existing rows first (purchase orders, then vendor contacts, then vendors) inside the same transaction. Vendor communications are imported only if you build that stretch goal.

Process each file in order (vendors, then vendor contacts, then purchase orders) and each record in file order. Apply these rules exactly, because the expected counts below depend on them.

**Every record:** trim every string; a string that is empty after trimming counts as missing.

**Vendors**
1. `name` missing: reject as `missing_field`.
2. Same name as a vendor already kept, ignoring case: **merge**. Do not insert it. Remember that its id now means the kept vendor's id, because vendor contacts and purchase orders in the later files still point at the duplicate's id.
3. `category`: match the list ignoring case. Missing or unrecognized: `null`.
4. `type`: match the list ignoring case. Missing or unrecognized: `Pending Review`.
5. `annualSpend`: a number, or a string such as `"$4,255,000"`; strip `$` and `,` before converting. Missing: `null`.
6. `phone`: keep only the digits. If 11 digits starting with `1`, drop the `1`. Exactly 10 digits: format as `NNN-NNN-NNNN`. Anything else: `null`.

**Vendor contacts**
1. `firstName` or `lastName` missing: reject as `missing_field`.
2. Replace a merged vendor id with the kept vendor's id. If the vendor still does not exist: reject as `unknown_vendor`.
3. `email`: lowercase. Missing: `null`. Already used by a vendor contact you kept: reject as `duplicate_email`.
4. `phone`: the vendor phone rule.

**Purchase orders**
1. `name`, `status`, `orderTotal`, or `expectedDate` missing: reject as `missing_field`.
2. Replace a merged vendor id with the kept vendor's id. Unknown vendor: reject as `unknown_vendor`.
3. `status`: replace `-` and `_` with spaces, collapse repeated spaces, then match the list ignoring case. No match: reject as `invalid_status`.
4. `orderTotal`: the `annualSpend` conversion. Negative: reject as `negative_amount`. `Fully Received` with `0`: reject as `fully_received_zero` (the export has none, but the rule exists).
5. `expectedDate`: accept `YYYY-MM-DD`, an ISO timestamp (keep the first 10 characters), or `MM/DD/YYYY`.
6. `vendorContactId`: if it names a vendor contact you did not keep, or a vendor contact at a different vendor (after merging), set it to `null` and count it as **cleared**. The purchase order itself still loads.

### Expected result

Your seed script prints a summary. The wording is yours, but the numbers must match:

```
vendors:          64 read, 60 loaded, 4 merged into an existing vendor
vendor contacts: 272 read, 260 loaded, 12 rejected (missing_field 3, unknown_vendor 6, duplicate_email 3)
purchase orders: 199 read, 187 loaded, 12 rejected (missing_field 4, unknown_vendor 3, invalid_status 2, negative_amount 3)
                 7 vendor contacts cleared
```

Two more checks after seeding. The merged vendor `Coldbrook Steel` (`VND-1025`) has **8** vendor contacts and **4** purchase orders, including `VCT-2049`, `VCT-2061`, `PO-3137`, and `PO-3183`, which the export filed under its duplicate `VND-1061`. And `VCT-2260`, whose email is an uppercase copy of `VCT-2021`'s, is rejected.

> **Aside — Merge, reject, or repair.** Each rule above is a business decision, made here on Purchasing's behalf. Merging duplicates keeps the order history attached to both copies of a vendor. Rejecting an orphan vendor contact loses a person, but inventing a vendor for them would be worse. Clearing a bad vendor contact keeps a real order, and the money committed to it, on the books. Real migrations always produce a list like this, and the engineer who writes it down, and prints counts that prove it ran, is the one people trust. In `DESIGN.md`, name one rule you would push back on and say why.

> **Tip:** write the normalization as pure functions in their own module (`lib/normalize.js`) the first week, while the API still runs in memory. Your seed script imports the same module in Week 02 Friday. This is the move Week 01's `lib/normalize.js` and Week 02's Postgres store made: the rules stay put, only the storage changes.

---

## API Requirements (`api/`)

Use the Week 01–02 architecture: an app factory (`createApp`) that does not listen, a `server.js` that does, one router per resource, async store classes with the same method names in memory and in Postgres, zod schemas shared by `POST` and `PUT`, custom error classes, and one error-handling middleware. Configuration comes from `.env` through `node --env-file` (`PORT`, `DATABASE_URL`, `CORS_ORIGIN`); commit `.env.example`, never `.env`.

### Endpoints

| Method and path | Success | Notes |
|-----------------|---------|-------|
| `GET /health` | 200 | `{ "status": "ok" }` |
| `GET /vendors` | 200 | `?q=` (case-insensitive name contains), `?category=`, `?type=`, `?limit=`, `?offset=` |
| `GET /vendors/:id` | 200 | |
| `GET /vendors/:id/vendor-contacts` | 200 | `{ count, items }` for one vendor |
| `GET /vendors/:id/purchase-orders` | 200 | `{ count, items }` for one vendor |
| `POST /vendors` | 201 | `Location` header |
| `PUT /vendors/:id` | 200 | Full replace |
| `DELETE /vendors/:id` | 204 | **409** while the vendor has vendor contacts or purchase orders |
| `GET /vendor-contacts` | 200 | `?vendorId=`, `?q=` (first or last name contains), `?limit=`, `?offset=` |
| `GET /vendor-contacts/:id`, `POST /vendor-contacts`, `PUT /vendor-contacts/:id` | 200 / 201 / 200 | |
| `DELETE /vendor-contacts/:id` | 204 | Purchase orders that named this vendor contact keep loading, with `vendorContactId: null` |
| `GET /purchase-orders` | 200 | `?status=`, `?vendorId=`, `?limit=`, `?offset=` |
| `GET /purchase-orders/:id`, `POST /purchase-orders`, `PUT /purchase-orders/:id`, `DELETE /purchase-orders/:id` | 200 / 201 / 200 / 204 | |
| `GET /reports/order-status` | 200 | See below |

**Pagination.** Paged lists return `{ count, total, limit, offset, items }`, as in Week 01. Default `limit` 20, maximum 200, minimum 1; `offset` ≥ 0; anything else is a 400. Sort by a stable order (name then id for vendors and vendor contacts, `expectedDate` then id for purchase orders) so paging never repeats or skips a row.

**Status codes.** Use the Week 01 contract: 400 for any bad input (`{ "error": "validation_failed", "field": "...", "message": "..." }`), 404 for an unknown id, 409 when the request is well-formed but breaks a business rule or a uniqueness rule, 500 only for bugs. Specifically:

| Situation | Status | `field` |
|-----------|--------|---------|
| `vendorId` that does not exist on a vendor contact or purchase order | 400 | `vendorId` |
| `vendorContactId` that does not exist, or works at another vendor | 400 | `vendorContactId` |
| Vendor name already taken (ignoring case) | 409 | |
| Vendor contact email already taken | 409 | |
| `Fully Received` with `orderTotal` 0 | 409 | |
| Deleting a vendor that still has vendor contacts or purchase orders | 409 | |
| A query parameter repeated (`?status=a&status=b`) | 400 | the parameter |

### The order-status report

`GET /reports/order-status` is computed in SQL with `GROUP BY`, not in JavaScript. It returns all six statuses in order, **including statuses with no purchase orders** (count 0, amount 0), plus open totals:

```json
{
  "statuses": [
    { "status": "Draft", "count": 29, "amount": 861100 },
    { "status": "Pending Approval", "count": 39, "amount": 1349800 },
    { "status": "Approved", "count": 25, "amount": 825150 },
    { "status": "Shipped", "count": 21, "amount": 560950 },
    { "status": "Fully Received", "count": 35, "amount": 1326250 },
    { "status": "Cancelled", "count": 38, "amount": 1227600 }
  ],
  "open": { "count": 114, "amount": 3597000 }
}
```

These are the numbers for a freshly seeded database. `count` and `amount` are JSON numbers, not strings. `amount` is the sum of `orderTotal`.

> **Aside — Why the report belongs in SQL.** You could fetch 187 rows and `reduce` them in JavaScript, and with 187 rows it would even be fast. But the database already has the rows, an index, and an engine built for set-based aggregation. Week 02 Thursday rebuilt the billing report as one query for the same reason. The hard part is the zero rows: `GROUP BY` only produces groups for values that exist. A small list of the six statuses, `LEFT JOIN`ed to purchase orders, is one way to solve it.

### Database

- Database `procurement`, owned by the `mean` role from Week 02. Create it once with `psql -U postgres -c "CREATE DATABASE procurement OWNER mean"`. `DATABASE_URL=postgres://mean:mean@localhost:5432/procurement`.
- Schema changes live in numbered migration files run by your own runner (`npm run migrate`), as in Week 02 Friday: `001-...sql` for tables, keys, `CHECK`, `UNIQUE`, and foreign keys; `002-...sql` for indexes on every foreign-key column.
- New ids come from sequences, as Week 02 did with `TE-` ids. Start each sequence above the highest id in the export (vendors 1101, vendor contacts 2301, purchase orders 3201) so new rows never collide with imported ones.
- Every query is parameterized (`$1`, `$2`). No string-built SQL anywhere.
- Enforce every rule you can in the schema as well as in zod. The database is the last line of defense when someone bypasses the API.

> **Tip:** two constraints in this schema go beyond Week 02's examples. "Unique ignoring case" is a unique index on an expression: `CREATE UNIQUE INDEX vendors_name_lower_key ON vendors (lower(name));`. "Clear the vendor contact when the vendor contact is deleted" is a foreign-key action: `REFERENCES vendor_contacts (id) ON DELETE SET NULL`. "The vendor contact works at the same vendor" cannot be a simple `CHECK`, because it involves two tables, so the API enforces it.

---

## Front-End Requirements (`web/`)

An Angular 22 standalone application, built the Week 03 way: signals for component state, `inject()` for services, typed models in a `models.ts`, `HttpClient` services, typed reactive forms, the built-in control flow (`@if`, `@for`), Angular Material, and `environment.ts` holding `apiBaseUrl: 'http://localhost:3000'`.

### Pages

| Route | Page | Must do |
|-------|------|---------|
| `/` | Redirect | To `/dashboard` |
| `/dashboard` | Order-status dashboard (**lazy-loaded**) | One card per status with count and amount (`currency` pipe), open totals; each card links to the purchase orders list filtered by that status |
| `/vendors` | Vendors list | Material table with sort and paginator; name search; category filter; row click opens the detail; "New vendor" button |
| `/vendors/new`, `/vendors/:id/edit` | Vendor form | Create and edit; native `<select>` for category and type |
| `/vendors/:id` | Vendor detail | Vendor fields; **its vendor contacts** and **its purchase orders** in two tables; Edit, Delete, Add vendor contact, Add purchase order |
| `/vendors/:id/vendor-contacts/new`, `/vendor-contacts/:id/edit` | Vendor contact form | Create (vendor pre-filled from the route) and edit |
| `/purchase-orders` | Purchase orders list | Material table with sort and paginator; status filter that also reads `?status=` from the URL; vendor name links to the vendor |
| `/purchase-orders/new`, `/purchase-orders/:id/edit` | Purchase order form | Vendor `<select>`; a vendor-contact `<select>` that **reloads with the chosen vendor's contacts** whenever the vendor changes; native `<input type="date">` for the expected date |
| `**` | Not found | |

### Behavior

- **Forms.** Client-side validators mirror the data dictionary (required, lengths, `orderTotal ≥ 0`, phone pattern). When the API answers 400 or 409, the message appears on the matching control (`setErrors`), not only in a banner. A form with unsaved changes asks before navigating away (`canDeactivate`).
- **Deletes.** Confirm in a `MatDialog`. A 409 (a vendor that still has vendor contacts) appears as a readable `MatSnackBar` message, not as a silent failure.
- **States.** Every list shows a loading state, an empty state ("No purchase orders with status Shipped"), and an error state. Rendering never throws on a `null` phone, a `null` category, or a missing vendor contact.
- **Interceptor.** One functional interceptor prefixes `apiBaseUrl` onto relative URLs and shows a snackbar when the API is unreachable (status 0) or answers 5xx.
- **Formatting.** Money with the `currency` pipe, dates with the `date` pipe.

> **Aside — The dependent dropdown.** The vendor-contact list depends on the vendor. Every time the vendor control changes, fetch that vendor's contacts and drop any response still in flight for the previous vendor. Week 03 Wednesday taught the operator built for exactly this: `switchMap`. Also clear the selected vendor contact when the vendor changes, or you will submit a sales rep from the wrong supplier and meet your own 400.

---

## Testing Requirements

- **API: checked by hand in Postman.** Against a freshly seeded database, send at least one request to every endpoint and one for every row of the status-code table above, and confirm the status code and body. Nothing from Postman is submitted; the instructor repeats a sample of these requests when grading.
- **Web: Jasmine specs** that pass with `npx ng test --watch=false --browsers=ChromeHeadless`: at least **8** `it` blocks across at least **3** spec files, covering all three styles from Week 03 Thursday:
  1. a pure function, tested as a function (for example, a helper that totals open statuses or picks a status's badge color);
  2. a component with `TestBed` (for example, the dashboard renders one card per status from a stubbed service);
  3. a service with `HttpTestingController` (for example, `list({ q: 'coldbrook' })` sends `GET /vendors?q=coldbrook`).
- Name every `it` as a full sentence. Edge cases first.

---

## Documentation Requirements

**`README.md`** at the repo root: what the system is, prerequisites with versions, and the exact steps from a clean clone to a running app: create the database, copy `.env.example` to `.env`, `npm install`, `npm run migrate`, `npm run seed`, start the API, start the web app. A reviewer follows it word for word on demo day.

**`DESIGN.md`** at the repo root:
1. An ASCII diagram of your tables, keys, and foreign keys.
2. Your endpoint table.
3. At least **six design decisions**, each stated in one sentence with a one-sentence justification. Choose from these or add your own:
   - Where each business rule is enforced (zod, SQL, or both), and why.
   - `ON DELETE SET NULL` versus blocking the delete of a vendor contact who is named on a purchase order.
   - What happens to a vendor contact's purchase orders when the vendor contact moves to another vendor (`PUT` with a new `vendorId`).
   - Filtering in SQL versus in JavaScript, for one specific endpoint.
   - Client-side versus server-side sorting and paging in the Material tables.
   - Signal versus observable for one specific piece of state in the Angular app.
   - One import rule you would push back on with Purchasing.

---

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `orderTotal` comes back as `"16300.00"` and the dashboard total reads `0861100.00…` | `pg` returns `numeric` as a string. Convert in your row mapper with `Number(...)`, as Week 02 Friday did for hours. |
| An expected date comes back one day earlier than you stored | The `DATE` time-zone trap. Register the `DATE` type parser that returns the raw string, as in Week 02 Friday. |
| `total` or `count` is a string | `count(*)` is `bigint`. Cast in SQL: `count(*)::int`. |
| Seed fails with `23503` on vendor contacts | Insert vendors before vendor contacts, and vendor contacts before purchase orders, and merge duplicate vendor ids *before* checking that the vendor exists. |
| Seed reports 11 vendor contacts cleared instead of 7 | You compared the vendor contact's vendor with the purchase order's vendor *before* replacing the purchase order's merged vendor id. Replace first, then compare. |
| `duplicate key value violates unique constraint "vendors_name_lower_key"` reaches the client as 500 | Map Postgres error code `23505` to a 409 in your error handler, alongside the `23503` mapping from Week 02. |
| New vendor ids skip a number (`VND-1102` after a failed insert) | Normal. Sequences are not rolled back with a failed transaction. Ids are identifiers, not counters. |
| Browser console: `blocked by CORS policy` | `CORS_ORIGIN=http://localhost:4200` in the API's `.env`, and the middleware answers `OPTIONS` with 204. Postman works either way, because only browsers enforce CORS. |
| `?status=Approved&status=Shipped` returns 500 | Express 5 parses a repeated key into an array. Reject anything that is not a single string with a 400. |
| The vendor-contact dropdown shows the previous vendor's people | Use `switchMap` on the vendor control's `valueChanges`, and reset the vendor-contact control. |
| Material table does not sort or page | Assign `dataSource.sort` and `dataSource.paginator` in `ngAfterViewInit`, from `viewChild.required(MatSort)` and `viewChild.required(MatPaginator)`, as in Week 03 Friday. In the constructor the template does not exist yet. |
| `npm install` after `ng new` fails with `ERESOLVE` | Pin the Angular packages right after `ng new --skip-install`, before the first plain `npm install`, exactly in the order shown under Prerequisites. |
| A `POST /vendors` that returned 201 earlier now returns 409 | You sent the same vendor name twice, and names are unique ignoring case. Change the name, or run `npm run seed` to start from clean data. |

---

## Stretch Goals

None of these is required to pass. Each is genuinely hard, and a finished one counts in your favor at grading.

1. **Vendor communications.** Import `vendor-communications.json`. Reject a communication whose vendor contact was not kept (`unknown_vendor_contact`), clear a `purchaseOrderId` that was not kept, match `type` (`Call`, `Email`, `Site Visit`) ignoring case, and accept `occurredAt` as an ISO timestamp or as `YYYY-MM-DD HH:mm` in UTC. Expect 420 read, 406 loaded, 14 rejected, 3 purchase order links cleared. Then add `/vendor-contacts/:id/vendor-communications` and `POST /vendor-communications`, and build a vendor contact detail page with a timeline.
2. **Kanban order board.** Purchase orders as cards in status columns, moved with buttons or drag-and-drop, with an optimistic update that rolls back when the API refuses (a `Fully Received` with order total 0).
3. **Optimistic concurrency.** `PUT` requires the `updatedAt` the client last saw. If the row changed since, answer 409 and show "Someone else edited this vendor" in the form.
4. **API specs with Jasmine and supertest.** Call `createApp` with an in-memory store and cover the status-code table.
5. **Server-side paging and sorting** for purchase orders, driven by the Material paginator and sort events.
6. **Run it in containers.** After Week 04 Tuesday, a `compose.yaml` that starts Postgres, runs migrations and the seed, and serves the API and the built Angular app behind nginx.

---

## What to Turn In

- **Deliverables:**
  1. The `procurement-project` GitHub repository, with `api/`, `web/`, `README.md`, and `DESIGN.md`.
  2. A 3–5 minute live demo on Week 04 Friday afternoon, from a freshly seeded database: run the seed and show its summary, walk the UI from the status dashboard to a record and its parent, create a record with the dependent person dropdown, and show `ng test` passing. Expect one question about your `DESIGN.md`.
- **Submission:** add your instructor as a collaborator on the private repository and submit its URL. The commit at the code-freeze time your instructor announces is the one graded.
- **Done when:**
  - [ ] Following `README.md` from a clean clone produces a running API and web app.
  - [ ] `npm run seed` prints the expected counts.
  - [ ] `GET /reports/order-status` matches the numbers above on a fresh seed.
  - [ ] `npx ng test --watch=false --browsers=ChromeHeadless` passes with at least 8 specs.
  - [ ] Every page in the Pages table works, including delete with a 409, a server error shown on a form field, and the dependent vendor-contact dropdown.
  - [ ] `DESIGN.md` states at least six decisions with justifications.

---

## Quick Command Reference

| Command (directory) | What it does |
|---------------------|--------------|
| `npm run dev` (`api/`) | Start the API with `--watch` and `--env-file=.env` |
| `npm run migrate` (`api/`) | Apply pending migrations |
| `npm run seed` (`api/`) | Reload the export into a clean database |
| `psql -U mean -d procurement` | Open a SQL prompt on the project database |
| `npx ng serve` (`web/`) | Serve the Angular app on `http://localhost:4200` |
| `npx ng test --watch=false --browsers=ChromeHeadless` (`web/`) | Run the Jasmine specs once in headless Chrome |
| `npx ng build` (`web/`) | Production build; catches template type errors `serve` may let slide |

---

## Troubleshooting

- **The API starts, then exits with `ECONNREFUSED 127.0.0.1:5432`.** Postgres is not running, or `DATABASE_URL` points at the wrong port. Start the Postgres service, and check `.env`.
- **`password authentication failed for user "mean"`.** The role exists with a different password, or not at all. Recreate it as the Week 02 Thursday lecture did, then `CREATE DATABASE procurement OWNER mean`.
- **`relation "vendors" does not exist`.** You seeded before migrating, or migrated a different database. Run `npm run migrate`, then `npm run seed`.
- **The Angular app shows the error snackbar on every page.** The API is not running on the port in `environment.ts`, or CORS is refusing the request. Open the browser's Network tab: a request with status 0 and a CORS message in the Console means CORS; `ERR_CONNECTION_REFUSED` means the API is down.
- **Stuck for more than 30 minutes on one thing.** Write down what you expected, what happened, and what you tried, then ask. That habit is part of the job, not a failure.

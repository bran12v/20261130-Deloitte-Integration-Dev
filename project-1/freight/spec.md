# Project 1: Load Tracker, a Shipment Tracking System for Crosswind Freight Brokerage

You will build a working shipment tracking system on your own, from an empty folder to a demo, over three weeks: an Express API, a Postgres database, and an Angular client, all running on your laptop. It is the first time you design and ship a whole system instead of finishing exercises inside one.

**What a shipment tracking system is.** A freight broker does not own trucks: it takes loads from shippers and books carriers to move them, and its tracking system is where the broker's carrier operations team lives all day. It answers three questions: *who ships with us* (shippers), *who do we talk to there* (shipping contacts, the people who tender loads and sign for deliveries), and *where is every load right now, and what are we charging for it* (shipments moving through statuses from booked to delivered). Week 08 of this program is Salesforce development. A broker that runs on Salesforce models this same shape: a shipper object, a shipping contact object with a lookup to its shipper, a shipment object with lookups to both, a picklist for the status, and a summary report for the status view. When you open a Salesforce org in Week 08, you will already know the data model.

---

## The Scenario

Crosswind Freight Brokerage moves full-truckload, less-than-truckload, and expedited freight for about 60 shippers: food producers, building-materials suppliers, auto-parts plants, chemical makers, and more. Its carrier operations team has tracked every load in a shared spreadsheet for six years. Leadership wants a real system: one place to see every shipper, the people there, and every load in motion, plus a status view that shows how many shipments, and how much freight revenue, sit in each status.

You are the engineer. Carrier Operations has handed you a full export of the old tracker (`resources/`), with a note warning that the data is messy. Your system must import that export, clean what can be cleaned, reject what cannot, and report exactly what it did.

---

## Prerequisites

- **Tools:** Node.js 26 LTS (24.15 or later also works), Postgres 18, Postman, VS Code, Git, and a GitHub account. These are the tools you installed in Weeks 01 and 02.
- **Pinned packages:** use exactly these versions, with `--save-exact`:

| Where | Install command |
|-------|-----------------|
| `api/` | `npm install express@5.3.0 zod@4.6.7 pg@8.23.1 --save-exact` |
| `api/` | `npm install prettier@3.10.1 --save-dev --save-exact` |
| `web/` | `npx @angular/cli@22.2.7 new web --test-runner=karma --style=css --ssr=false --skip-install`, run from `freight-project/` |
| `web/` | `npm install @angular/common@22.2.6 @angular/compiler@22.2.6 @angular/core@22.2.6 @angular/forms@22.2.6 @angular/platform-browser@22.2.6 @angular/router@22.2.6 @angular/build@22.2.7 @angular/cli@22.2.7 @angular/compiler-cli@22.2.6 --save-exact`, run from `web/`. This one command installs everything; do not run a plain `npm install` first |
| `web/` | `npm install @angular/material@22.2.6 @angular/cdk@22.2.6 --save-exact`, then `npx ng add @angular/material@22.2.6 --theme=azure-blue --skip-confirmation` |

> **Where to do this project.** Create a new **private** GitHub repository named `freight-project`, separate from `mean-labs`, and clone it **beside** your `mean-labs` folder, not inside it. It holds two projects, `api/` and `web/`, plus your `README.md` and `DESIGN.md` at the root. It becomes a portfolio piece, so commit early and often with meaningful messages.

```
freight-project/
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
│       shippers       │─────────────▶│  shipping contacts   │
│  SHP-1001 ...        │              │  SCT-2001 ...        │
└──────────────────────┘              └──────────────────────┘
           │ 1                                   ▲ 0..1
           │                                     │ shipping contact
           │ *                                   │
┌──────────────────────┐                         │
│      shipments       │─────────────────────────┘
│  LD-3001 ...         │ *
└──────────────────────┘
```

- A **shipper** has many shipping contacts and many shipments (two one-to-many relationships).
- A **shipment** belongs to exactly one shipper, and may name one **shipping contact** for the load (a many-to-one relationship), who must work at that same shipper.

### Data dictionary

The JSON field names below are the API contract. Column names in Postgres are yours to choose (snake_case, as in Week 02). Every resource also has server-managed `createdAt` and `updatedAt` timestamps.

**Shipper**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `SHP-` followed by 4 digits; issued by the database for new shippers |
| `name` | string | Required, 1–120 characters, trimmed; **unique ignoring case** (`Ironweed Drivetrain` and `ironweed drivetrain` are the same shipper) |
| `industry` | string or null | One of `Food & Beverage`, `Building Materials`, `Consumer Electronics`, `Automotive Parts`, `Paper & Packaging`, `Chemicals`, `Furniture`, `Agriculture` |
| `type` | string | The commercial relationship: one of `Contract`, `Spot`, `Dedicated` |
| `website` | string or null | Up to 200 characters |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `annualFreightSpend` | number or null | Whole dollars, ≥ 0 |

**Shipping contact**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `SCT-` + 4 digits |
| `shipperId` | string | Required; must reference an existing shipper |
| `firstName`, `lastName` | string | Required, 1–60 characters, trimmed |
| `email` | string or null | Valid email, stored lowercase, **unique** when present |
| `phone` | string or null | Stored as `NNN-NNN-NNNN` |
| `title` | string or null | Up to 100 characters |

**Shipment**

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `LD-` + 4 digits (a load number) |
| `shipperId` | string | Required; must reference an existing shipper |
| `shipperName` | string | Read-only; returned on every read (a join), ignored on writes |
| `shippingContactId` | string or null | If present, must be a shipping contact **at the same shipper** |
| `name` | string | Required, 1–120 characters (the shipper, the lane, and the service, such as `Stone Wagon - Chicago to Dallas (Expedited)`) |
| `status` | string | One of `Booked`, `Picked Up`, `In Transit`, `Out for Delivery`, `Delivered`, `Cancelled`, in that order. The first four are **open** |
| `freightCharge` | number | Required, ≥ 0, at most 2 decimal places; **`Delivered` requires `freightCharge > 0`** |
| `deliveryDate` | string | `YYYY-MM-DD` |

> **Aside — Why fix the contract before you write code.** In a real team, the API contract is what the front-end developer, the tester, and the integration partner build against while you are still writing the back end. Fixing field names on day one also means the instructor can test every trainee's API with the same requests. Inside that contract every decision is yours: table names, how you enforce "unique ignoring case", where each rule lives (zod, SQL constraint, or both), and how you structure the code.

---

## Importing the Legacy Export

Your `npm run seed` script reads the four files from `api/data/`, normalizes every record, and inserts the survivors **in one transaction**. Either the whole import lands or none of it does. Running it twice must give the same result, so it deletes existing rows first (shipments, then shipping contacts, then shippers) inside the same transaction. Shipment updates are imported only if you build that stretch goal.

Process each file in order (shippers, then shipping contacts, then shipments) and each record in file order. Apply these rules exactly, because the expected counts below depend on them.

**Every record:** trim every string; a string that is empty after trimming counts as missing.

**Shippers**
1. `name` missing: reject as `missing_field`.
2. Same name as a shipper already kept, ignoring case: **merge**. Do not insert it. Remember that its id now means the kept shipper's id, because shipping contacts and shipments in the later files still point at the duplicate's id.
3. `industry`: match the list ignoring case. Missing or unrecognized: `null`.
4. `type`: match the list ignoring case. Missing or unrecognized: `Spot`.
5. `annualFreightSpend`: a number, or a string such as `"$1,652,500"`; strip `$` and `,` before converting. Missing: `null`.
6. `phone`: keep only the digits. If 11 digits starting with `1`, drop the `1`. Exactly 10 digits: format as `NNN-NNN-NNNN`. Anything else: `null`.

**Shipping contacts**
1. `firstName` or `lastName` missing: reject as `missing_field`.
2. Replace a merged shipper id with the kept shipper's id. If the shipper still does not exist: reject as `unknown_shipper`.
3. `email`: lowercase. Missing: `null`. Already used by a shipping contact you kept: reject as `duplicate_email`.
4. `phone`: the shipper phone rule.

**Shipments**
1. `name`, `status`, `freightCharge`, or `deliveryDate` missing: reject as `missing_field`.
2. Replace a merged shipper id with the kept shipper's id. Unknown shipper: reject as `unknown_shipper`.
3. `status`: replace `-` and `_` with spaces, collapse repeated spaces, then match the list ignoring case. No match: reject as `invalid_status`.
4. `freightCharge`: the `annualFreightSpend` conversion. Negative: reject as `negative_amount`. `Delivered` with `0`: reject as `delivered_zero` (the export has none, but the rule exists).
5. `deliveryDate`: accept `YYYY-MM-DD`, an ISO timestamp (keep the first 10 characters), or `MM/DD/YYYY`.
6. `shippingContactId`: if it names a shipping contact you did not keep, or a shipping contact at a different shipper (after merging), set it to `null` and count it as **cleared**. The shipment itself still loads.

### Expected result

Your seed script prints a summary. The wording is yours, but the numbers must match:

```
shippers:           64 read, 60 loaded, 4 merged into an existing shipper
shipping contacts: 275 read, 263 loaded, 12 rejected (missing_field 3, unknown_shipper 6, duplicate_email 3)
shipments:         182 read, 170 loaded, 12 rejected (missing_field 4, unknown_shipper 3, invalid_status 2, negative_amount 3)
                   8 shipping contacts cleared
```

Two more checks after seeding. The merged shipper `Ironweed Drivetrain` (`SHP-1011`) has **7** shipping contacts and **4** shipments, including `SCT-2222`, `SCT-2226`, and `LD-3169`, which the export filed under its duplicate `SHP-1063`. And `SCT-2197`, whose email is an uppercase copy of `SCT-2041`'s, is rejected.

> **Aside — Merge, reject, or repair.** Each rule above is a business decision, made here on Carrier Operations' behalf. Merging duplicates keeps the load history attached to both copies. Rejecting an orphan shipping contact loses a person, but inventing a shipper for them would be worse. Clearing a bad shipping contact keeps a real load on the board. Real migrations always produce a list like this, and the engineer who writes it down, and prints counts that prove it ran, is the one people trust. In `DESIGN.md`, name one rule you would push back on and say why.

> **Tip:** write the normalization as pure functions in their own module (`lib/normalize.js`) the first week, while the API still runs in memory. Your seed script imports the same module in Week 02 Friday. This is the move Week 01's `lib/normalize.js` and Week 02's Postgres store made: the rules stay put, only the storage changes.

---

## API Requirements (`api/`)

Use the Week 01–02 architecture: an app factory (`createApp`) that does not listen, a `server.js` that does, one router per resource, async store classes with the same method names in memory and in Postgres, zod schemas shared by `POST` and `PUT`, custom error classes, and one error-handling middleware. Configuration comes from `.env` through `node --env-file` (`PORT`, `DATABASE_URL`, `CORS_ORIGIN`); commit `.env.example`, never `.env`.

### Endpoints

| Method and path | Success | Notes |
|-----------------|---------|-------|
| `GET /health` | 200 | `{ "status": "ok" }` |
| `GET /shippers` | 200 | `?q=` (case-insensitive name contains), `?industry=`, `?type=`, `?limit=`, `?offset=` |
| `GET /shippers/:id` | 200 | |
| `GET /shippers/:id/shipping-contacts` | 200 | `{ count, items }` for one shipper |
| `GET /shippers/:id/shipments` | 200 | `{ count, items }` for one shipper |
| `POST /shippers` | 201 | `Location` header |
| `PUT /shippers/:id` | 200 | Full replace |
| `DELETE /shippers/:id` | 204 | **409** while the shipper has shipping contacts or shipments |
| `GET /shipping-contacts` | 200 | `?shipperId=`, `?q=` (first or last name contains), `?limit=`, `?offset=` |
| `GET /shipping-contacts/:id`, `POST /shipping-contacts`, `PUT /shipping-contacts/:id` | 200 / 201 / 200 | |
| `DELETE /shipping-contacts/:id` | 204 | Shipments that named this shipping contact keep loading, with `shippingContactId: null` |
| `GET /shipments` | 200 | `?status=`, `?shipperId=`, `?limit=`, `?offset=` |
| `GET /shipments/:id`, `POST /shipments`, `PUT /shipments/:id`, `DELETE /shipments/:id` | 200 / 201 / 200 / 204 | |
| `GET /reports/shipment-status` | 200 | See below |

**Pagination.** Paged lists return `{ count, total, limit, offset, items }`, as in Week 01. Default `limit` 20, maximum 200, minimum 1; `offset` ≥ 0; anything else is a 400. Sort by a stable order (name then id for shippers and shipping contacts, `deliveryDate` then id for shipments) so paging never repeats or skips a row.

**Status codes.** Use the Week 01 contract: 400 for any bad input (`{ "error": "validation_failed", "field": "...", "message": "..." }`), 404 for an unknown id, 409 when the request is well-formed but breaks a business rule or a uniqueness rule, 500 only for bugs. Specifically:

| Situation | Status | `field` |
|-----------|--------|---------|
| `shipperId` that does not exist on a shipping contact or shipment | 400 | `shipperId` |
| `shippingContactId` that does not exist, or works at another shipper | 400 | `shippingContactId` |
| Shipper name already taken (ignoring case) | 409 | |
| Shipping contact email already taken | 409 | |
| `Delivered` with `freightCharge` 0 | 409 | |
| Deleting a shipper that still has shipping contacts or shipments | 409 | |
| A query parameter repeated (`?status=a&status=b`) | 400 | the parameter |

### The shipment status report

`GET /reports/shipment-status` is computed in SQL with `GROUP BY`, not in JavaScript. It returns all six statuses in order, **including statuses with no shipments** (count 0, amount 0), plus open totals:

```json
{
  "statuses": [
    { "status": "Booked", "count": 33, "amount": 70400 },
    { "status": "Picked Up", "count": 19, "amount": 43675 },
    { "status": "In Transit", "count": 22, "amount": 54850 },
    { "status": "Out for Delivery", "count": 19, "amount": 42450 },
    { "status": "Delivered", "count": 40, "amount": 90375 },
    { "status": "Cancelled", "count": 37, "amount": 87500 }
  ],
  "open": { "count": 93, "amount": 211375 }
}
```

These are the numbers for a freshly seeded database. `count` and `amount` are JSON numbers, not strings. `amount` is the total `freightCharge` of the shipments in that status.

> **Aside — Why the report belongs in SQL.** You could fetch 170 rows and `reduce` them in JavaScript, and with 170 rows it would even be fast. But the database already has the rows, an index, and an engine built for set-based aggregation. Week 02 Thursday rebuilt the billing report as one query for the same reason. The hard part is the zero rows: `GROUP BY` only produces groups for values that exist. A small list of the six statuses, `LEFT JOIN`ed to shipments, is one way to solve it.

### Database

- Database `freight`, owned by the `mean` role from Week 02. Create it once with `psql -U postgres -c "CREATE DATABASE freight OWNER mean"`. `DATABASE_URL=postgres://mean:mean@localhost:5432/freight`.
- Schema changes live in numbered migration files run by your own runner (`npm run migrate`), as in Week 02 Friday: `001-...sql` for tables, keys, `CHECK`, `UNIQUE`, and foreign keys; `002-...sql` for indexes on every foreign-key column.
- New ids come from sequences, as Week 02 did with `TE-` ids. Start each sequence above the highest id in the export (shippers 1101, shipping contacts 2301, shipments 3201) so new rows never collide with imported ones.
- Every query is parameterized (`$1`, `$2`). No string-built SQL anywhere.
- Enforce every rule you can in the schema as well as in zod. The database is the last line of defense when someone bypasses the API.

> **Tip:** two constraints in this schema go beyond Week 02's examples. "Unique ignoring case" is a unique index on an expression: `CREATE UNIQUE INDEX shippers_name_lower_key ON shippers (lower(name));`. "Clear the shipping contact when the shipping contact is deleted" is a foreign-key action: `REFERENCES shipping_contacts (id) ON DELETE SET NULL`. "The shipping contact works at the same shipper" cannot be a simple `CHECK`, because it involves two tables, so the API enforces it.

---

## Front-End Requirements (`web/`)

An Angular 22 standalone application, built the Week 03 way: signals for component state, `inject()` for services, typed models in a `models.ts`, `HttpClient` services, typed reactive forms, the built-in control flow (`@if`, `@for`), Angular Material, and `environment.ts` holding `apiBaseUrl: 'http://localhost:3000'`.

### Pages

| Route | Page | Must do |
|-------|------|---------|
| `/` | Redirect | To `/dashboard` |
| `/dashboard` | Shipment dashboard (**lazy-loaded**) | One card per status with count and amount (`currency` pipe), open totals; each card links to the shipments list filtered by that status |
| `/shippers` | Shippers list | Material table with sort and paginator; name search; industry filter; row click opens the detail; "New shipper" button |
| `/shippers/new`, `/shippers/:id/edit` | Shipper form | Create and edit; native `<select>` for industry and type |
| `/shippers/:id` | Shipper detail | Shipper fields; **its shipping contacts** and **its shipments** in two tables; Edit, Delete, Add shipping contact, Add shipment |
| `/shippers/:id/shipping-contacts/new`, `/shipping-contacts/:id/edit` | Shipping contact form | Create (shipper pre-filled from the route) and edit |
| `/shipments` | Shipments list | Material table with sort and paginator; status filter that also reads `?status=` from the URL; shipper name links to the shipper |
| `/shipments/new`, `/shipments/:id/edit` | Shipment form | Shipper `<select>`; a shipping-contact `<select>` that **reloads with the chosen shipper's shipping contacts** whenever the shipper changes; native `<input type="date">` for the delivery date |
| `**` | Not found | |

### Behavior

- **Forms.** Client-side validators mirror the data dictionary (required, lengths, `freightCharge ≥ 0`, phone pattern). When the API answers 400 or 409, the message appears on the matching control (`setErrors`), not only in a banner. A form with unsaved changes asks before navigating away (`canDeactivate`).
- **Deletes.** Confirm in a `MatDialog`. A 409 (a shipper that still has shipping contacts) appears as a readable `MatSnackBar` message, not as a silent failure.
- **States.** Every list shows a loading state, an empty state ("No shipments Out for Delivery"), and an error state. Rendering never throws on a `null` phone, a `null` industry, or a missing shipping contact.
- **Interceptor.** One functional interceptor prefixes `apiBaseUrl` onto relative URLs and shows a snackbar when the API is unreachable (status 0) or answers 5xx.
- **Formatting.** Money with the `currency` pipe, dates with the `date` pipe.

> **Aside — The dependent dropdown.** The shipping-contact list depends on the shipper. Every time the shipper control changes, fetch that shipper's shipping contacts and drop any response still in flight for the previous shipper. Week 03 Wednesday taught the operator built for exactly this: `switchMap`. Also clear the selected shipping contact when the shipper changes, or you will submit a person from the wrong shipper and meet your own 400.

---

## Testing Requirements

- **API: checked by hand in Postman.** Against a freshly seeded database, send at least one request to every endpoint and one for every row of the status-code table above, and confirm the status code and body. Nothing from Postman is submitted; the instructor repeats a sample of these requests when grading.
- **Web: Jasmine specs** that pass with `npx ng test --watch=false --browsers=ChromeHeadless`: at least **8** `it` blocks across at least **3** spec files, covering all three styles from Week 03 Thursday:
  1. a pure function, tested as a function (for example, a helper that totals open statuses or picks a status's badge color);
  2. a component with `TestBed` (for example, the dashboard renders one card per status from a stubbed service);
  3. a service with `HttpTestingController` (for example, `list({ q: 'ironweed' })` sends `GET /shippers?q=ironweed`).
- Name every `it` as a full sentence. Edge cases first.

---

## Documentation Requirements

**`README.md`** at the repo root: what the system is, prerequisites with versions, and the exact steps from a clean clone to a running app: create the database, copy `.env.example` to `.env`, `npm install`, `npm run migrate`, `npm run seed`, start the API, start the web app. A reviewer follows it word for word on demo day.

**`DESIGN.md`** at the repo root:
1. An ASCII diagram of your tables, keys, and foreign keys.
2. Your endpoint table.
3. At least **six design decisions**, each stated in one sentence with a one-sentence justification. Choose from these or add your own:
   - Where each business rule is enforced (zod, SQL, or both), and why.
   - `ON DELETE SET NULL` versus blocking the delete of a shipping contact who is named on a shipment.
   - What happens to a shipping contact's shipments when the person moves to another shipper (`PUT` with a new `shipperId`).
   - Filtering in SQL versus in JavaScript, for one specific endpoint.
   - Client-side versus server-side sorting and paging in the Material tables.
   - Signal versus observable for one specific piece of state in the Angular app.
   - One import rule you would push back on with Carrier Operations.

---

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `freightCharge` comes back as `"3500.00"` and the dashboard total reads `070400.00…` | `pg` returns `numeric` as a string. Convert in your row mapper with `Number(...)`, as Week 02 Friday did for hours. |
| A delivery date comes back one day earlier than you stored | The `DATE` time-zone trap. Register the `DATE` type parser that returns the raw string, as in Week 02 Friday. |
| `?industry=Food & Beverage` comes back empty, or with a 400, instead of the `Food & Beverage` rows | The `&` ended the query string's value early, so the server received `industry=Food ` and a stray parameter. Never build a query string by concatenation: pass the filters as `this.http.get(url, { params: { industry: value } })`, and Angular encodes `&` as `%26` for you. In Postman, type the value as `Food %26 Beverage`. |
| `total` or `count` is a string | `count(*)` is `bigint`. Cast in SQL: `count(*)::int`. |
| Seed fails with `23503` on shipping contacts | Insert shippers before shipping contacts, and shipping contacts before shipments, and merge duplicate shipper ids *before* checking that the shipper exists. |
| Seed reports 12 shipping contacts cleared instead of 8 | You compared the shipping contact's shipper with the shipment's shipper *before* replacing the shipment's merged shipper id. Replace first, then compare. |
| `duplicate key value violates unique constraint "shippers_name_lower_key"` reaches the client as 500 | Map Postgres error code `23505` to a 409 in your error handler, alongside the `23503` mapping from Week 02. |
| New shipper ids skip a number (`SHP-1102` after a failed insert) | Normal. Sequences are not rolled back with a failed transaction. Ids are identifiers, not counters. |
| Browser console: `blocked by CORS policy` | `CORS_ORIGIN=http://localhost:4200` in the API's `.env`, and the middleware answers `OPTIONS` with 204. Postman works either way, because only browsers enforce CORS. |
| `?status=Booked&status=Delivered` returns 500 | Express 5 parses a repeated key into an array. Reject anything that is not a single string with a 400. |
| The shipping-contact dropdown shows the previous shipper's people | Use `switchMap` on the shipper control's `valueChanges`, and reset the shipping-contact control. |
| Material table does not sort or page | Assign `dataSource.sort` and `dataSource.paginator` in `ngAfterViewInit`, from `viewChild.required(MatSort)` and `viewChild.required(MatPaginator)`, as in Week 03 Friday. In the constructor the template does not exist yet. |
| `npm install` after `ng new` fails with `ERESOLVE` | Pin the Angular packages right after `ng new --skip-install`, before the first plain `npm install`, exactly in the order shown under Prerequisites. |
| A `POST /shippers` that returned 201 earlier now returns 409 | You sent the same shipper name twice, and names are unique ignoring case. Change the name, or run `npm run seed` to start from clean data. |

---

## Stretch Goals

None of these is required to pass. Each is genuinely hard, and a finished one counts in your favor at grading.

1. **Shipment updates.** Import `shipment-updates.json`. Reject an update whose shipping contact was not kept (`unknown_shipping_contact`), clear a `shipmentId` that was not kept, match `type` (`Call`, `Email`, `Check Call`) ignoring case, and accept `occurredAt` as an ISO timestamp or as `YYYY-MM-DD HH:mm` in UTC. Expect 420 read, 394 loaded, 26 rejected, 10 shipment links cleared. Then add `/shipping-contacts/:id/shipment-updates` and `POST /shipment-updates`, and build a shipping contact detail page with a timeline.
2. **Kanban load board.** Shipments as cards in status columns, moved with buttons or drag-and-drop, with an optimistic update that rolls back when the API refuses (a `Delivered` shipment with freight charge 0).
3. **Optimistic concurrency.** `PUT` requires the `updatedAt` the client last saw. If the row changed since, answer 409 and show "Someone else edited this shipper" in the form.
4. **API specs with Jasmine and supertest.** Call `createApp` with an in-memory store and cover the status-code table.
5. **Server-side paging and sorting** for shipments, driven by the Material paginator and sort events.
6. **Run it in containers.** After Week 04 Tuesday, a `compose.yaml` that starts Postgres, runs migrations and the seed, and serves the API and the built Angular app behind nginx.

---

## What to Turn In

- **Deliverables:**
  1. The `freight-project` GitHub repository, with `api/`, `web/`, `README.md`, and `DESIGN.md`.
  2. A 3–5 minute live demo on Week 04 Friday afternoon, from a freshly seeded database: run the seed and show its summary, walk the UI from the status dashboard to a record and its parent, create a record with the dependent person dropdown, and show `ng test` passing. Expect one question about your `DESIGN.md`.
- **Submission:** add your instructor as a collaborator on the private repository and submit its URL. The commit at the code-freeze time your instructor announces is the one graded.
- **Done when:**
  - [ ] Following `README.md` from a clean clone produces a running API and web app.
  - [ ] `npm run seed` prints the expected counts.
  - [ ] `GET /reports/shipment-status` matches the numbers above on a fresh seed.
  - [ ] `npx ng test --watch=false --browsers=ChromeHeadless` passes with at least 8 specs.
  - [ ] Every page in the Pages table works, including delete with a 409, a server error shown on a form field, and the dependent shipping-contact dropdown.
  - [ ] `DESIGN.md` states at least six decisions with justifications.

---

## Quick Command Reference

| Command (directory) | What it does |
|---------------------|--------------|
| `npm run dev` (`api/`) | Start the API with `--watch` and `--env-file=.env` |
| `npm run migrate` (`api/`) | Apply pending migrations |
| `npm run seed` (`api/`) | Reload the export into a clean database |
| `psql -U mean -d freight` | Open a SQL prompt on the project database |
| `npx ng serve` (`web/`) | Serve the Angular app on `http://localhost:4200` |
| `npx ng test --watch=false --browsers=ChromeHeadless` (`web/`) | Run the Jasmine specs once in headless Chrome |
| `npx ng build` (`web/`) | Production build; catches template type errors `serve` may let slide |

---

## Troubleshooting

- **The API starts, then exits with `ECONNREFUSED 127.0.0.1:5432`.** Postgres is not running, or `DATABASE_URL` points at the wrong port. Start the Postgres service, and check `.env`.
- **`password authentication failed for user "mean"`.** The role exists with a different password, or not at all. Recreate it as the Week 02 Thursday lecture did, then `CREATE DATABASE freight OWNER mean`.
- **`relation "shippers" does not exist`.** You seeded before migrating, or migrated a different database. Run `npm run migrate`, then `npm run seed`.
- **The Angular app shows the error snackbar on every page.** The API is not running on the port in `environment.ts`, or CORS is refusing the request. Open the browser's Network tab: a request with status 0 and a CORS message in the Console means CORS; `ERR_CONNECTION_REFUSED` means the API is down.
- **Stuck for more than 30 minutes on one thing.** Write down what you expected, what happened, and what you tried, then ask. That habit is part of the job, not a failure.

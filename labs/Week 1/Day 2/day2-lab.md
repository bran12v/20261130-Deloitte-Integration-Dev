# Day 02 Lab — Purchase-Order Pipeline, Incident Triage, and a Billing Script to Debug

## Objective

This morning's examples used short sample inputs. This afternoon the same tools meet real data files with real mess in them. Exercise 1 is the morning's line-item example at scale: 80 purchase orders checked, totaled, counted, and filtered with small arrow functions, `filter`, `map`, `forEach`, and chaining. Exercise 2 moves to IT operations: 120 incidents whose severity is spelled twelve ways, cleaned with spread so the source records never change, filtered with the curried `filterBy`, and turned into a triage queue numbered by a closure. Exercise 3 is a teammate's billing script with four bugs, each one a mistake this morning's tools make easy. Each exercise starts from an empty file and stands on its own. Plan on about 1.5 to 2 hours.

## Prerequisites

- Node 26 (`node -v` prints `v26.x`; Node 24.15+ also works). No npm packages and no `package.json` today.
- From Monday: `const`/`let`, template literals, objects and bracket access (`record[field]`), `for...of`, the ternary, `??`, `padStart`/`padEnd`/`toFixed`.
- From this morning: arrow functions and callbacks, passing a function vs calling it, `forEach`/`map`/`filter` and chaining, closures (`makeIdGenerator`), currying (`withTax`, `filterBy`), destructuring, spread, and rest.

> **Where to do this lab.** Work in a new, empty folder named `day-02-lab`. If you keep your course work in a Git repository, put the folder there; if not, anywhere works. This lab stands on its own: it needs no earlier lab, no code you typed this morning, and no other repository.

**Setup (5 minutes).** Your instructor shares two data files, `purchase-orders.json` and `incidents.json`. In a terminal, create the lab folder and a `data/` folder inside it, then save both files into `data/`:

```bash
mkdir day-02-lab
cd day-02-lab
mkdir data
```

Check that the files landed in the right place. Your folder should look like this before you write any code:

```
day-02-lab/
└── data/
    ├── incidents.json
    └── purchase-orders.json
```

> **Warning:** Some browsers rename a second download of the same file to `purchase-orders (1).json`, and some save JSON as `.txt`. The names must match exactly, or the loading line fails with `ENOENT`.

Exercises 1 and 2 read their data with the same two lines at the top of the file. Type them as given:

```js
// Read a JSON file as text, then turn the text into arrays and objects.
const fs = process.getBuiltinModule('node:fs');
const purchaseOrders = JSON.parse(fs.readFileSync('data/purchase-orders.json', 'utf8'));
```

> **Aside — the two loading lines.** You have not been taught these yet, so here is what they do. `process.getBuiltinModule('node:fs')` hands you Node's file-system library, and `readFileSync(path, 'utf8')` reads the whole file into one string. `JSON.parse` turns that text into the same kind of array of objects as this morning's `lineItems`, only with 80 entries instead of 6. The path is relative to the folder you run `node` from, which is why you run from `day-02-lab/`. Wednesday replaces both lines with an `import` and an asynchronous read.

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `Error: ENOENT: no such file or directory, open 'data/purchase-orders.json'` | The file is not in `day-02-lab/data/`, is named differently (`purchase-orders (1).json`, `.txt`), or you ran `node` from a different folder. `cd` into `day-02-lab/` and run from there. |
| `SyntaxError: Unexpected token ':'` pointing at an arrow function | The arrow returns an object literal without parentheses. Write `=> ({ ... })`. |
| `map` returns an array full of `undefined`, or `filter` returns `[]` | The arrow has a `{ }` block body and no `return`. Add `return`, or remove the braces. |
| `TypeError: Cannot read properties of undefined` inside a callback | You called the function (`forEach(printLine())`) instead of passing it (`forEach(printLine)`). |
| `filter` keeps everything or nothing | You passed a half-applied curried function. `filterBy('team')` still needs its value: `filterBy('team')('Commerce')`. |
| A count prints as `NaN` | `counts[key] + 1` on a key that is not there yet is `undefined + 1`. Start it at zero: `(counts[key] ?? 0) + 1`. |
| A total prints like `1838.2499999999998` | That is normal floating-point arithmetic. Print it with `toFixed(2)`. |

---

## Exercise 1: Purchase-Order Pipeline

**Goal:** Check, total, count, and filter 80 purchase orders with small arrow functions and chained array methods, without changing the source data.

**Estimated time:** 35 minutes.

Each order has `lineItems`, an array shaped exactly like this morning's example: `{ sku, description, quantity, unitPrice }`. Some lines are bad: a quantity stored as the string `"5"`, a missing `unitPrice`, a negative quantity. Statuses and currencies are spelled inconsistently.

1. Create `po-pipeline.js`, add the two loading lines, and print how many orders loaded. Run `node po-pipeline.js` and confirm `Loaded 80 purchase orders`.
2. Write two arrow functions:
   - `isValidLine(line)` returns `true` only when `quantity` is a number greater than 0 and `unitPrice` is a number of 0 or more. Use `typeof`; do not convert.
   - `lineTotal(line)` returns `quantity * unitPrice` for a valid line and `0` otherwise. A ternary fits.
3. Write `orderTotal(po)`: start a `let total = 0`, loop over `po.lineItems ?? []` with `for...of`, and add each `lineTotal`.
4. Print the totals of `PO-70001`, `PO-70012`, and `PO-70049`. To find one order, `filter` by id; the result is an array with one element, so take it with array destructuring: `const [po] = purchaseOrders.filter(...)`.
5. List the orders that have at least one invalid line: `filter` the orders, and inside, `filter` each order's lines for `!isValidLine(line)` and check the `length`. Print the count and the ids (`map` to ids, then `join(', ')`).
6. Count orders by status in an object used as a dictionary: `const statusCounts = {}`, then for each order add one to `statusCounts[status]`. Trim and lowercase the status first, because it arrives as `approved`, `Approved`, `SUBMITTED`, and so on.
7. Find the large USD orders in one chain: `filter` to USD (currencies arrive as `USD`, `usd`, and `" USD"`, plus one `EUR`), `map` each order to `{ id, vendor, total }`, then `filter` to totals over 150,000. Print the count, then `forEach` one aligned line per order with `padEnd`, `padStart`, and `toFixed(2)`. Destructure in the callback's parameter: `({ id, vendor, total }) => ...`.
8. Last line: print `PO-70012`'s first line-item quantity from `purchaseOrders`, to prove the source still holds the string `"5"`.

> **Aside — `?? []` before a loop.** `po.lineItems ?? []` reads as "the line items, or an empty array if there are none". An order whose `lineItems` key is missing would otherwise crash `for...of` with `po.lineItems is not iterable`. Every order in this file has the key, but the next export may not, and the guard costs nothing. With `total` starting at `0`, an order with no lines totals `0` instead of crashing.

> **Aside — `filter` never changes the original.** `filter` and `map` build new arrays and leave `purchaseOrders` exactly as it was, which is why step 8 can still see the string `"5"`. That is the same property that let this morning's `backorderedItems` and `lineItemTotals` sit beside `lineItems` without disturbing it. A function that only reads its input and returns a new value is easy to test and safe to reuse.

**Checkpoint.** Your wording can differ; the numbers must match.

```
Loaded 80 purchase orders
PO-70001 total: 2780.00
PO-70012 total: 16569.00
PO-70049 total: 0.00
Orders with at least one invalid line: 3 (PO-70012, PO-70038, PO-70074)
By status: { draft: 13, approved: 24, submitted: 23, received: 12, rejected: 8 }
USD orders over 150,000: 7
  PO-70015  Greenfield Catering        199000.00
  PO-70020  Brightline Lab Equipment   162816.50
  PO-70033  Keystone Hardware          188788.50
  PO-70035  Redwood Imports            199252.00
  PO-70037  Greenfield Catering        157708.00
  PO-70040  Brightline Lab Equipment   178165.00
  PO-70051  Ironbridge Industrial      160797.00
Source unchanged: PO-70012 first quantity is still "5"
```

If you decide to convert the string quantity instead of rejecting it (see What to Turn In), `PO-70012` totals `17264.00` and drops out of the invalid-line list (2 orders).

**Explanation.** Each small function decides one thing (`isValidLine`, `lineTotal`, `orderTotal`), and the chain in step 7 reads top to bottom as the question being asked: USD orders, summarized, over a threshold. The status count gives an honest answer only after normalizing; without `trim().toLowerCase()` you would see `approved` and `Approved` as two statuses.

---

## Exercise 2: Incident Triage (IT Operations)

**Goal:** Clean 120 incidents without changing them, count them with the curried `filterBy`, and build a numbered triage queue of unresolved P1s.

**Estimated time:** 35 minutes.

Each record in `data/incidents.json` looks like this:

```json
{ "id": "INC-30002", "team": "Commerce", "severity": "P3", "status": "resolved",
  "openedAt": "2026-08-03T03:01:13.167Z", "resolvedAt": "2026-08-06T10:31:49.167Z", "...": "..." }
```

1. Create `incident-triage.js` with the two loading lines, reading `data/incidents.json` into `incidents`. Print the count (120). Then print `incidents.map((i) => i.severity)` to see the mess: `'P3 '`, `'P-2'`, `'Sev 3'`, `'sev1'`, `'critical'`, and more.
2. Write `normalizeSeverity(raw)` returning `'P1'` to `'P4'`, or `null` for anything unrecognized. Compact the value first (`trim()`, `toLowerCase()`, then `replaceAll(' ', '')` and `replaceAll('-', '')`, so `'Sev 3'` becomes `'sev3'`), then look the compact value up in an object used as a dictionary, such as `{ p1: 'P1', sev1: 'P1', ... }`. Decide where `critical` belongs.
3. Write `normalizeStatus(raw)`: trim, lowercase, and replace spaces with `-`, so `'In Progress'` becomes `in-progress` and `'CLOSED'` becomes `closed`.
4. Write `normalizeIncident(raw)` returning a **new** object: spread `raw`, then override `severity`, `status`, and `team` (one record has `team: null`; use `??` to make it `'unassigned'`). Build `normalized` with `incidents.map(normalizeIncident)`.
5. Type this morning's `filterBy`: `const filterBy = (field) => (value) => (record) => record[field] === value;`
6. Print the count of each severity, `P1` to `P4`, with a `for...of` over `['P1', 'P2', 'P3', 'P4']` and one `filterBy('severity')(severity)` per pass. Then build `isOpen` and `isInProgress` with `filterBy` and print how many of each.
7. Type this morning's `makeIdGenerator(prefix)` and create `const nextTriageId = makeIdGenerator('TRI');`.
8. Build the triage queue in one chain: `filter` to P1, `filter` to open or in progress, then `map` each incident to `{ triageId: nextTriageId(), id, team, status }`, destructuring `id`, `team`, and `status` in the callback's parameter. Print the queue size and one line per entry with `forEach`.
9. Last line: find `INC-30032` in `incidents` (not `normalized`) and print its severity, to prove the source still holds `"P3 "` with its trailing space.

> **Aside — a dictionary beats a chain of `if`s.** Twelve spellings as `if`/`else if` branches, or as `switch` cases, is twelve places to make a typo. A lookup object puts every spelling in one table that reads like documentation, and a new spelling next quarter is one new line. `SEVERITY_BY_SPELLING[compact] ?? null` also gives you the "unrecognized" case for free: a missing key reads as `undefined`, and `??` turns it into `null`.

> **Aside — two closures, two jobs.** `filterBy('severity')('P1')` returns a function that remembers `field` and `value`, so `filter` gets exactly the one-argument predicate it wants. `makeIdGenerator('TRI')` returns a function that remembers `prefix` and a private `next` counter, so each call hands out the next id and nothing else in the file can reset it. Same mechanism, different use: one remembers settings, the other remembers state. Java developers know the first shape as a method that returns a `Predicate<Incident>`.

**Checkpoint.**

```
Loaded 120 incidents
P1: 10
P2: 21
P3: 49
P4: 40
Open: 15, in progress: 12
Triage queue: 4 unresolved P1 incidents
  TRI-0001  INC-30017  Platform  open
  TRI-0002  INC-30048  Platform  open
  TRI-0003  INC-30078  Platform  open
  TRI-0004  INC-30111  Commerce  in-progress
Source unchanged: INC-30032 severity is still "P3 "
```

If the severity counts do not add up to 120, a spelling is falling through to `null`. Print every raw severity whose normalized value is `null` to find it.

**Explanation.** The shape matches Exercise 1: normalize at the edge, then filter the clean copies. `normalizeIncident` uses spread, so the raw records stay untouched, and the triage queue's numbering comes from a closure that no other code can disturb. An on-call lead reading this output knows that Platform has three P1s nobody has started on.

---

## Exercise 3: Debug a Billing Script

**Goal:** Find and fix four bugs in a teammate's weekly billing script, using the error messages and the expected output.

**Estimated time:** 20 minutes.

A teammate wrote this script to bill one consultant's week. It has four bugs. Each fix is one line or less.

1. Create `timesheet-billing.js` and type in the code below exactly as shown, bugs included:

   ```js
   // One consultant's week, as the timesheet system exports it.
   const week = [
     { date: '2026-11-30', engagementId: 'ENG-2207', hours: 8 },
     { date: '2026-12-01', engagementId: 'ENG-2207', hours: 9.5 },
     { date: '2026-12-02', engagementId: 'ENG-2214', hours: 8 },
     { date: '2026-12-03', engagementId: 'ENG-2207', hours: 10 },
     { date: '2026-12-04', engagementId: 'ENG-2214', hours: 7.5 },
     { date: '2026-12-05', engagementId: 'ENG-2207', hours: 4 },
   ];

   // Bill rates in USD per hour, by engagement.
   const rates = { 'ENG-2207': 175, 'ENG-2214': 160 };

   const withTax = (rate) => (amount) => Math.round(amount * (1 + rate) * 100) / 100;

   const toBillLine = (entry) => {
     date: entry.date,
     engagementId: entry.engagementId,
     amount: entry.hours * rates[entry.engagementId],
   };

   const printLine = (line) => {
     console.log(`${line.date}  ${line.engagementId}  ${line.amount.toFixed(2).padStart(8)}`);
   };

   const billLines = week.map(toBillLine);
   billLines.forEach(printLine());

   let subtotal = 0;
   for (const line of billLines) {
     subtotal += line.amount;
   }
   console.log(`Subtotal: ${subtotal.toFixed(2)}`);

   const eng2207Lines = billLines.filter((line) => {
     line.engagementId === 'ENG-2207';
   });
   console.log(`ENG-2207 lines: ${eng2207Lines.length}`);

   console.log(`Total with Texas tax: ${withTax(0.0825, subtotal)}`);
   ```

2. Run `node timesheet-billing.js`. Fix the error, run again, and repeat. Two bugs crash the script; the other two run without an error and print a wrong value, so compare every line against the checkpoint below.
3. For each bug, write in `NOTES.md` the symptom you saw (the error message or the wrong line) and a one-sentence cause.

> **Aside — how to read a stack trace.** Node prints the file and line number first, then the source line with a caret `^` under the problem, then the error message. Below that, the `at` lines read from "where it broke" to "who called it". Lines that mention `node:internal` are Node itself; skip them and find the first `at` line that names your file. A `SyntaxError` is different: it stops the file before anything runs, so nothing prints at all except the error.

**Checkpoint** (after all four fixes):

```
2026-11-30  ENG-2207   1400.00
2026-12-01  ENG-2207   1662.50
2026-12-02  ENG-2214   1280.00
2026-12-03  ENG-2207   1750.00
2026-12-04  ENG-2214   1200.00
2026-12-05  ENG-2207    700.00
Subtotal: 7992.50
ENG-2207 lines: 4
Total with Texas tax: 8651.88
```

**Explanation.** Every bug here is a mistake about functions as values. Braces after `=>` mean a block, not an object, unless you wrap them in parentheses. A block body returns nothing unless it says `return`. A function name with `()` runs the function now, and a curried function takes its arguments one call at a time. The silent bugs are the dangerous ones: the script printed an invoice with no error, and only checking the numbers caught it.

---

## What to Turn In

**Deliverables:**

1. Your `day-02-lab/` folder, containing `po-pipeline.js`, `incident-triage.js`, `timesheet-billing.js` (fixed), and `NOTES.md`. Leave out the `data/` folder; your instructor already has it.
2. `NOTES.md` in the same folder with:
   - The output of all three scripts, pasted in fenced code blocks.
   - **Line rules:** whether Exercise 1 rejected `PO-70012`'s string quantity `"5"` or converted it, and one sentence of justification.
   - **Severity mapping:** where `critical` maps and why, and what your code does with a spelling it has never seen.
   - **Debugging:** the symptom and one-sentence cause of each of the four bugs in Exercise 3.

**Submission:** however your instructor directs. If you keep your course work in a GitHub repository, commit and push the folder and submit the link to it; otherwise zip the folder and submit the zip.

**Done when:**

- [ ] `node po-pipeline.js` prints the Exercise 1 checkpoint numbers and ends with the source quantity still `"5"`.
- [ ] `node incident-triage.js` prints severity counts P1 10, P2 21, P3 49, P4 40 and the four-entry triage queue, and ends with the source severity still `"P3 "`.
- [ ] Every severity and status filter uses `filterBy`, and the triage ids come from `makeIdGenerator`.
- [ ] No source record is changed: normalizers return new objects with spread.
- [ ] `node timesheet-billing.js` prints the Exercise 3 checkpoint exactly.
- [ ] `NOTES.md` answers every question above.

---

## Stretch Goals

1. **Mean time to resolve, with data-quality checks.** Extend Exercise 2. Write `hoursBetween(startIso, endIso)` using `Date.parse` (it returns milliseconds since 1970, or `NaN` for text that is not a date; divide a difference by `1000 * 60 * 60` for hours), and `findDataIssues(incident)` returning an array of problems: `resolvedAt` earlier than `openedAt`; status `resolved` or `closed` with no `resolvedAt`; status `open` or `in-progress` with a `resolvedAt`; team `unassigned`. Then print the average resolution time per team from the **unflagged** incidents whose status is `resolved` or `closed`. Expected: 5 flagged incidents (`INC-30012`, `INC-30027`, `INC-30041`, `INC-30053`, `INC-30089`), 90 incidents in the averages, Digital highest at `95.7 h` and Payments lowest at `44.9 h`.
2. **A configurable billing pipeline.** Extend Exercise 3. Write `pipe(...steps)`, which uses rest parameters to collect any number of functions and returns one function that passes a value through each step in order (a `for...of` over `steps`). Write `applyDiscount(rate)` and `addFee(amount)` as curried functions and `roundToCents` as a plain one. Show that `pipe(withTax(0.0825), applyDiscount(0.05), roundToCents)(subtotal)` and the same pipe with tax and discount swapped both give `8219.29`, then add `addFee(250)` for a travel fee: first in the pipe it gives `8476.38`, last it gives `8469.29`. Explain in `NOTES.md` why swapping two percentage steps changed nothing, why moving the fee did, and where a taxable fee belongs.

---

## Quick Command Reference

| Command | Description |
|---------|-------------|
| `node po-pipeline.js` | Run Exercise 1 |
| `node incident-triage.js` | Run Exercise 2 |
| `node timesheet-billing.js` | Run Exercise 3 |
| `node` | Open the REPL to test one expression, such as `[1, 2, 3].map((n) => { n * 2 })` |
| `node -v` | Confirm Node 26 (or 24.15+) |
| `cd day-02-lab` | Move into the lab folder; run every `node` command from here |

---

## Troubleshooting Tips

- **Status counts have extra keys like `Approved` or `In Progress`.** You counted the raw value. Normalize before using a value as a dictionary key.
- **77 or 78 USD orders reach the large-order filter instead of 79.** Some currencies have spaces or lowercase. Trim and uppercase before comparing to `'USD'`.
- **The source data changed.** Somewhere you assigned to a property of a raw record (`raw.status = ...`). Build a new object with spread instead.
- **`console.log` prints `(amount) => ...` or `[Function: ...]` instead of a value.** You printed a function without calling it, or a curried function is still waiting for its next argument.
- **Every triage id is `TRI-0001`.** You called `makeIdGenerator('TRI')` inside the `map` callback, which starts a new counter for each incident. Create the generator once, before the chain, and call `nextTriageId()` inside it.
- **Triage ids start above `TRI-0001`.** `nextTriageId()` ran somewhere else first, such as in a test `console.log`. Each call uses up an id.

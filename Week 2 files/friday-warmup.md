# Friday Warm-up — First SQL in a Practice Database

## Objective

Today's lecture moves the timesheet API onto a Postgres database. This hour is a first look at everything the lecture then teaches properly. You confirm that Postgres, your API, and your portal all run. You load a small procurement database and learn to read it with SQL, one part of a statement at a time, writing a query of your own after each. Then you learn the rules a table can carry, add and remove a row, and watch the database refuse rows that break those rules. Every piece of SQL is explained here before you use it. Nothing needs to be perfect: the aim is that `SELECT`, `WHERE`, and "constraint" are familiar words when the lecture reaches them.

## Prerequisites

- Thursday's `timesheet-service` and `timesheet-portal`.
- PostgreSQL 18, installed from the Week 02 setup handout, and the `postgres` password you chose during the install.
- Node.js 24.15+ or 26.x.
- Three files that came with this handout: `schema.sql`, `seed-procurement.sql`, and `procurement-bad-rows.sql`.
- From earlier lectures: `filter`, `map`, `sort`, and `slice` on arrays (Week 01 Tuesday). No SQL is assumed.

> **Where to do this lab.** Exercise 1 only checks that things run, and changes nothing. Exercises 2 and 3 work in a new folder that you make for this warm-up, and in a practice database named `warmup` that nothing else uses.

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `psql : The term 'psql' is not recognized` (Windows) | Postgres is not on your PATH. Add `C:\Program Files\PostgreSQL\18\bin` to the **Path** environment variable, close every terminal (VS Code's too), and open a new one. |
| `localhost:5432 - no response` | The server is not running. Windows: start `postgresql-x64-18` in the Services app. macOS: `brew services start postgresql@18`. Linux: `sudo systemctl start postgresql`. |
| `password authentication failed for user "postgres"` | It is the password you chose during the install. If it is lost, tell the instructor now, before the lecture starts. |
| `schema.sql: No such file or directory` | psql looks for files in the folder it was started from. Type `\q`, change to the folder that holds the three files, and start psql again. |
| The prompt reads `warmup-#` and nothing happens | The statement has no semicolon yet, so psql is waiting for more. Type `;` and press Enter. |
| The prompt reads `warmup'#` | A single quote was opened and never closed. Type `';` and press Enter, then retype the statement. |
| `ERROR:  column "approved" does not exist` | You wrote `"approved"`. In SQL, text goes in single quotes: `'approved'`. Double quotes mean a column name. |
| `ERROR:  operator does not exist: text === unknown` | SQL compares with one `=`, not `===`. |
| `ERROR:  relation "purchase_orders" does not exist` | You are connected to the wrong database (the prompt says `postgres=#`). Type `\c warmup`. |
| `ERROR:  database "warmup" already exists` | It is left from an earlier attempt. Carry on with `\c warmup`; the schema file drops and rebuilds its tables. |
| Output stops at `-- More --` | psql is paging long output. Press Space for the next page, or `q` to leave it. |
| `Error: listen EADDRINUSE: address already in use :::3001` | The API is already running in another terminal. Use that one. |
| `Error: listen EADDRINUSE: address already in use :::3000` when the API starts | The API did not find `PORT=3001`, so it fell back to 3000, which the portal is using. Check that `.env` in `timesheet-service/` has `PORT=3001`, and start the API with `npm run dev`. |
| The dashboard loads but shows no numbers | The API is not running, or `CORS_ORIGIN` in its `.env` is not `http://localhost:3000`. |

---

## Exercise 1: Check That Today Will Work

**Goal:** Confirm that Postgres answers, and that your API and your portal are running.

**Estimated time:** 8 minutes.

1. Open a terminal and run these three commands. The third asks for the `postgres` password; nothing appears while you type it. (macOS does not ask. Linux: add `-h localhost` to the third command.)

   ```bash
   psql --version
   pg_isready -h localhost
   psql -U postgres -c "select version()"
   ```

   You should see version `18` twice and `accepting connections` once:

   ```
   psql (PostgreSQL) 18.3
   localhost:5432 - accepting connections
                                    version
   -------------------------------------------------------------------------
    PostgreSQL 18.3 on x86_64-windows, compiled by msvc-19.44.35225, 64-bit
   (1 row)
   ```

   If any of the three fails, use the Common Gotchas table, and tell the instructor if it still fails. The lecture needs this working about half an hour in.

2. Start both servers, each in its own terminal: `npm run dev` in `timesheet-service/`, and `npx http-server@14.1.1 -p 3000 -c-1` in `timesheet-portal/`. The API listens on port 3001 and the portal is served on port 3000. Leave both running; the lecture uses them.

3. Open `http://localhost:3000/`. The dashboard shows `29`, `1,508`, and `$252,980.00` in its three cards. The page gets those numbers from the API, so this one page tells you both servers are up.

> **Aside — Postgres is two programs.** The three commands in step 1 fail for three different reasons, because they test three different things. `psql --version` only proves that the client program, `psql`, is installed and on your PATH. `pg_isready` proves that a server program is running and listening on port 5432. The third proves you can log in to that server. A database is a server like your Express API: it runs on its own, listens on a port, and answers clients. `psql` is one client. Later today your API becomes another.

**Checkpoint:** the three commands print version 18 and `accepting connections`, and the dashboard shows its three numbers.

**Why it works:** you now have two pairs of client and server running. The browser page is a client of your API on port 3001, and `psql` is a client of Postgres on port 5432. Today's lecture joins them: the API keeps serving the page, and becomes a client of the database.

---

## Exercise 2: Load a Practice Database and Learn to Query It

**Goal:** Load three tables of procurement data, learn the parts of a `SELECT` statement one at a time, and write a query of your own with each.

**Estimated time:** 28 minutes.

A relational database keeps data in **tables**. A table has **columns**, each with a name and a type, and **rows**, one per record. It is close to something you already use: an array of objects in which every object has exactly the same fields. A row is one object, and a column is one field.

**SQL** (Structured Query Language) is the language for asking a database for rows, and for adding, changing, and removing them. One request is a **statement**, and a statement ends with a semicolon.

The data here belongs to a purchasing department: 10 vendors, 80 purchase orders, and 182 line items (the things each order buys). It is not the timesheet data; the lecture builds that database with you.

1. Make a new folder for this warm-up, and copy `schema.sql`, `seed-procurement.sql`, and `procurement-bad-rows.sql` into it, with your file explorer or with `cp`.

2. Open a terminal **in that folder** and start psql as the superuser. Type the `postgres` password when asked.

   ```bash
   psql -U postgres
   ```

   The prompt becomes `postgres=#`. (macOS with Homebrew: `psql -d postgres`. Linux: `psql -U postgres -h localhost`. On Windows, a warning about the console code page is harmless.)

3. **Create a database and load it.** Type these four lines, pressing Enter after each.

   ```sql
   CREATE DATABASE warmup;
   \c warmup
   \i schema.sql
   \i seed-procurement.sql
   ```

   - `CREATE DATABASE warmup;` is SQL. It makes a new, empty database on the server. One server holds many databases, each with its own tables.
   - The other three lines start with a backslash. They are commands for psql itself, not SQL, and they take no semicolon.
   - `\c warmup` connects your session to the new database. The prompt changes to `warmup=#`: it always names the database you are in.
   - `\i schema.sql` runs the SQL in a file. That file holds three `CREATE TABLE` statements, which define the tables: their columns, types, and rules. They hold no rows yet.
   - `\i seed-procurement.sql` runs a file of `INSERT` statements, which add the rows.

   Each line of output is the database's answer to one statement. The `NOTICE` lines are normal on a first run. In `INSERT 0 10`, the last number is how many rows were added. If any line says `ERROR`, stop and check the Common Gotchas table.

   ```
   CREATE DATABASE
   You are now connected to database "warmup" as user "postgres".
   psql:schema.sql:8: NOTICE:  table "line_items" does not exist, skipping
   DROP TABLE
   psql:schema.sql:9: NOTICE:  table "purchase_orders" does not exist, skipping
   DROP TABLE
   psql:schema.sql:10: NOTICE:  table "vendors" does not exist, skipping
   DROP TABLE
   CREATE TABLE
   CREATE TABLE
   CREATE TABLE
   BEGIN
   INSERT 0 10
   INSERT 0 80
   INSERT 0 182
   COMMIT
   ```

4. **Look at what you loaded.** `\dt` lists the tables, and `\d` followed by a table's name describes one.

   ```sql
   \dt
   \d purchase_orders
   ```

   `\dt` lists `line_items`, `purchase_orders`, and `vendors`. The description starts with the table's columns:

   ```
       Column    |           Type           | Collation | Nullable |    Default    
   --------------+--------------------------+-----------+----------+---------------
    id           | text                     |           | not null | 
    vendor_id    | integer                  |           | not null | 
    department   | text                     |           | not null | 
    requested_by | text                     |           | not null | 
    status       | text                     |           | not null | 'draft'::text
    currency     | character(3)             |           | not null | 'USD'::bpchar
    created_at   | timestamp with time zone |           | not null | now()
    needed_by    | date                     |           | not null | 
   ```

   - **Column** is the name you use in a query.
   - **Type** is what the column can hold. `text` is a string of any length, and `character(3)` is exactly three characters. `integer` is a whole number. `date` is a calendar day such as `2026-09-01`, and `timestamp with time zone` is an exact moment, date and time together. The `line_items` table also has `numeric(10,2)`, an exact decimal number with two digits after the point, which is the type for money.
   - **Nullable** `not null` means every row must have a value in that column.
   - **Default** is the value the database fills in when a new row leaves the column out.

   Under the columns, the description lists the table's rules. Exercise 3 reads those.

5. **Read a table: `SELECT` and `FROM`.** The statement that reads rows is `SELECT`. `FROM` names the table, and the list after `SELECT` says which columns you want; `*` means all of them.

   ```sql
   SELECT * FROM vendors;
   ```

   ```
    id |           name           
   ----+--------------------------
     1 | Atlas Robotics
     2 | Brightline Lab Equipment
     3 | Clearwater Facilities
     4 | Greenfield Catering
     5 | Harbor Packaging
     6 | Ironbridge Industrial
     7 | Keystone Hardware
     8 | Nimbus Cloud Services
     9 | Redwood Imports
    10 | Summit Office Supply
   (10 rows)
   ```

   The answer to a query is itself a small table: a header with the column names, the rows, and a count. To see only some columns, name them, separated by commas:

   ```sql
   SELECT id, department, status FROM purchase_orders;
   ```

   This prints 80 rows, three columns each, starting with `PO-70001 | Operations | draft`. If the output stops at `-- More --`, press Space for the next page or `q` to leave. In JavaScript, picking fields like this is `.map((po) => ({ id: po.id, department: po.department, status: po.status }))`.

6. **Keep only some rows: `WHERE`.** Eighty rows is too many to read. `WHERE` adds a condition, the database tests it against every row, and only the rows where it is true come back.

   ```sql
   SELECT id, department, status, needed_by
   FROM purchase_orders
   WHERE department = 'IT' AND status = 'approved';
   ```

   ```
       id    | department |  status  | needed_by  
   ----------+------------+----------+------------
    PO-70020 | IT         | approved | 2026-08-16
    PO-70032 | IT         | approved | 2026-10-09
    PO-70060 | IT         | approved | 2026-10-21
   (3 rows)
   ```

   - A statement can run over several lines. psql sends nothing until you type the semicolon, and while it waits the prompt reads `warmup-#`.
   - `department = 'IT'` compares a column with a value. Equality is a single `=`. Text goes in **single** quotes, and the match is exact: `'it'` and `'IT '` would find nothing.
   - `AND` means both conditions must be true. `OR` means either one.
   - The other comparisons are `<>` (not equal), `<`, `>`, `<=`, and `>=`. Numbers are written bare (`quantity >= 25`). Dates are written like text (`'2026-09-01'`) and compare in calendar order.

   In JavaScript this is `.filter((po) => po.department === 'IT' && po.status === 'approved')`.

   **Your turn 1.** One purchase order is not in US dollars. Write a query that shows its `id`, `department`, and `currency`.

7. **Sort and cut: `ORDER BY` and `LIMIT`.** A database returns rows in no promised order unless you ask for one. `ORDER BY` sorts by a column, smallest or earliest first; add `DESC` after the column to reverse it. A second column, after a comma, decides the order of rows that tie on the first. `LIMIT 5` keeps the first five rows of the sorted result.

   ```sql
   SELECT id, department, status, needed_by
   FROM purchase_orders
   WHERE status = 'approved'
   ORDER BY needed_by, id
   LIMIT 5;
   ```

   ```
       id    | department |  status  | needed_by  
   ----------+------------+----------+------------
    PO-70003 | Finance    | approved | 2026-07-17
    PO-70004 | Operations | approved | 2026-07-25
    PO-70012 | Marketing  | approved | 2026-07-30
    PO-70010 | HR         | approved | 2026-07-31
    PO-70006 | Finance    | approved | 2026-08-02
   (5 rows)
   ```

   These are the five approved orders that are needed soonest. The parts of a statement are always written in this order: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT`. You can leave any of the last three out, but you cannot swap them. In JavaScript this is `.filter(...).sort(...).slice(0, 5)`.

   **Your turn 2.** Show the `sku`, `quantity`, and `unit_price` of the line items of purchase order `PO-70003`, highest unit price first. (Run `\d line_items` to find the column that holds the order's id.)

   **Your turn 3.** Show the `id`, `status`, and `needed_by` of Finance's purchase orders that are needed in September 2026, earliest first. (A month is two date comparisons joined with `AND`.)

8. **Count rows: `count(*)`.** Put `count(*)` where the column list goes, and the database counts the rows instead of listing them. The answer is one row holding one number. `WHERE` still chooses which rows are counted.

   ```sql
   SELECT count(*) FROM purchase_orders;

   SELECT count(*) FROM purchase_orders WHERE department = 'IT';
   ```

   ```
    count 
   -------
       80
   (1 row)

    count 
   -------
       14
   (1 row)
   ```

   In JavaScript this is `.filter((po) => po.department === 'IT').length`.

   **Your turn 4.** How many purchase orders have the status `submitted`?

9. **Calculate a column.** A column in the `SELECT` list can be a calculation with `+`, `-`, `*`, and `/`. The database works it out for each row and stores nothing. `AS` gives the result a name, and `ORDER BY` can sort by that name.

   ```sql
   SELECT sku, quantity, unit_price, quantity * unit_price AS line_total
   FROM line_items
   WHERE purchase_order_id = 'PO-70035'
   ORDER BY line_total DESC;
   ```

   ```
        sku     | quantity | unit_price | line_total 
   -------------+----------+------------+------------
    SRV-RACK-2U |       25 |    7450.00 |  186250.00
    CHR-ERGO    |       18 |     649.00 |   11682.00
    CBL-CAT6-50 |       15 |      88.00 |    1320.00
   (3 rows)
   ```

   **Your turn 5.** Show the same four columns for purchase order `PO-70003`, largest total first.

10. Create `queries.sql` in your warm-up folder and keep your five working statements in it, each ending with a semicolon. `\i queries.sql` runs the whole file.

> **Aside — you describe the result, and the database finds it.** In JavaScript you wrote the steps: loop over the array, test each record, sort, cut. A SQL statement has no steps. It describes the rows you want, and the database decides how to fetch them, which is why the same statement works on 80 rows and on 80 million. Keywords such as `SELECT` can be typed in either case; capitals are a convention that makes a statement easier to read. The two habits that save the most confusion are single quotes around text and a single `=` for equality.

The whole statement at a glance:

| Part | What it does | The JavaScript you would write |
|------|--------------|--------------------------------|
| `SELECT id, department` | Picks the columns to show (`*` means all) | `.map(...)` picking fields |
| `SELECT count(*)` | Counts the rows instead of listing them | `.length` |
| `quantity * unit_price AS line_total` | Adds a calculated column with a name | A computed field in `.map(...)` |
| `FROM purchase_orders` | Names the table to read | The array you start from |
| `WHERE status = 'approved'` | Keeps the rows that match | `.filter(...)` |
| `ORDER BY needed_by, id` | Sorts, with `id` deciding ties | `.sort(...)` |
| `LIMIT 5` | Keeps the first five rows | `.slice(0, 5)` |

**Checkpoint:**

| Your turn | Expected |
|-----------|----------|
| 1 | One row: `PO-70030 \| Finance \| EUR` |
| 2 | Four rows. First: `SRV-RACK-2U \| 8 \| 7450.00`. Last: `HDST-NC \| 10 \| 189.00` |
| 3 | Four rows, in this order: `PO-70034`, `PO-70043`, `PO-70024`, `PO-70030` |
| 4 | `23` |
| 5 | Four rows. First: `SRV-RACK-2U \| 8 \| 7450.00 \| 59600.00`. Last: `HDST-NC \| 10 \| 189.00 \| 1890.00` |

**Why it works:** every query here reads one table, and each part of the statement does one job: choose the table, choose the rows, choose the columns, sort, cut. The lecture uses these same parts on the timesheet data, then adds the two things a single table cannot do: reading two tables at once, and adding rows up into totals.

---

## Exercise 3: Make the Database Say No

**Goal:** Learn the five kinds of rule a table can carry, add and remove a row, and watch the database refuse eight bad ones.

**Estimated time:** 20 minutes.

A table's definition holds more than names and types. It can hold **constraints**: rules that every row must satisfy. The database checks them each time a row is added or changed, and it refuses the whole statement if a rule is broken. There are five kinds you will meet every day:

| Kind | What it guarantees | How it is written in this database |
|------|--------------------|------------------------------------|
| Not-null | The column always has a value | `sku text NOT NULL` |
| Check | A condition you write is true for every row | `CHECK (quantity > 0)` |
| Unique | No two rows have the same value in the column | `name text NOT NULL UNIQUE` |
| Primary key | The column identifies the row: unique and not-null together. A table has one | `id text PRIMARY KEY` |
| Foreign key | The value must exist as a primary key in another table | `vendor_id integer NOT NULL REFERENCES vendors (id)` |

1. **Read a table's definition.** Open `schema.sql` in your editor and find the last table. This is the SQL that built `line_items`:

   ```sql
   CREATE TABLE line_items (
     -- No natural key in the data, so a surrogate identity key.
     id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     -- Rule: deleting a purchase order deletes its line items.
     purchase_order_id text NOT NULL REFERENCES purchase_orders (id) ON DELETE CASCADE,
     sku               text NOT NULL,
     description       text NOT NULL,
     -- Rule: whole, positive quantities.
     quantity          integer NOT NULL CHECK (quantity > 0),
     -- Rule: positive prices, exact decimal money.
     unit_price        numeric(10, 2) NOT NULL CHECK (unit_price > 0)
   );
   ```

   - Each line inside the brackets is one column: its name, its type, then its constraints. A line that starts with `--` is a comment.
   - `GENERATED ALWAYS AS IDENTITY` makes the database number the rows itself: 1, 2, 3, and so on.
   - `REFERENCES purchase_orders (id)` is the foreign key: a line item must belong to a purchase order that exists. `ON DELETE CASCADE` adds that deleting an order deletes its line items too.

   In psql, `\d line_items` shows the same rules as the database stored them, each with a name, under `Check constraints` and `Foreign-key constraints`.

2. **Add a row: `INSERT`.** Add a vendor, then read it back.

   ```sql
   INSERT INTO vendors (name) VALUES ('Lakeshore Print');

   SELECT * FROM vendors WHERE name = 'Lakeshore Print';
   ```

   ```
   INSERT 0 1
    id |      name       
   ----+-----------------
    11 | Lakeshore Print
   (1 row)
   ```

   `INSERT INTO` names the table. The first brackets list the columns you are supplying, and the brackets after `VALUES` give one value for each, in the same order. A column you leave out gets its default; here the database generated the `id`. The last number in `INSERT 0 1` is how many rows were added.

3. **Remove a row: `DELETE`.** Take the vendor out again.

   ```sql
   DELETE FROM vendors WHERE name = 'Lakeshore Print';
   ```

   The answer is `DELETE 1`: one row removed. `WHERE` chooses the rows exactly as it does in a `SELECT`.

   > **Warning:** a `DELETE` with no `WHERE` removes every row in the table, and there is no undo. Write the `WHERE` first.

4. **Try rows that break the rules.** Run the third file. Every statement in it is an `INSERT` of a row that should not exist.

   ```sql
   \i procurement-bad-rows.sql
   ```

   Expected: seven `ERROR` lines, each followed by a `DETAIL` line, and no line that says `INSERT 0 1`.

   ```
   psql:procurement-bad-rows.sql:7: ERROR:  new row for relation "line_items" violates check constraint "line_items_quantity_check"
   psql:procurement-bad-rows.sql:10: ERROR:  null value in column "unit_price" of relation "line_items" violates not-null constraint
   psql:procurement-bad-rows.sql:13: ERROR:  insert or update on table "line_items" violates foreign key constraint "line_items_purchase_order_id_fkey"
   psql:procurement-bad-rows.sql:16: ERROR:  new row for relation "purchase_orders" violates check constraint "purchase_orders_status_check"
   psql:procurement-bad-rows.sql:19: ERROR:  duplicate key value violates unique constraint "purchase_orders_pkey"
   psql:procurement-bad-rows.sql:22: ERROR:  new row for relation "purchase_orders" violates check constraint "purchase_orders_currency_check"
   psql:procurement-bad-rows.sql:25: ERROR:  new row for relation "purchase_orders" violates check constraint "purchase_orders_check"
   ```

   Read the first one from left to right. `procurement-bad-rows.sql:7` is the file and the line of the statement that failed. `relation "line_items"` is the table (relation is the database's word for a table). `violates check constraint` is the kind of rule. `"line_items_quantity_check"` is the rule's name, which you can find in `\d line_items`. The `DETAIL` line under it shows the row that was refused.

5. Open `procurement-bad-rows.sql` in your editor beside the errors. Create `NOTES.md` in your warm-up folder, copy this table into it, and fill it in. The rule is one plain sentence about what the database refuses, and the kind is one of the five from the table at the top of this exercise. The first row is done as an example.

   | # | What the row tried | The rule, in plain words | Kind of constraint |
   |---|--------------------|--------------------------|--------------------|
   | 1 | A quantity of -3 | A line item's quantity is more than zero | check |
   | 2 | No unit price | | |
   | 3 | A line item for `PO-99999` | | |
   | 4 | The status `pending` | | |
   | 5 | A second `PO-70001` | | |
   | 6 | The currency `usd` | | |
   | 7 | Needed on 2026-11-01, created on 2026-11-16 | | |

6. One of the five kinds was not needed by any of the seven rows. Run `\d vendors`, find it there, and write one `INSERT` of your own that it refuses. Step 2 has the shape of the statement.

7. Count the rows in each of the three tables with `count(*)`. In `NOTES.md`, write the three counts and whether any of the eight bad rows got in.

8. Use the documentation. One sentence each in `NOTES.md`:
   - `unit_price` has the type `numeric(10,2)`. On the PostgreSQL documentation page **8.1. Numeric Types** (<https://www.postgresql.org/docs/18/datatype-numeric.html>), find what it recommends `numeric` for, and what it says about `real` and `double precision`.
   - In psql, run `\h INSERT`. It prints the statement's full syntax, and its last line is the address of that statement's documentation page: the manual is built into the tool. Then run `\?` and find the command that quits psql.
   - To read more about any of the five kinds, with an example of each, see **5.5. Constraints**: <https://www.postgresql.org/docs/18/ddl-constraints.html>.

9. One design question, two sentences at most in `NOTES.md`: a purchase order holds `vendor_id`, a number, and the vendor's name is stored once, in `vendors`. Name one thing that could go wrong if every purchase order held the vendor's name as text instead.

10. Quit psql with the command you found in step 8. The lecture starts its own session.

> **Aside — the rules live with the data.** Nobody typed the names in those errors. Postgres built them from the table and the column: `line_items_quantity_check` is the check on `quantity` in `line_items`, a name ending in `_fkey` is a foreign key, `_pkey` is a primary key, and `_key` is a unique constraint. Because the rules are stored in the database, next to the data, they apply to every program that writes to it: psql, a script, or an API. Your Week 01 API checked its data in JavaScript, which protects only the writes that go through that API. Later today your API meets one of these errors and has to turn it into a response a client can understand.

**Checkpoint:** your vendor is added with `INSERT 0 1` and removed with `DELETE 1`. The file gives seven errors, and your own insert gives an eighth, which names `vendors_name_key`. The counts are `10`, `80`, and `182`. `NOTES.md` has seven rules with their kinds, the two lookups, and the design answer.

**Why it works:** each rule was written once, when the table was created, and the database checks it on every write from then on. Week 01's API found bad records by running its own checks every time it started. Today's lecture writes rules like these for the timesheet data, so a bad record is refused at the moment someone tries to save it.

---

## What to Turn In

**Deliverables:**

1. `queries.sql` with your five "Your turn" statements.
2. `NOTES.md` with: the seven rules with their kinds, your refused `INSERT` and its error, the three counts, the two lookups, and the design answer.

**Submission:** hand in the two files the way your instructor asks.

**Done when:**

- [ ] The three Postgres commands print version 18 and `accepting connections`, and the dashboard shows its numbers.
- [ ] The seed loads with `INSERT 0 10`, `INSERT 0 80`, `INSERT 0 182`, and `COMMIT`.
- [ ] `\i queries.sql` prints the five answers in the Exercise 2 checkpoint.
- [ ] The bad-rows file prints seven `ERROR` lines, and the three tables still hold 10, 80, and 182 rows.
- [ ] `NOTES.md` names a kind of constraint for all seven rows.

## Quick Command Reference

| Command | What it does |
|---------|--------------|
| `psql -U postgres` | Starts psql as the superuser, in the folder you are in |
| `\c warmup` | Connects to the `warmup` database |
| `\i queries.sql` | Runs a SQL file from the folder psql was started in |
| `\dt` | Lists the tables in the current database |
| `\d line_items` | Describes one table: columns, types, and constraints |
| `\h SELECT` | Shows a statement's syntax and its documentation address |
| `\?` | Lists psql's backslash commands |
| `\q` | Quits psql |

## Troubleshooting Tips

- **A statement prints nothing and the prompt changes.** psql waits for a semicolon before it sends anything. The prompt shows what it is waiting for: `-#` means the statement is unfinished, `'#` means a quote is open.
- **A query returns `(0 rows)` when you expected some.** Text comparison is exact: `'Approved'` and `'approved '` match nothing. Check the spelling against `SELECT * FROM purchase_orders LIMIT 5;`.
- **Your turn 5 says `column "line_total" does not exist`.** A name given with `AS` can be used in `ORDER BY`, and nowhere else in the statement.
- **You want to start again.** In psql, connected to `warmup`, run `\i schema.sql` and then `\i seed-procurement.sql`. The schema file drops the three tables and rebuilds them, and the seed reloads the rows.
- **`npm run dev` stops with an error about a missing module.** Run `npm install` in `timesheet-service/` once, then start it again.
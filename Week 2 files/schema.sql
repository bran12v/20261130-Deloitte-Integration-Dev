-- Procurement schema: the starting point for Week 02 Friday's lab, Exercise 2.
-- It implements every business rule from Thursday's lab and rejects all seven rows in
-- procurement-bad-rows.sql. Load order (see README.md):
--   psql "postgres://mean:mean@localhost:5432/procurement" -f schema.sql
--   psql "postgres://mean:mean@localhost:5432/procurement" -f seed-procurement.sql

-- Children first, so the foreign keys never block a re-run.
DROP TABLE IF EXISTS line_items;
DROP TABLE IF EXISTS purchase_orders;
DROP TABLE IF EXISTS vendors;

-- Rule: vendor names are unique. The seed looks vendors up by name.
CREATE TABLE vendors (
  id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE purchase_orders (
  -- Natural key: PO numbers are already printed on paperwork (PO-70001).
  id           text PRIMARY KEY CHECK (id ~ '^PO-[0-9]{5}$'),
  vendor_id    integer NOT NULL REFERENCES vendors (id),
  department   text NOT NULL,
  requested_by text NOT NULL,
  -- Rule: the five workflow statuses, lowercase.
  status       text NOT NULL DEFAULT 'draft'
               CHECK (status IN ('draft', 'submitted', 'approved', 'rejected', 'received')),
  -- Rule: ISO 4217 style, three uppercase letters.
  currency     char(3) NOT NULL DEFAULT 'USD' CHECK (currency ~ '^[A-Z]{3}$'),
  created_at   timestamptz NOT NULL DEFAULT now(),
  needed_by    date NOT NULL,
  -- Rule: needed-by on or after the creation date (a two-column, table-level CHECK).
  CHECK (needed_by >= created_at::date)
);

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

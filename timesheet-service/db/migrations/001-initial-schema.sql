-- 001: the initial schema. Applied once per database by db/migrate.js.

-- One row per client. The name lives here and nowhere else.
CREATE TABLE clients (
  id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

-- Natural key: the C-1027 ids already printed on every timesheet.
CREATE TABLE consultants (
  id         text PRIMARY KEY CHECK (id ~ '^C-[0-9]{4}$'),
  first_name text NOT NULL,
  last_name  text NOT NULL,
  email      text NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  level      text NOT NULL CHECK (level IN ('Associate', 'Consultant', 'Senior Consultant', 'Manager', 'Principal')),
  practice   text,
  bill_rate  numeric(8, 2) NOT NULL CHECK (bill_rate > 0),
  start_date date NOT NULL,
  active     boolean NOT NULL DEFAULT true
);

-- client_id replaces Week 01's client name string.
CREATE TABLE engagements (
  id           text PRIMARY KEY CHECK (id ~ '^ENG-[0-9]{4}$'),
  client_id    integer NOT NULL REFERENCES clients (id),
  name         text NOT NULL,
  practice     text NOT NULL,
  status       text NOT NULL CHECK (status IN ('proposed', 'active', 'on-hold', 'closed')),
  start_date   date NOT NULL,
  end_date     date,
  budget_hours integer CHECK (budget_hours > 0),
  blended_rate numeric(8, 2) NOT NULL CHECK (blended_rate > 0),
  owner_id     text NOT NULL REFERENCES consultants (id),
  -- A table-level CHECK can compare two columns of the same row.
  CHECK (end_date IS NULL OR end_date >= start_date)
);

-- A counter that hands out the next time-entry number, safely, to every writer.
CREATE SEQUENCE time_entry_number_seq START 50321;

CREATE TABLE time_entries (
  id            text PRIMARY KEY DEFAULT 'TE-' || nextval('time_entry_number_seq'),
  consultant_id text NOT NULL REFERENCES consultants (id),
  engagement_id text NOT NULL REFERENCES engagements (id),
  work_date     date NOT NULL,
  -- Same rule as the zod schema and the form's min/max: the third tier.
  hours         numeric(4, 2) NOT NULL CHECK (hours > 0 AND hours <= 24),
  billable      boolean NOT NULL DEFAULT false,
  description   text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT now()
);
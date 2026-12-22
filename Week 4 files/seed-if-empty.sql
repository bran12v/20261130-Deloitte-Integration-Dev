-- Run seed.sql only when the database is empty, so that seeding on every start is safe.
-- The lines that start with a backslash are commands for psql, not SQL.

-- 1. Ask one yes-or-no question and keep the answer in a psql variable named is_empty.
SELECT count(*) = 0 AS is_empty FROM engagements \gset

-- 2. Empty: run seed.sql from this same folder. Not empty: say so and do nothing.
\if :is_empty
  \ir seed.sql
\else
  \echo 'seed skipped: engagements already has rows'
\endif

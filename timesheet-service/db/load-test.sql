-- 200,000 synthetic entries for the index demo. Ids start with SYN- so they are easy to delete.
INSERT INTO time_entries (id, consultant_id, engagement_id, work_date, hours, billable, description)
SELECT 'SYN-' || g,
       'C-' || (1001 + g % 40),
       'ENG-' || (2201 + g % 64),
       date '2024-01-01' + g % 1000,
       (g % 32 + 1) * 0.25,
       g % 4 <> 0,
       'synthetic load-test row'
  FROM generate_series(1, 200000) AS g;
-- REMEMBER: ANALYZE after a bulk load, or EXPLAIN shows plans built on stale statistics.
ANALYZE time_entries;
SELECT count(*) FROM time_entries;

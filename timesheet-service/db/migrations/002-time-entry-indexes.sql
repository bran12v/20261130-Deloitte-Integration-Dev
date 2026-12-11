-- 002: indexes for the two lookups the API makes most.
-- GET /time-entries?consultantId=...&from=...&to=...
CREATE INDEX time_entries_consultant_date_idx ON time_entries (consultant_id, work_date);
-- REMEMBER: Postgres does not index foreign keys; GET /engagements/:id/time-entries needs this.
CREATE INDEX time_entries_engagement_idx ON time_entries (engagement_id);

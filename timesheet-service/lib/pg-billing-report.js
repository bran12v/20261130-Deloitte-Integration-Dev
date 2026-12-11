import { pool } from './db.js';

// This morning's query from db/queries.sql, minus LIMIT 5: the API returns every engagement.
const BILLING_SQL = `
  SELECT e.id AS engagement_id,
         c.name AS client,
         e.name,
         sum(t.hours) AS hours,
         sum(t.hours) FILTER (WHERE t.billable) AS billable_hours,
         round(sum(t.hours * co.bill_rate) FILTER (WHERE t.billable), 2) AS billable_amount
    FROM time_entries t
    JOIN engagements e ON e.id = t.engagement_id
    JOIN clients c ON c.id = e.client_id
    JOIN consultants co ON co.id = t.consultant_id
   GROUP BY e.id, c.name, e.name
   ORDER BY billable_amount DESC NULLS LAST, e.id`;

// Runs on every request, so an entry POSTed a second ago is already in the totals.
export async function getBillingReport() {
  const [report, count] = await Promise.all([
    pool.query(BILLING_SQL),
    pool.query('SELECT count(*)::int AS accepted FROM time_entries'),
  ]);
  return {
    acceptedCount: count.rows[0].accepted,
    rejectedCount: 0, // constraints refuse bad rows at write time, so nothing is rejected on read
    // REMEMBER: sum() over numeric arrives as a string too, so Number() every aggregate.
    rows: report.rows.map((row) => ({
      engagementId: row.engagement_id,
      client: row.client,
      name: row.name,
      hours: Number(row.hours),
      billableHours: Number(row.billable_hours),
      billableAmount: Number(row.billable_amount),
    })),
  };
}
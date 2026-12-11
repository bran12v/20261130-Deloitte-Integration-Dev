import { pool } from './db.js';

// Same shape as the Week 01 JSON objects, so routes/engagements.js does not change.
function toEngagement(row) {
  return {
    id: row.id,
    client: row.client,
    name: row.name,
    practice: row.practice,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    budgetHours: row.budget_hours,
    blendedRate: Number(row.blended_rate),
    ownerId: row.owner_id,
  };
}

export async function loadEngagements() {
  // The client name now comes from the clients table through the foreign key.
  const { rows } = await pool.query(
    `SELECT e.id, c.name AS client, e.name, e.practice, e.status, e.start_date, e.end_date,
            e.budget_hours, e.blended_rate, e.owner_id
       FROM engagements e
       JOIN clients c ON c.id = e.client_id
      ORDER BY e.id`,
  );
  return rows.map(toEngagement);
}
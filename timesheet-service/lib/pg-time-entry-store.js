import { pool } from './db.js'
import { NotFoundError } from './errors.js'

const COLUMNS = 'id, engagement_id, consultant_id, work_date, hours, billable, description'; // need to match the names you gave for your columns in your DB

function toTimeEntry(row) { // key mapping
    return {
        id: row.id,
        consultantId: row.consultant_id,
        engagementId: row.engagement_id,
        date: row.work_date,
        hours: Number(row.hours),
        billable: row.billable,
        description: row.description,
    };
}

export class PgTimeEntryStore {
    constructor(db = pool) {
        this.db = db;
    }

    async get(id) {
        const { rows } = await this.db.query(`SELECT ${COLUMNS} FROM time_entries WHERE id = $1`, [id]);
        if (rows.length === 0) throw new NotFoundError('Time Entry', id);
        return toTimeEntry(rows[0]);
    }

    async list({ consultantId, engagementId, from, to } = {}) {

        const conditions = [];
        const values = [];
        function addCondition(sqlFragment, value) {
            values.push(value);
            //                consultant_id = $2
            conditions.push(`${sqlFragment} $${values.length}`)
        }
        if (consultantId) addCondition('consultant_id =', consultantId);
        if (engagementId) addCondition('engagement_id =', engagementId);
        if (from) addCondition('work_date >=', from);
        if (to) addCondition('work_date <=', to);
        const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '' // constructs query string for the where clause
        // console.log('SQL:', where, '| values:', values);

        const page = await this.db.query(`SELECT ${COLUMNS} FROM time_entries ${where} ORDER BY work_date, id`, values);
        return { total: page.rows.length, items: page.rows.map(toTimeEntry) };
    }

    async create(input) {
        // No id in the INSERT: the column default draws the next TE- number from the sequence.
        const { rows } = await this.db.query(
        `INSERT INTO time_entries (consultant_id, engagement_id, work_date, hours, billable, description)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING ${COLUMNS}`,
        [input.consultantId, input.engagementId, input.date, input.hours, input.billable, input.description],
        );
        return toTimeEntry(rows[0]);
    }

    async replace(id, input) {
        const { rows } = await this.db.query(
        `UPDATE time_entries
            SET consultant_id = $2, engagement_id = $3, work_date = $4,
                hours = $5, billable = $6, description = $7
            WHERE id = $1
            RETURNING ${COLUMNS}`,
        [id, input.consultantId, input.engagementId, input.date, input.hours, input.billable, input.description],
        );
        if (rows.length === 0) throw new NotFoundError('Time entry', id);
        return toTimeEntry(rows[0]);
    }

    async remove(id) {
        // REMEMBER: rowCount 0 means the WHERE matched no row, so the id does not exist: 404.
        const { rowCount } = await this.db.query('DELETE FROM time_entries WHERE id = $1', [id]);
        if (rowCount === 0) throw new NotFoundError('Time entry', id);
    }
}
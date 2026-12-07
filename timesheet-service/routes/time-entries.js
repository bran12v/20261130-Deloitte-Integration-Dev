import { Router } from "express";
import { ConflictError, ValidationError, NotFoundError } from "../lib/errors.js";
import { normalizeId, parseDate, normalizeStatus } from "../lib/normalize.js";
import { parseTimeEntry } from "../lib/schema.js";

// parsePaging
function parsePaging(query) {
    const limit = query.limit === undefined ? 20 : Number(query.limit);
    const offset = query.offset === undefined ? 0 : Number(query.offset);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new ValidationError('limit must be an integer from 1 to 100', 'limit');
    }
    if (!Number.isInteger(offset) || offset < 0) {
        throw new ValidationError('offset must be an integer of 0 or more', 'offset');
    }
    return { limit, offset };
}


// parseFilters
function parseFilters(query) {
    const filters = {};
    if (query.consultantId) filters.consultantId = normalizeId(query.consultantId);
    if (query.engagementId) filters.engagementId = normalizeId(query.engagementId);
    for (const key of ['from', 'to']) {
        if (query[key] === undefined) continue;
        const date = parseDate(query[key]);
        if (date === null) throw new ValidationError(`${key} must be a date (YYYY-MM-DD)`, key);
        filters[key] = date
    }
    return filters;
}

export function timeEntriesRouter({ store, engagements }) {

    const router = Router();
    const engagementById = new Map(engagements.map((e) => [e.id, e]));

    // REMEMBER: an unknown engagement is bad input (400); a non-active one is a conflict (409).
    function assertEngagementOpen(engagementId) {
        const engagement = engagementById.get(engagementId);
        if (!engagement) {
        throw new ValidationError(`Engagement ${engagementId} does not exist`, 'engagementId');
        }
        const status = normalizeStatus(engagement.status);
        if (status !== 'active') {
        throw new ConflictError(
            `Engagement ${engagementId} is ${status}; time can only be logged against active engagements`,
        );
        }
    }

    // get all (list), filter
    router.get('/', async (req, res) => {
        try {
            const filters = parseFilters(req.query);
            const { limit, offset } = parsePaging(req.query)
            const { total, items } = await store.list({ ...filters, limit, offset});
            res.json({ count: items.length, total, limit, offset, items })
        } catch (err) {
            if (err instanceof ValidationError) {
                return res.statusCode(400).json({ error: 'validation_failed', field: err.field, message: err.message })
            }
            throw err; // if it is not a validation error, its a bug, so don't hide.
        }
    });
    
    // get by ID
    router.get('/:id', async (req, res) => {
        try {
        const entry = await store.get(normalizeId(req.params.id));
        res.json(entry);
        } catch (err) {
        if (err instanceof NotFoundError) {
            return res.status(404).json({ error: 'not_found', message: err.message });
        }
        throw err;
        }
    });

    // post
    router.post('/', async (req, res) => {
        try {
            const input = parseTimeEntry(req.body);
            assertEngagementOpen(input.engagementId);
            const entry = await store.create(input);
            res.status(201).location(`/time-entries/${entry.id}`).json(entry);
        } catch (err) {
            if (err instanceof ValidationError) {
                return res.status(400).json({ error: 'validation_failed', field: err.field, message: err.message })
            }
            if (err instanceof ConflictError) {
                return res.status(409).json({ error: 'conflict', message: err.message })
            }
            throw err;
        }
    });

    // PUT replaces the whole entry: same schema as POST, id comes from the URL.
    router.put('/:id', async (req, res) => {
        const input = parseTimeEntry(req.body);
        assertEngagementOpen(input.engagementId);
        res.json(await store.replace(normalizeId(req.params.id), input));
    });

    // delete
    // REMEMBER: 204 No Content means no body: end(), never json().
    router.delete('/:id', async (req, res) => {
        await store.remove(normalizeId(req.params.id));
        res.status(204).end();
    });

    return router;
}
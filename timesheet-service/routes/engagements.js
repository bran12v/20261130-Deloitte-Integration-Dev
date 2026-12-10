import { Router } from 'express'
import { normalizeId, normalizeStatus } from '../lib/normalize.js';
import { NotFoundError } from '../lib/errors.js';

// assuming /engagements as the start of the routes for this router
export function engagementsRouter ({ engagements, store }) {
    const router = Router();

    // return engagements to the client. Filterable by status
    router.get('/', (req, res) => {

        let items = engagements;

        const { status } = req.query // status that the caller wants to filter by

        if (status !== undefined) {
            items = engagements.filter((e) => normalizeStatus(e.status) === normalizeStatus(status))
        }

        res.json({ count: items.length, items });
    });

    /**
     * ":xxxx" - segment in the path that maps to a usable variable in our code
     */
    router.get('/:id', (req, res) => { // route that returns a single engagement by ID
        const id = normalizeId(req.params.id)
        const engagement = engagements.find((e) => e.id === id) // this will return the information for the engagement with the ID from req
        if (engagement === undefined) {
            // res.status(404).json({ error: "not_found", message: `Engagement ${id} not found` })
            throw new NotFoundError('engagements', req.params.id);
        }
        res.json(engagement);
    });

    /**
     * To get an individual engagement's time entires
     */
    router.get('/:id/time-entries', async (req, res) => {
        const id = normalizeId(req.params.id)

        if (!engagements.some((e) => e.id === id)) { // If I cant find any engagement with the provided ID
            res.status(404).json({ error: "not_found", message: `Engagement ${id} not found` })
        }

        const { items } = await store.list({ engagementId: id })
        res.json({ count: items.length, items }) // return all validated time entries for the engagement
    });

    return router;
}
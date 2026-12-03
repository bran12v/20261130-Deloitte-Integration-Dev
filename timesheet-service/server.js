// package imports
import express from 'express'
import { loadAll } from './lib/data-store.js'
import { normalizeStatus, normalizeId } from './lib/normalize.js'
import { buildEngagementReport, validateEntries } from './lib/report.js'

const PORT = 3000

// load in all our data all at once before the server is started. (once at startup.)
const data = await loadAll();
const { engagements } = data;

// express() build the application object. Routes and middleware are attached to it.
const app = express();

// route - a path on the application that is serving data
// req - information coming INTO the server. This is what the client sent to us.
// res - information going OUT of the server back to the client. This is what we send to the client.

/**
 * /health - health check, the cheapest possible call that indicates whether the api is up.
 */
app.get('/health', (req, res) => {
    res.json({ status: "ok" })
});

// return engagements to the client. Filterable by status
app.get('/engagements', (req, res) => {

    let items = engagements;

    const { status } = req.query // status that the caller wants to filter by

    if (status !== undefined) {
        items = engagements.filter((e) => normalizeStatus(e.status) === normalizeStatus(status))
    }

    res.json({ count: items.length, items });
})

app.get('/engagements/:id', (req, res) => { // route that returns a single engagement by ID
    const id = normalizeId(req.params.id)
    const engagement = engagements.find((e) => e.id === id) // this will return the information for the engagement with the ID from req
    if (engagement === undefined) {
        res.status(404).json({ error: "not_found", message: `Engagement ${id} not found` })
    }
    res.json(engagement);
})

// make the app available on a port
app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`timesheet-service listening on http://localhost:${PORT}`)
});
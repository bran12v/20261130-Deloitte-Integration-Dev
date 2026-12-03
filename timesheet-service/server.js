// package imports
import express from 'express'
import { loadAll } from './lib/data-store.js'
import { normalizeStatus } from './lib/normalize.js'

const PORT = 3000

// load in all our data all at once before the server is started. (once at startup.)
const data = await loadAll();
const { engagements } = data;

// express() build the application object. Routes and middleware are attached to it.
const app = express();

// route - a path on the application that is serving data on our app
// req - information coming INTO the server. This is what the client sent to us.
// res - information we want to send OUT of the server back to the client.

/**
 * /health - health check, the cheapest possible call that indicates whether the api is up.
 */
app.get('/health', (req, res) => {
    res.json({ status: "ok" })
});


// make the app available on a port
app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`timesheet-service listening on http://localhost:${PORT}`)
});
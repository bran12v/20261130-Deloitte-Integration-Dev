import express from 'express'
import { requestLogger } from './middleware/request-logger.js';
import { notFound } from './middleware/not-found.js';
import { engagementsRouter } from './routes/engagements.js';
import { timeEntriesRouter } from './routes/time-entries.js';
import { cors } from './middleware/cors.js';
import { errorHandler } from './middleware/error-handler.js';

// app creation factory function
export function createApp({ store, engagements, billingReport }) {
    // express() build the application object. Routes and middleware are attached to it.
    const app = express();
    
    /**
     * Middleware functions - function(s) the run for every request
     * they are defined by the .use function on app
     */
    app.use(express.json());
    app.use(requestLogger);
    app.use(cors);

    // route - a path on the application that is serving data
    // req - information coming INTO the server. This is what the client sent to us.
    // res - information going OUT of the server back to the client. This is what we send to the client.

    /**
     * /health - health check, the cheapest possible call that indicates whether the api is up.
     */
    app.get('/health', (req, res) => {
        res.json({ status: "ok" })
    });

    // every route in engagementsRouter starts with /engagements
    app.use('/engagements', engagementsRouter({ engagements, store }));
    app.use('/time-entries', timeEntriesRouter({ store, engagements }));


    app.get('/reports/billing', (req, res) => {
        res.json(billingReport);
    });
    
    // app.use(errorHandler);
    app.use(notFound);
    app.use(errorHandler);

    return app;
}
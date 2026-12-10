const allowOrigin = process.env.CORS_ORIGIN; // browser url, 


/*
    Add the CORS header to any requests that are coming into our Express app
*/
export function cors(req, res, next) {
    res.vary('Origin')

    // only apply the header if the incoming request is coming from our browser app
    if (allowOrigin && req.headers.origin === allowOrigin) { // localhost === 127.0.0.1
        res.set('Access-Control-Allow-Origin', allowOrigin);
    }

    if (req.method === 'OPTIONS') {
        res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
        res.set('Access-Control-Allow-Headers', 'Content-Type'); // Content-Type: application/json
        return res.status(204).end()
    }

    next();
}
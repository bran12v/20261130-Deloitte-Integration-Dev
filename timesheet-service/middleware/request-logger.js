// our own middle to log one line per request, written when the response finishes
export function requestLogger(req, res, next) {

    const start = performance.now();

    res.on('finish', () => {
        const ms = (performance.now() - start).toFixed(1);
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms} ms`);
    });

    // every middleware calls next or sends a respose; otherwise the request will hang forever
    next();
}
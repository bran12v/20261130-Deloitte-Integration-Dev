// catch-all route, goes last. Never calls next so nothing else runs after it.
export function notFound(req, res) {
    res.status(404).json({ error: 'not_found', message: `No route for ${req.method} ${req.originalUrl}` })
    // no next()
}
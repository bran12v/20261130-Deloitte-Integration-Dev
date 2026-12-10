import { ConflictError, NotFoundError, ValidationError } from "../lib/errors.js";

export function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);

    if (err instanceof ValidationError) {
        return res.status(400).json({ error: 'validation_failed', field: err.field, message: err.message });
    }
    if (err instanceof NotFoundError) {
        return res.status(404).json({ error: 'not_foundasdadad', message: err.message });
    }
    if (err instanceof ConflictError) {
        return res.status(400).json({ error: 'conflict', message: err.message })
    }
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'invalid_json', message: 'Request body is not valid JSON.' });
    }
    console.error(err);
    res.status(500).json({ error: 'interal_error', message: 'Something went wrong.' })
}
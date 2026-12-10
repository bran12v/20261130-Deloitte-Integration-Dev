const API_BASE = 'http://localhost:3001';

export class ApiError extends Error {
    constructor(status, body) {
        super(body?.message ?? `Request failed with status ${status}`);
        this.name = 'ApiError';
        this.status = status;
        this.body = body;
    }
}

/*
path example:
    /engagements
    /time-entries
    /reports/billing
*/
async function request(path, options = {}) {
    const respose = await fetch(`${API_BASE}${path}`, options);
    const body = await respose.json().catch(() => null);
    if (!respose.ok) throw new ApiError(respose.status, body);
    return body;
}

export function getJson(path) {
    return request(path);
}

export function postJson(path, data) {
    return request(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    })
}
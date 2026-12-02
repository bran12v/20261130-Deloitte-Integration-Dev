import  { TimeEntry } from './time-entry.js'
import { ValidationError } from './errors.js'

export function validateEntries({ engagements, timeEntries }) {
    const accepted = [];
    const rejected = [];

    for (const raw of timeEntries) {
        try {
            const entry = TimeEntry.fromRaw(raw);
            accepted.push(entry)
        } catch (err) {
            if (!(err instanceof ValidationError)) throw err // a non-expect error
            rejected.push({ id: raw.id, reason: err.message })
        }
    }
    return { accepted, rejected }
}
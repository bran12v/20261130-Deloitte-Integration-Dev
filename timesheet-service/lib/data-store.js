/**
 * This is part of our LOAD step in our data injestion process.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// import.meta.dirname is the folder this module lives in (lib/)
const DATA_DIR = join(import.meta.dirname, '..', 'data') // .. indicates we are stepping back one folder

export async function loadJson(filename) {
    const text = await readFile(join(DATA_DIR, filename), 'utf-8')
    return JSON.parse(text)
}

export async function loadAll() {
    const [ consultants, engagements, timeEntries ] = await Promise.all([ // run these promises in parallel and await the results
        loadJson('consultants.json'),
        loadJson('engagements.json'),
        loadJson('time-entries.json'),
    ])
    return { consultants, engagements, timeEntries }
}
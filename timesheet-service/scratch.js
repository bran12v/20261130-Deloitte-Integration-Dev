import { time } from 'node:console';
import { readFile } from 'node:fs/promises';

// relative path is the path from the current location you are in
// absolute path which is the EXACT path to the file
// readFile starts the read and immediately returns.
// readFile('data/time-entries.json', (err, text) => {
//     if (err) return console.error('read failed: ', err.message);
//     console.log('typeof text: ', typeof text)

//     const timeEntries = JSON.parse(text)
//     console.log('entries: ', timeEntries)
//     console.log(JSON.stringify(timeEntries[0], null, 2))
// })

// console.log('last line of scratch.js') // pay attention to when this prints

// promises
// const pending = readFile('data/time-entries.json', 'utf-8')
// console.log('right away: ', pending)

// pending
//     // .then runs when the read succeeds and receives the text.
//     .then((res) => {
//         const timeEntries = JSON.parse(res)
//         console.log('entries: ', timeEntries.length)
//     })
//     // .catch runs when the read fails, and receives the error.
//     .catch((err) => console.log('read failed: ', err.message))
//     // .finally runs either way.
//     .finally(() => console.log('finally: the read is over'))

// async and await
// await turns a promise into a value. Without it you are holding and responsible for the promise.

// const text = await readFile('data/time-entries.json', 'utf-8') // blocking
// const timeEntries = JSON.parse(text);
// console.log('entries: ', timeEntries.length)
// console.log('last line of scratch.js')

import { loadAll } from './lib/data-store.js';
import { normalizeId, normalizeStatus } from './lib/normalize.js';
import { TimeEntry } from './lib/time-entry.js';
import { buildEngagementReport, validateEntries } from './lib/report.js';

const data = await loadAll();
// console.log('consultants: ', data.consultants.length);
// console.log('engagements: ', data.engagements.length);
// console.log('time entries:', data.timeEntries.length);

// const ids = data.timeEntries.map((entry) => entry.consultantId.trim().toUpperCase());
// console.log('ids:', ids.length);

// console.log("ids: ", normalizeId(' c-1245 '), normalizeId(' '), normalizeId(null))

// const rawActive = data.engagements.filter(e => e.status === 'active')
// console.log('active, raw: ', rawActive.length)
// const cleanActive = data.engagements.filter(e => normalizeStatus(e.status) === 'active')
// console.log('active, clearn: ', cleanActive.length)

// console.log(TimeEntry.fromRaw(data.timeEntries[89]))

// const { accepted, rejected } = validateEntries(data)

// console.log('accepted:', accepted.length, 'rejected:', rejected.length)
// for (const r of rejected) console.log(`     ${r.id}: ${r.reason}`)

const { rows } = buildEngagementReport(data);

console.log('rows:', rows.length);
console.log(rows[0]);

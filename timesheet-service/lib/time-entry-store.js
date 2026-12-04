import { NotFoundError } from "./errors.js";

// mimicing DB functionallity. ALL member functions will be async. CRUD repository
export class TimeEntryStore {

    #entries = new Map();
    #nextNumber = 1; // provide the ability to create new entries at the appropriate ID

    constructor(seedEntries = []) {
        for (const entry of seedEntries) {
            this.#entries.set(entry.id, { ...entry });
        }

        const numbers = [...this.#entries.keys()].map((id) => Number(id.slice(3)));
        this.#nextNumber = Math.max(0, ...numbers) + 1;
    }

    // get
    async get(id) {
        const entry = this.#entries.get(id);
        if (!entry) throw new NotFoundError('Time entry', id)
        return entry;
    }

    // list (get all)
    async list({ consultantId, engagementId, from, to, limit = Infinity, offset = 0 } = {}) {
        const matches = [...this.#entries.values()].filter(
        (e) =>
            (!consultantId || e.consultantId === consultantId) &&
            (!engagementId || e.engagementId === engagementId) &&
            (!from || e.date >= from) &&
            (!to || e.date <= to),
        );
        
        // total is the size of the filtered set; items is one page of it.
        return { total: matches.length, items: matches.slice(offset, offset + limit) };
    }

    // create
    async create(input) {
        const entry = { id: `TE-${this.#nextNumber}`, ...input }
        this.#nextNumber++;
        this.#entries.set(entry.id, entry); // input entry into mock db
        return entry;
    }

    // replace
    async replace(id, input) {
        await this.get(id); // throw NotFoundError if missing
        const entry = { id, ...input };
        this.#entries.set(id, entry);
        return entry;
    }

    // delete
    async remote(id) {
        await this.get(id)
        this.#entries.delete(id);
    }
}
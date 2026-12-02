import { ValidationError } from "./errors.js";
import { normalizeId, normalizeStatus, parseBillable, parseDate, toNumber } from "./normalize.js";

export class TimeEntry {

    constructor({ id, consultantId, engagementId, date, hours, billable, description }) {
        this.id = id;
        this.consultantId = consultantId;
        this.engagementId = engagementId;
        this.date = date;
        this.hours = hours;
        this.billable = billable;
        this.description = description;
    }

    // Normalize a raw record and enforce our rules. Throws custom exceptions to indicate issues.
    // our object creation factory
    static fromRaw(raw) {
        const consultantId = normalizeId(raw.consultantId)
        if (consultantId === null) throw new ValidationError('consultantId is required', 'consultantId')
            
        const engagementId = normalizeId(raw.engagementId)
        if (engagementId === null) throw new ValidationError('engagementId is required', 'engagementId')

        const hours = toNumber(raw.hours)
        if (hours === null) throw new ValidationError('hours must be a number', 'hours')
        if (hours <= 0 || hours > 24) throw new ValidationError('hours must be greater than 0 and at most 24', 'hours')

        const date = parseDate(raw.date)
        if (date === null) throw new ValidationError('date must be YYYY-MM-DD or MM/DD/YYYY', 'date')

        return new TimeEntry({
            id: raw.id,
            consultantId,
            engagementId,
            date,
            hours,
            billable: parseBillable(raw.billable) ?? false,
            description: raw.description ?? '',
        })
    }
}
import { TimeEntry } from './time-entry.js';
import { ValidationError } from './errors.js';
import { normalizeId, toNumber } from './normalize.js';

export function validateEntries({ engagements, timeEntries }) {
  const engagementIds = new Set(engagements.map((e) => e.id));
  const seen = new Set(); // set is a data structure that stores exactly one of each of the values you place within
  const accepted = [];
  const rejected = [];

  for (const raw of timeEntries) {
    if (seen.has(raw.id)) {
      rejected.push({ id: raw.id, reason: 'duplicate id' });
      continue;
    }
    seen.add(raw.id);
    try {
      const entry = TimeEntry.fromRaw(raw);
      if (!engagementIds.has(entry.engagementId)) {
        throw new ValidationError(`unknown engagement ${entry.engagementId}`, 'engagementId');
      }
      accepted.push(entry);
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err; // a non-expect error
      rejected.push({ id: raw.id, reason: err.message });
    }
  }
  return { accepted, rejected };
}

export function buildEngagementReport({ engagements, consultants, timeEntries }) {
  const { accepted, rejected } = validateEntries({ engagements, timeEntries });

  // 1. Two lookup tables: a consultant's hourly rate, and an engagement, each found by id.
  const rateByConsultant = new Map(); // map in JS is a hashmap in java
  for (const c of consultants) {
    rateByConsultant.set(normalizeId(c.id), toNumber(c.billRate) ?? 0);
  }

  const engagementById = new Map();
  for (const e of engagements) {
    engagementById.set(e.id, e);
  }

  // 2. One row of totals per engagment, created the first time that engagement appears.
  const rowByEngagment = new Map();
  for (const entry of accepted) {
    if (!rowByEngagment.has(entry.engagementId)) {
      // not -> rowByEngagement -> from accept, does it have the engagement Id
      const engagement = engagementById.get(entry.engagementId);
      rowByEngagment.set(entry.engagementId, {
        engagementId: entry.engagementId,
        client: engagement.client.trim(),
        name: engagement.name,
        hours: 0,
        billableHours: 0,
        billableAmount: 0,
      });
    }
    const row = rowByEngagment.get(entry.engagementId);
    row.hours += entry.hours;
    if (entry.billable) {
      row.billableHours += entry.hours;
      row.billableAmount += entry.hours * (rateByConsultant.get(entry.consultantId) ?? 0);
    }
  }

  // 3. The rows as an array, largest billable amount first.
  const rows = [...rowByEngagment.values()].sort((a, b) => b.billableAmount - a.billableAmount);
  return { rows, rejected, acceptedCount: accepted.length };
}

import { z } from 'zod';
import { ValidationError } from './errors.js';

// a z.object enforces valdiation on object creation and drops any keys not present in schema.
export const timeEntrySchema = z.object({
    consultantId: z.string().trim().min(1).toUpperCase(),
    engagementId: z.string().trim().min(1).toUpperCase(),
    date: z.iso.date(),
    hours: z.number().gt(0).max(24),
    billable: z.boolean().default(false),
    description: z.string().trim().max(500).default(''),
});

export function parseTimeEntry(body) {
    const result = timeEntrySchema.safeParse(body);
    if (result.success) return result.data;
    const [issue] = result.error.issues;
    throw new ValidationError(issue.message, issue.path.join('.') || 'body');
}
/*
    Create all of the models that will represent the types and classes
    of the different resources we need for all our data.
*/

// The four statuses an engagement can be in, once its spelling is cleaned up.
export type EngagementStatus = 'active' | 'on-hold' | 'closed' | 'proposed'; // enum

// One engagement, shaped exactly like GET /engagements/:id returns it.
export interface Engagement {
  id: string;
  client: string;
  name: string;
  practice: string;
  // Raw text: the snapshot holds spellings like 'ACTIVE' and ' active'.
  status: string;
  startDate: string;
  // null while the engagement is open-ended.
  endDate: string | null;
  // Messy in the snapshot: usually a number, sometimes "3230", null, or missing.
  budgetHours?: number | string | null;
  blendedRate: number;
  ownerId: string;
}

export interface TimeEntry {
  id: string;
  consultantId: string;
  engagementId: string;
  date: string;
  hours: number;
  billable: boolean;
  description: string;
}

// DTO - data transfer object. Our backend provides the ID when posting. Not the front end.
export type NewTimeEntry = Omit<TimeEntry, 'id'>;

export interface EngagementDetailData {
    engagement: Engagement;
    entries: TimeEntry[];
}

// Every list endpoint wraps its rows the same way; T is the row type.
// Generic you can create a ListResponse for many types.
export interface ListResponse<T> {
  // ListResponse<Engagement>
  count: number;
  items: T[];
}

// One row of GET /reports/billing.
export interface BillingRow {
  engagementId: string;
  client: string;
  name: string;
  hours: number;
  billableHours: number;
  billableAmount: number;
}

export interface BillingReport {
  acceptedCount: number;
  rejectedCount: number;
  rows: BillingRow[];
}

// Accepts anything, because JSON can hold anything; returns a known status or 'unknown'.
export function normalizeStatus(raw: unknown): EngagementStatus | 'unknown' {
  // Before this check raw is unknown; after it, TypeScript knows it is a string.
  if (typeof raw !== 'string') return 'unknown';
  const status = raw.trim().toLowerCase();
  switch (status) {
    // Inside these cases status has narrowed to one of the four literals.
    case 'active':
    case 'on-hold':
    case 'closed':
    case 'proposed':
      return status;
    case 'on hold':
      return 'on-hold';
    default:
      return 'unknown';
  }
}

// One dashboard row: an engagement plus its billing totals.
export interface EngagementRow extends Engagement {
  hours: number;
  billableAmount: number;
}

// No billing row means no time logged yet: a real zero, not missing data.
export function joinBilling(engagements: Engagement[], report: BillingReport): EngagementRow[] {
  const billingById = new Map(report.rows.map((row) => [row.engagementId, row]));
  return engagements.map((engagement) => {
    const billing = billingById.get(engagement.id);
    return {
      ...engagement,
      hours: billing?.hours ?? 0,
      billableAmount: billing?.billableAmount ?? 0,
    };
  });
}

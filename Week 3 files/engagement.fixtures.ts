import { BillingReport, Engagement, ListResponse } from './models';

// Test data: each row is here to prove one rule. Coho has a billing row; Tailspin has none.
const coho: Engagement = {
  id: 'ENG-2225',
  client: 'Coho Vineyards',
  name: 'Coho SOC 2 Readiness',
  practice: 'Cybersecurity',
  status: 'active',
  startDate: '2026-07-17',
  endDate: '2027-02-12',
  budgetHours: 3770,
  blendedRate: 220,
  ownerId: 'C-1035',
};
const tailspin: Engagement = { ...coho, id: 'ENG-2201', client: 'Tailspin Freight' };

export const engagements: ListResponse<Engagement> = { count: 2, items: [coho, tailspin] };
export const report: BillingReport = {
  acceptedCount: 20,
  rejectedCount: 0,
  rows: [
    {
      engagementId: 'ENG-2225',
      client: 'Coho Vineyards',
      name: 'Coho SOC 2 Readiness',
      hours: 97.5,
      billableHours: 90,
      billableAmount: 26100,
    },
  ],
};

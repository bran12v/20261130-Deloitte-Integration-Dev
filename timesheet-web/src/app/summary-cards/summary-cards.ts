import { Component, computed, input } from '@angular/core';
import { EngagementRow, normalizeStatus } from '../models';
import { CurrencyPipe, DecimalPipe } from '@angular/common';

@Component({
  imports: [DecimalPipe, CurrencyPipe],
  selector: 'app-summary-cards',
  styleUrl: './summary-cards.css',
  templateUrl: './summary-cards.html',
})
export class SummaryCards {
  readonly engagements = input.required<EngagementRow[]>();

  // computed -> signal that triggers on another signal

  // active engagements
  protected readonly activeCount = computed(
    () => this.engagements().filter((e) => normalizeStatus(e.status) === 'active').length,
  );

  // hours logged
  protected readonly totalHours = computed(
    () => this.engagements().reduce((sum, e) => sum + e.hours, 0),
  );

  // billable amount
  protected readonly totalAmount = computed(
    () => this.engagements().reduce((sum, e) => sum + e.billableAmount, 0),
  );
}

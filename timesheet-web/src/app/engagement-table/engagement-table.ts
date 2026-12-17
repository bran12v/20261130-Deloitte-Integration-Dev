import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { StatusBadge } from '../status-badge/status-badge';
import { EngagementRow } from '../models';
import { RouterLink } from '@angular/router';

@Component({
  imports: [DecimalPipe, CurrencyPipe, StatusBadge, RouterLink],
  selector: 'app-engagement-table',
  styleUrl: './engagement-table.css',
  templateUrl: './engagement-table.html',
})
export class EngagementTable {
  readonly engagements = input.required<EngagementRow[]>();

    // providing a text message in input creates a default unless the parent
    // binds something else to [emptyMessage]
  readonly emptyMessage = input('No engagments match this filter.')
}

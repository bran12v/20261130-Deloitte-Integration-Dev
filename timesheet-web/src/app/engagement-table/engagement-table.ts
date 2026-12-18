import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, effect, input, AfterViewInit, viewChild } from '@angular/core';
import { StatusBadge } from '../status-badge/status-badge';
import { EngagementRow } from '../models';
import { RouterLink } from '@angular/router';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator } from '@angular/material/paginator';

@Component({
  imports: [DecimalPipe, CurrencyPipe, StatusBadge, RouterLink, MatTableModule, MatSortModule, MatPaginator],
  selector: 'app-engagement-table',
  styleUrl: './engagement-table.css',
  templateUrl: './engagement-table.html',
})
export class EngagementTable implements AfterViewInit {
  readonly engagements = input.required<EngagementRow[]>();

  protected readonly dataSource = new MatTableDataSource<EngagementRow>([]);

    // providing a text message in input creates a default unless the parent
    // binds something else to [emptyMessage]
  readonly emptyMessage = input('No engagments match this filter.')

  // this will determine which columns to show, left to right
  protected readonly columns = [
    'id',
    'client',
    'name',
    'practice',
    'status',
    'budgetHours',
    'hours',
    'billableAmount',
  ];

  // the constructor will run once, when angular creates the component for the first time.
  constructor() {
    // effect: run function every time angular creates this table component.
    // newest version of engagements into datasource
    effect(() => { // effect function will run anytime a singal changes (side effect)
      this.dataSource.data = this.engagements();
    });
  }

  private readonly sort = viewChild.required(MatSort);
  private readonly paginator = viewChild.required(MatPaginator);

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort();
    this.dataSource.paginator = this.paginator();
  }
}

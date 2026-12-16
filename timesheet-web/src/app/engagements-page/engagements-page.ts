import { Component, computed, signal } from '@angular/core';
import { SummaryCards } from '../summary-cards/summary-cards';
import snapshot from '../../data/engagements-snapshot.json';
import { joinBilling, normalizeStatus } from '../models';
import { EngagementTable } from '../engagement-table/engagement-table';
import { StatusFilter } from '../status-filter/status-filter';

@Component({
  imports: [SummaryCards, EngagementTable, StatusFilter],
  selector: 'app-engagements-page',
  styleUrl: './engagements-page.css',
  templateUrl: './engagements-page.html',
})
export class EngagementsPage {
    // Wednesday or Thursday we will swap this for an HTTP call to our backend
  protected readonly engagements = signal(
    joinBilling(snapshot.engagements.items, snapshot.billingReport), // EngagementRow[]
  );
  
  protected readonly statusFilter = signal('');

  protected readonly filtered = computed(() =>{
    const wanted = this.statusFilter();
    const all = this.engagements();
    return wanted === '' ? all : all.filter((e) => normalizeStatus(e.status) === wanted);
  })
}

import { Component, computed, inject, signal } from '@angular/core';
import { SummaryCards } from '../summary-cards/summary-cards';
import snapshot from '../../data/engagements-snapshot.json';
import { joinBilling, normalizeStatus } from '../models';
import { EngagementTable } from '../engagement-table/engagement-table';
import { StatusFilter } from '../status-filter/status-filter';
import { EngagementService } from '../engagement.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  imports: [SummaryCards, EngagementTable, StatusFilter],
  selector: 'app-engagements-page',
  styleUrl: './engagements-page.css',
  templateUrl: './engagements-page.html',
})
export class EngagementsPage {
  
  private readonly engagementService = inject(EngagementService);

  protected readonly engagements = toSignal(this.engagementService.getDashboardRows(), {
    initialValue: [],
  })

  protected readonly statusFilter = signal('');

  protected readonly filtered = computed(() =>{
    const wanted = this.statusFilter();
    const all = this.engagements();
    return wanted === '' ? all : all.filter((e) => normalizeStatus(e.status) === wanted);
  })
}

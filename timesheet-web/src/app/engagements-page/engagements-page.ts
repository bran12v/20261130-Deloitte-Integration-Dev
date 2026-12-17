import { Component, computed, inject, signal } from '@angular/core';
import { SummaryCards } from '../summary-cards/summary-cards';
import { normalizeStatus } from '../models';
import { EngagementTable } from '../engagement-table/engagement-table';
import { StatusFilter } from '../status-filter/status-filter';
import { EngagementService } from '../engagement.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { toLoadState } from '../load-state';

@Component({
  imports: [SummaryCards, EngagementTable, StatusFilter],
  selector: 'app-engagements-page',
  styleUrl: './engagements-page.css',
  templateUrl: './engagements-page.html',
})
export class EngagementsPage {
  
  private readonly engagementService = inject(EngagementService);

  protected readonly engagements = computed(() => this.state().data ?? []);

  protected readonly state = toSignal(toLoadState(this.engagementService.getDashboardRows()), {
    initialValue: { loading: true, error: null, data: null }
  })

  protected readonly statusFilter = signal('');

  protected readonly filtered = computed(() =>{
    const wanted = this.statusFilter();
    const all = this.engagements();
    return wanted === '' ? all : all.filter((e) => normalizeStatus(e.status) === wanted);
  })
}

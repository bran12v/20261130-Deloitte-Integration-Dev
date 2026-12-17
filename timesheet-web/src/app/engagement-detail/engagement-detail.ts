import { Component, computed, inject, input } from '@angular/core';
import { EngagementService } from '../engagement.service';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { toLoadState } from '../load-state';
import { RouterLink } from '@angular/router';
import { StatusBadge } from '../status-badge/status-badge';
import { DatePipe, DecimalPipe } from '@angular/common';

@Component({
  imports: [RouterLink, StatusBadge, DatePipe, DecimalPipe],
  selector: 'app-engagement-detail',
  styleUrl: './engagement-detail.css',
  templateUrl: './engagement-detail.html',
})
export class EngagementDetail {
  private readonly engagementService = inject(EngagementService);

  readonly id = input.required<string>();

  protected readonly state = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) => toLoadState(this.engagementService.getEngagementDetail(id))),
    ),
    { initialValue: { loading: true, error: null, data: null }}
  )

  protected readonly totalHours = computed(() => 
    (this.state().data?.entries ?? []).reduce((sum, entry) => sum + entry.hours, 0),
  )
}

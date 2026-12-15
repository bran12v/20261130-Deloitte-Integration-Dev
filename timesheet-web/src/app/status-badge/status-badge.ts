import { Component, computed, input } from '@angular/core';
import { normalizeStatus } from '../models';

@Component({
  imports: [],
  selector: 'app-status-badge',
  styleUrl: './status-badge.css',
  templateUrl: './status-badge.html',
})
export class StatusBadge {
  readonly status = input.required<string>();

  // computed is a signal that reacts to another signal.
  protected readonly normalized = computed(() => normalizeStatus(this.status()));
}

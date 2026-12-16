import { Component, input, output } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-status-filter',
  styleUrl: './status-filter.css',
  templateUrl: './status-filter.html',
})
export class StatusFilter {
  // dropdown with the status info
  readonly status = input('');

  // propagate our status change to the parent
  readonly statusChange = output<string>();
}

import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import snapshot from '../data/engagements-snapshot.json';
import { joinBilling } from './models';
import { SummaryCards } from './summary-cards/summary-cards';

@Component({
  imports: [RouterOutlet, SummaryCards],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  // Wednesday or Thursday we will swap this for an HTTP call to our backend
  protected readonly engagements = signal(
    joinBilling(snapshot.engagements.items, snapshot.billingReport), // EngagementRow[]
  );
}

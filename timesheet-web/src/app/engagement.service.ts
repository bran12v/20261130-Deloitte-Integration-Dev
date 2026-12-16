import { HttpClient } from '@angular/common/http';
import { inject, Injectable, Service } from '@angular/core';
import { environment } from '../environments/environment';
import { forkJoin, Observable, map } from 'rxjs';
import { BillingReport, Engagement, EngagementRow, joinBilling, ListResponse } from './models';

@Injectable({ providedIn: 'root' })
export class EngagementService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    getDashboardRows(): Observable<EngagementRow[]> {
        return forkJoin({
            engagements: this.http.get<ListResponse<Engagement>>(`${this.baseUrl}/engagements`),
            report: this.http.get<BillingReport>(`${this.baseUrl}/reports/billing`),
        }).pipe(map(({ engagements, report }) => joinBilling(engagements.items, report)));
    }
}

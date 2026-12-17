import { HttpClient } from '@angular/common/http';
import { inject, Injectable, Service } from '@angular/core';
import { environment } from '../environments/environment';
import { forkJoin, Observable, map } from 'rxjs';
import { BillingReport, Engagement, EngagementRow, joinBilling, ListResponse, EngagementDetailData, TimeEntry, NewTimeEntry } from './models';
@Injectable({ providedIn: 'root' })
export class EngagementService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = environment.apiBaseUrl;

    // list all
    getDashboardRows(): Observable<EngagementRow[]> {
        return forkJoin({
            engagements: this.http.get<ListResponse<Engagement>>(`${this.baseUrl}/engagements`),
            report: this.http.get<BillingReport>(`${this.baseUrl}/reports/billing`),
        }).pipe(map(({ engagements, report }) => joinBilling(engagements.items, report)));
    }

    // getById
    getEngagementDetail(id: string): Observable<EngagementDetailData> {
        const url = `${this.baseUrl}/engagements/${encodeURIComponent(id)}`;
        return forkJoin({
            engagement: this.http.get<Engagement>(url),
            entries: this.http
                .get<ListResponse<TimeEntry>>(`${url}/time-entries`)
                .pipe(map((response) => response.items)),
        });
    }

    // post time entry
    logTime(entry: NewTimeEntry): Observable<TimeEntry> {
        return this.http.post<TimeEntry>(`${this.baseUrl}/time-entries`, entry);
    }
}

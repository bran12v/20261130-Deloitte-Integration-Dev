import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { engagements, report } from './engagement.fixtures';
import { EngagementService } from './engagement.service';
import { EngagementRow, NewTimeEntry } from './models';

describe('EngagementService', () => {
  let service: EngagementService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // REMEMBER: provideHttpClientTesting() goes after provideHttpClient(), or requests hit the network.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EngagementService);
    http = TestBed.inject(HttpTestingController);
  });

  // Fails a spec that left a request without an answer.
  afterEach(() => http.verify());

  it('fails the whole dashboard when the billing report fails', () => {
    let status = 0;
    service.getDashboardRows().subscribe({
      error: (err: HttpErrorResponse) => (status = err.status),
    });
    http.expectOne('/engagements').flush(engagements);
    http.expectOne('/reports/billing').flush(null, { status: 500, statusText: 'Server Error' });
    expect(status).toBe(500);
  });

  it('joins the two answers, and gives zero hours to an engagement with no billing row', () => {
    let rows: EngagementRow[] = [];
    service.getDashboardRows().subscribe((result) => (rows = result));
    http.expectOne('/engagements').flush(engagements);
    // One answer is not enough: forkJoin waits for both.
    expect(rows.length).toBe(0);
    http.expectOne('/reports/billing').flush(report);
    expect(rows.map((row) => row.hours)).toEqual([97.5, 0]);
  });

  it('posts a new time entry', () => {
    const entry: NewTimeEntry = {
      consultantId: 'C-1027',
      engagementId: 'ENG-2207',
      date: '2026-11-16',
      hours: 7.5,
      billable: true,
      description: 'Data quality rules workshop',
    };
    service.logTime(entry).subscribe();
    const request = http.expectOne('/time-entries');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(entry);
    request.flush({ id: 'TE-50321', ...entry }, { status: 201, statusText: 'Created' });
  });
});

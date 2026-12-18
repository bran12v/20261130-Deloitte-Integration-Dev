import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { engagements, report } from './engagement.fixtures';
import { EngagementService } from './engagement.service';
import { EngagementRow, NewTimeEntry } from './models';

describe('EngagementService', () => {
  let service: EngagementService;
  let http: HttpTestingController;

  // Before every spec: a tiny app whose HttpClient talks to the fake API.
  beforeEach(() => {
    TestBed.configureTestingModule({
      // REMEMBER: provideHttpClientTesting() goes after provideHttpClient(), or requests hit the network.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EngagementService);
    http = TestBed.inject(HttpTestingController);
  });

  // 5. After every spec: fail if a request is still waiting for an answer.
  afterEach(() => http.verify());

  it('joins the engagements with their hours', () => {
    // 1. Call the method and subscribe. Its two requests are now waiting.
    let rows: EngagementRow[] = [];
    service.getDashboardRows().subscribe((result) => (rows = result));

    // 2 and 3. Find each waiting request, and answer it with our test data.
    http.expectOne('/engagements').flush(engagements);
    http.expectOne('/reports/billing').flush(report);

    // 4. Check what the service made of the two answers.
    expect(rows.length).toBe(2);
    expect(rows[0].hours).toBe(97.5);
    expect(rows[1].hours).toBe(0); // no billing row for this one, so zero
  });

  it('fails when the billing report fails', () => {
    let failed = false;
    service.getDashboardRows().subscribe({ error: () => (failed = true) });

    http.expectOne('/engagements').flush(engagements);
    // We are the API, and this time we say 500.
    http.expectOne('/reports/billing').flush(null, { status: 500, statusText: 'Server Error' });

    expect(failed).toBe(true);
  });

  it('sends a new time entry as a POST', () => {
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
    request.flush({ id: 'TE-50321', ...entry });
  });
});

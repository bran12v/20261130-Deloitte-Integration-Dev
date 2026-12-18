import { provideHttpClient } from '@angular/common/http';
// HttpTestingController: the fake API. provideHttpClientTesting: puts it behind HttpClient.
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
// Our test data: two engagements and one billing report.
import { engagements, report } from './engagement.fixtures';
import { EngagementService } from './engagement.service';
import { EngagementRow, NewTimeEntry } from './models';

describe('EngagementService', () => {
  // Both are filled in before every spec, by beforeEach below.
  let service: EngagementService;
  let http: HttpTestingController;

  // Before every spec: a tiny app whose HttpClient talks to the fake API.
  beforeEach(() => {
    TestBed.configureTestingModule({
      // REMEMBER: provideHttpClientTesting() goes after provideHttpClient(), or requests hit the network.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    // Ask the tiny app for the service, and for the fake API behind it.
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
    // The second engagement has no billing row, so it gets zero hours.
    expect(rows[1].hours).toBe(0);
  });

  it('fails when the billing report fails', () => {
    // 1. Call the method and subscribe. This time we listen for a failure.
    let failed = false;
    service.getDashboardRows().subscribe({ error: () => (failed = true) });

    // 2 and 3. The first answer is good. For the second, we are the API and we say 500.
    http.expectOne('/engagements').flush(engagements);
    http.expectOne('/reports/billing').flush(null, { status: 500, statusText: 'Server Error' });

    // 4. One bad answer is enough: the service reports a failure.
    expect(failed).toBe(true);
  });

  it('sends a new time entry as a POST', () => {
    // What the form hands to the service.
    const entry: NewTimeEntry = {
      consultantId: 'C-1027',
      engagementId: 'ENG-2207',
      date: '2026-11-16',
      hours: 7.5,
      billable: true,
      description: 'Data quality rules workshop',
    };

    // 1. Call the method and subscribe. The request is now waiting.
    service.logTime(entry).subscribe();

    // 2. Find the waiting request by its address.
    const request = http.expectOne('/time-entries');

    // 3. Answer it, as the API would: the same entry, with an id.
    request.flush({ id: 'TE-50321', ...entry });

    // 4. Check what the service sent: the method, and the body.
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(entry);
  });
});

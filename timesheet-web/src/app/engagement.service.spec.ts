import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { EngagementService } from "./engagement.service";
import { EngagementRow, NewTimeEntry } from "./models";
import { engagements, report } from './engagement.fixtures'


describe('EngagementService', () => {

    let service: EngagementService;
    let http: HttpTestingController;

    // before each spec: make a tiny app whose HTTP client talks to a fake api
    beforeEach(() => {
        TestBed.configureTestingModule({
            // giving the HTTP client test provider makes sure endpoints don't hit our network.
            providers: [provideHttpClient(), provideHttpClientTesting()]
        });
        // ask app for service and fake api
        service = TestBed.inject(EngagementService);
        http = TestBed.inject(HttpTestingController);
    });

    // after each spec: fail if a request is still waiting for an answer.
    afterEach(() => http.verify())

    it('joins the engagements with their hours', () => {
        // 1. Call the method and subscribe. Its two requests are now waiting.
        let rows: EngagementRow[] = [];
        service.getDashboardRows().subscribe((result) => (rows = result));

        // 2 and 3. Find each waiting request, and answer it with our test data.
        http.expectOne('/engagements').flush(engagements); // mock data
        http.expectOne('/reports/billing').flush(report);

        // 4. check what the service made of the two answers it received.
        expect(rows.length).toBe(2)
        expect(rows[0].hours).toBe(97.5);
        // the second engagement has no billing rows so it gets zero hours.
        expect(rows[1].hours).toBe(0);
    });

    it('fails when the billing report fails', () => {
        let failed = false;
        service.getDashboardRows().subscribe({ error: () => (failed = true) })

        http.expectOne('/engagements').flush(engagements); // success result
        http.expectOne('/reports/billing').flush(null, { status: 500, statusText: 'Server Error' }); // fail result

        expect(failed).toBe(true)
    });

    it('sends a new time entry as a POST', () => {
        // the object the form hands to the service.
        const entry: NewTimeEntry = {
            consultantId: 'C-1027',
            engagementId: 'ENG-2207',
            date: '2026-11-16',
            hours: 7.5,
            billable: true,
            description: 'Data quality rules workshop',
        };

        // 1. call the service method and subscribe.
        service.logTime(entry).subscribe();

        // 2. Find the waiting request by its URL.
        const request = http.expectOne('/time-entries');

        // 3. Answer the request, as the API would: same entry but now with an ID.
        request.flush({ id: 'TE-50321', ...entry });

        // 4. Check what the service sent: the method and the body.
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual(entry);
    });
});
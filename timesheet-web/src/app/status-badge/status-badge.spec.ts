import { TestBed } from "@angular/core/testing";
import { StatusBadge } from "./status-badge";

describe('StatusBadge', () => {
    // first component based test
    it('shows On hold for a messy spelling', async () => {
        // 1. create the badge, the fixture/testbed will create the component.
        const fixture = TestBed.createComponent(StatusBadge);

        // 2. hand the component its input, [status]="..."
        fixture.componentRef.setInput('status', 'On Hold');

        // 3. REMEMBER: wait until angular is finished drawning the page. Then read it.
        await fixture.whenStable();

        // 4. Read the page, make sure that the text is in the badge.
        expect(fixture.nativeElement.textContent).toContain('On hold');
    });

    // the same four steps, for a status that the badge doesnt know.
    it('shows Unknown on an unexpected status value', async () => {
        const fixture = TestBed.createComponent(StatusBadge);
        fixture.componentRef.setInput('status', 'pending approval');
        await fixture.whenStable();
        expect(fixture.nativeElement.textContent).toContain('Unknown');
    });
});
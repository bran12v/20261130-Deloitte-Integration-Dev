# Legacy Event Sales Export: Handoff Note

From: Event Sales, Tidemark Conference Center
To: the engineer building Event Book

These four files are a full export of the spreadsheet-based tracker the event sales team has used for six years. The tracker had no validation, many people edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `clients.json` | 64 | Companies and associations that book events with us |
| `planners.json` | 283 | The people at those clients who plan each event |
| `bookings.json` | 207 | Events, from first inquiry to completed or cancelled |
| `touchpoints.json` | 420 | Logged calls, emails, and site tours (only needed for the Touchpoints stretch goal) |

## What we know is wrong

The sales team reported these problems. The list is probably incomplete.

- Some clients were entered twice by different sales managers.
- People typed booking statuses however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some contract values were pasted from the banquet invoicing tool and include dollar signs and commas. A handful of contract values are negative, which should never happen.
- Some planners point at clients that were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`clientId`, `plannerId`, `annualEventBudget`, `eventDate`, and so on). Ids (`CLT-1001`, `PLN-2001`, `BKG-3001`, `TCH-40001`) are the tracker's own ids. Keep them, because people reference them in email threads and banquet event orders.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

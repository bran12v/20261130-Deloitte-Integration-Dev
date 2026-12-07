# Legacy Submissions Tracker Export: Handoff Note

From: Commercial Lines, Halverson Risk Advisors
To: the engineer building the new submissions tracking system

These four files are a full export of the spreadsheet-based tracker Commercial Lines has used for six years. The tracker had no validation, many people edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `businesses.json` | 64 | Businesses we place coverage for, or are trying to |
| `business-contacts.json` | 272 | People at those businesses |
| `submissions.json` | 203 | Submissions to insurers, one line of coverage each, from first submission to bound or declined |
| `touchpoints.json` | 420 | Logged calls, emails, and meetings (only needed for the Touchpoints stretch goal) |

## What we know is wrong

The brokers and their assistants reported these problems. The list is probably incomplete.

- Some businesses were entered twice by different producers.
- People typed status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some premiums were pasted from carrier quote letters and include dollar signs and commas. A handful of premiums are negative, which should never happen.
- Some business contacts point at businesses that were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`businessId`, `businessContactId`, `annualPayroll`, `effectiveDate`, and so on). Ids (`BUS-1001`, `BCT-2001`, `SUB-3001`, `TCH-40001`) are the tracker's own ids. Keep them, because people reference them in email threads with carriers.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

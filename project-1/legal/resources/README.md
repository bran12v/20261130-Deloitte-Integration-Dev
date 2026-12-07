# Legacy Intake Log Export: Handoff Note

From: Matter Intake, Whitcombe & Rowe LLP
To: the engineer building the new matter management system

These four files are a full export of the spreadsheet-based intake log the firm has used for six years. The log had no validation, many people edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `clients.json` | 64 | Companies the firm represents or has been asked to represent |
| `client-contacts.json` | 281 | People at those companies we take instructions from |
| `matters.json` | 194 | Legal matters, from first intake call to concluded or declined |
| `communications.json` | 420 | Logged calls, emails, and meetings (only needed for the Communications stretch goal) |

## What we know is wrong

The intake coordinators reported these problems. The list is probably incomplete.

- Some clients were opened twice by different intake coordinators.
- People typed status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some fee amounts were pasted from the billing system and include dollar signs and commas. A handful of amounts are negative, which should never happen.
- Some client contacts point at clients that were removed from the log years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`clientId`, `clientContactId`, `annualLegalSpend`, `targetCloseDate`, and so on). Ids (`CLI-1001`, `CCT-2001`, `MTR-3001`, `COM-40001`) are the log's own ids. Keep them, because attorneys reference them in email threads.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

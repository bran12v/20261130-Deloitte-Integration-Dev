# Legacy Grants Tracker Export: Handoff Note

From: Development Office, Riverside Community Partners
To: the engineer building Grant Tracker

These four files are a full export of the spreadsheet-based tracker the development office has used for six years. The tracker had no validation, many people edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `funders.json` | 64 | Foundations and government agencies that fund our programs, or might |
| `program-officers.json` | 284 | Program officers and grants staff at those funders |
| `applications.json` | 198 | Grant requests, from first draft to awarded or declined |
| `interactions.json` | 420 | Logged calls, emails, and meetings (only needed for the Interactions stretch goal) |

## What we know is wrong

The grant writers reported these problems. The list is probably incomplete.

- Some funders were entered twice by different grant writers.
- People typed application statuses however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some requested amounts were pasted from proposal budgets and include dollar signs and commas. A handful of amounts are negative, which should never happen.
- Some program officers point at funders that were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`funderId`, `programOfficerId`, `annualGivingBudget`, `decisionDate`, and so on). Ids (`FND-1001`, `PGO-2001`, `APP-3001`, `INT-40001`) are the tracker's own ids. Keep them, because people reference them in email threads and board reports.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

# Legacy Recruiting Export: Handoff Note

From: Recruiting Operations, Northlight Talent Partners
To: the engineer building Req Tracker

These four files are a full export of the spreadsheet-based tracker our recruiters have used for six years. The tracker had no validation, many people edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `clients.json` | 64 | Companies we recruit for, or hope to |
| `hiring-managers.json` | 301 | The managers at those companies who own each opening |
| `requisitions.json` | 200 | Open roles, from intake call to filled or closed |
| `touchpoints.json` | 420 | Logged calls, emails, and meetings with hiring managers (only needed for the Touchpoints stretch goal) |

## What we know is wrong

The recruiting team reported these problems. The list is probably incomplete.

- Some clients were entered twice by different recruiters.
- People typed status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some placement fees were pasted from the billing tool and include dollar signs and commas. A handful of fees are negative, which should never happen.
- Some hiring managers point at clients that were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`clientId`, `hiringManagerId`, `annualHiringBudget`, `targetStartDate`, and so on). Ids (`CLT-1001`, `HMG-2001`, `REQ-3001`, `TPT-40001`) are the tracker's own ids. Keep them, because recruiters and clients reference them in email threads.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

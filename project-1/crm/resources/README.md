# Legacy CRM Export: Handoff Note

From: Sales Operations, Tallyfield Software
To: the engineer building the new CRM

These four files are a full export of the spreadsheet-based tracker the sales team has used for six years. The tracker had no validation, many people edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `accounts.json` | 64 | Companies we sell to or partner with |
| `contacts.json` | 284 | People at those companies |
| `opportunities.json` | 199 | Deals, from first conversation to closed |
| `activities.json` | 420 | Logged calls, emails, and meetings (only needed for the Activities stretch goal) |

## What we know is wrong

The sales team reported these problems. The list is probably incomplete.

- Some companies were entered twice by different reps.
- People typed stage names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some deal amounts were pasted from an invoice tool and include dollar signs and commas. A handful of amounts are negative, which should never happen.
- Some contacts point at companies that were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`accountId`, `primaryContactId`, `annualRevenue`, `closeDate`, and so on). Ids (`ACC-1001`, `CON-2001`, `OPP-3001`, `ACT-40001`) are the tracker's own ids. Keep them, because people reference them in email threads.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

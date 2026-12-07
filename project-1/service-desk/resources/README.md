# Legacy Service Desk Export: Handoff Note

From: Service Desk Operations, Keystack Managed IT
To: the engineer building the new service desk system

These four files are a full export of the spreadsheet-based tracker the service desk has used for six years. The tracker had no validation, every technician on every shift edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `clients.json` | 64 | The offices we support, on a retainer or on call |
| `requesters.json` | 275 | People at those offices who ask us for help |
| `tickets.json` | 182 | Support tickets, from first report to resolved or cancelled |
| `ticket-interactions.json` | 420 | Logged phone calls, emails, and remote sessions (only needed for the Ticket Interactions stretch goal) |

## What we know is wrong

The technicians reported these problems. The list is probably incomplete.

- Some clients were entered twice by different technicians.
- People typed ticket status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some billable amounts were pasted from the invoicing tool and include dollar signs and commas. A handful of amounts are negative, which should never happen.
- Some requesters point at clients that left us and were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`clientId`, `requesterId`, `monthlyRetainer`, `billableAmount`, `dueDate`, and so on). Ids (`CLI-1001`, `REQ-2001`, `TKT-3001`, `TIX-40001`) are the tracker's own ids. Keep them, because clients quote ticket numbers in email threads and on the phone.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

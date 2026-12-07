# Legacy Maintenance Tracker Export: Handoff Note

From: Maintenance Operations, Stonegable Property Management
To: the engineer building the new maintenance system

These four files are a full export of the spreadsheet-based tracker the maintenance team has used for six years. The tracker had no validation, many site managers and technicians edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `properties.json` | 64 | Buildings we manage for their owners |
| `residents.json` | 280 | Residents and commercial tenant contacts at those buildings |
| `work-orders.json` | 192 | Repair and maintenance jobs, from first report to completed |
| `resident-logs.json` | 420 | Logged calls, emails, and visits with residents (only needed for the Resident logs stretch goal) |

## What we know is wrong

The site managers reported these problems. The list is probably incomplete.

- Some properties were entered twice by different site managers.
- Technicians typed status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some work order costs were pasted from vendor invoices and include dollar signs and commas. A handful of costs are negative, which should never happen.
- Some residents point at properties that were deleted from the tracker years ago, when we stopped managing them.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`propertyId`, `residentId`, `monthlyRentRoll`, `scheduledDate`, and so on). Ids (`PRP-1001`, `RES-2001`, `WO-3001`, `RLG-40001`) are the tracker's own ids. Keep them, because people reference them in email threads and vendor invoices.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

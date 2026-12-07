# Legacy Disputes Export: Handoff Note

From: Disputes Operations, Ledgerpoint Payments
To: the engineer building Dispute Desk

These four files are a full export of the spreadsheet-based tracker our disputes analysts have used for six years. The tracker had no validation, many people edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `merchants.json` | 64 | Merchants whose card payments we process |
| `merchant-contacts.json` | 295 | People at those merchants who answer for disputes |
| `disputes.json` | 186 | Chargebacks and retrieval requests, from opened to decided |
| `dispute-notes.json` | 420 | Logged calls, emails, and portal messages with merchant contacts (only needed for the Dispute Notes stretch goal) |

## What we know is wrong

The disputes team reported these problems. The list is probably incomplete.

- Some merchants were boarded twice by different analysts.
- People typed status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some disputed amounts were pasted from the card networks' portals and include dollar signs and commas. A handful of amounts are negative, which should never happen.
- Some merchant contacts point at merchants that were offboarded and deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`merchantId`, `merchantContactId`, `monthlyVolume`, `responseDueDate`, and so on). Ids (`MER-1001`, `MCT-2001`, `DSP-3001`, `DNT-40001`) are the tracker's own ids. Keep them, because analysts and merchants reference them in email threads.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

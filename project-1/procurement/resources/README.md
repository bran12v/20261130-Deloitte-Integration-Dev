# Legacy Purchasing Export: Handoff Note

From: Purchasing, Calloway Precision Components
To: the engineer building the new purchasing system

These four files are a full export of the spreadsheet-based tracker the purchasing team has used for six years. The tracker had no validation, many buyers edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `vendors.json` | 64 | Suppliers we buy from or are qualifying |
| `vendor-contacts.json` | 272 | Sales reps, account managers, and other people at those suppliers |
| `purchase-orders.json` | 199 | Purchase orders, from first draft to received or cancelled |
| `vendor-communications.json` | 420 | Logged calls, emails, and site visits (only needed for the Vendor Communications stretch goal) |

## What we know is wrong

The buyers reported these problems. The list is probably incomplete.

- Some vendors were entered twice by different buyers.
- People typed order status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some order totals were pasted from vendor quotes and include dollar signs and commas. A handful of totals are negative, which should never happen.
- Some vendor contacts point at vendors that were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`vendorId`, `vendorContactId`, `annualSpend`, `orderTotal`, `expectedDate`, and so on). Ids (`VND-1001`, `VCT-2001`, `PO-3001`, `VCM-40001`) are the tracker's own ids. Keep them, because people reference them in email threads and on packing slips.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

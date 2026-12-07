# Legacy Load Tracker Export: Handoff Note

From: Carrier Operations, Crosswind Freight Brokerage
To: the engineer building the new shipment tracking system

These four files are a full export of the spreadsheet-based tracker the carrier operations team has used for six years. The tracker had no validation, many dispatchers and account reps edited it, and it was "fixed" by hand more than once. Expect problems. Nothing here has been cleaned.

| File | Records | What it holds |
|------|---------|---------------|
| `shippers.json` | 64 | Companies whose freight we move |
| `shipping-contacts.json` | 275 | People at those companies who tender loads and sign for deliveries |
| `shipments.json` | 182 | Loads, from booking to delivered |
| `shipment-updates.json` | 420 | Logged calls, emails, and driver check calls (only needed for the Shipment updates stretch goal) |

## What we know is wrong

The dispatch team reported these problems. The list is probably incomplete.

- Some shippers were entered twice by different reps.
- Dispatchers typed status names however they liked.
- Dates were entered from different laptops with different regional settings.
- Phone numbers are in every format imaginable, and a few have extensions or no area code.
- Some freight charges were pasted from rate confirmations and include dollar signs and commas. A handful of charges are negative, which should never happen.
- Some shipping contacts point at shippers that were deleted from the tracker years ago.
- Some rows are missing information that should have been required.
- Email addresses were typed in all sorts of case, sometimes with stray spaces.

## Field names

Field names in the export already match the names the new API uses (`shipperId`, `shippingContactId`, `annualFreightSpend`, `deliveryDate`, and so on). Ids (`SHP-1001`, `SCT-2001`, `LD-3001`, `UPD-40001`) are the tracker's own ids. Keep them, because people reference them in email threads and on bills of lading.

## Do not edit these files

Copy them into your project's `api/data/` folder and leave the copies unchanged. Your import code has to handle the problems. Fixing the files by hand would hide the problems, and the next export would bring them all back.

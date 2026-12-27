# SmallStar Reports

A responsive Armenian dashboard for sales, receipts, stock, purchasing and cash movements. The default shop is fictional. Run a static HTTP server in this directory to preview it. Run `node test.mjs` to check dates, joins and totals.

## View a report

- Use the sidebar to select a report. Press / to find one. Search product names in Armenian or Latin letters, for example `panir`.
- Choose a date range, sort columns, and select receipt numbers, products, days or months for details. Inventory and price reports show the latest snapshot.
- Download the filtered table as CSV or use the print button for PDF. The overview exports daily totals. Very large tables can be exported as CSV.
- Open a private `.ssrep` snapshot with **Բացել ֆայլը**. The browser processes it locally. Closing the tab discards the in-memory dataset. Keep downloaded files private.
- A paired device can use an owner's private QR code to read encrypted updates. The private link grants read access. Keep it out of chats, repositories and shared bookmarks. The viewer removes its fragment and keeps connection details in memory for this visit. Use the QR code again to reconnect.

## Reading the numbers

Sales use signed receipt totals. Average receipt uses only positive receipts. Returns show negative receipt totals. Product totals use quantities and line prices before receipt rounding. Gross profit uses recorded line costs. A terminal flag is a payment-method estimate. Fiscal and VAT flags describe recorded fields. The dashboard cannot confirm fiscal device acceptance or calculate tax owed from flags alone.

The source check lists empty or unavailable records. Native print forms, hardware actions and accounting exports remain in the desktop software. Live updates replace the most recent three calendar days and refresh the catalog and stock. Older corrections arrive with the next full synchronization. The viewer displays the last snapshot date when a connection is unavailable.

## Privacy

Only viewer code, local fonts and synthetic examples belong in this repository. Never commit shop data, access links, QR codes, activation files or keys. No external analytics or third-party scripts are loaded. The default dashboard uses no report service. Live mode requires a paired connection to an authenticated relay.

Noto Sans Armenian is distributed under the SIL Open Font License. See FONT-LICENSE.txt.

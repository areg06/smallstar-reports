# SmallStar Reports

A responsive Armenian dashboard for sales, receipts, stock, purchasing and cash movements. The public page starts with connection instructions and displays no shop data. Run a static HTTP server in this directory to preview it. Run `node test.mjs` to check dates, joins and totals.

## Connect

- On the owner’s Mac, SmallStar Reports opens the same private online data as a paired phone. If the service is unavailable on startup, it can open the dated Mac snapshot. Click the status badge for the local copy, or choose **Միացնել** to pair a phone. Select **Բացել առցանց** to open the private online reports, or scan the personal QR code with your phone’s camera.
- To use a saved report, choose **Բացել ֆայլը** and open the private `.ssrep` file. The browser reads it on your device. Keep these files private.
- **Դիտել օրինակը** opens a fictional shop. The example data loads only after you choose this option.
- Use the close button to leave a report and return to the connection page. An invalid link shows instructions for reconnecting.

## View a report

- Use the sidebar to select a report. Press / to find one. Search product names in Armenian or Latin letters, for example `panir`.
- Choose a date range, sort columns, and select receipt numbers, products, days or months for details. Inventory and price reports show the latest snapshot.
- Download the filtered table as CSV or use the print button for PDF. The overview exports daily totals. Very large tables can be exported as CSV.
- A paired device can use an owner's private QR code to read encrypted updates. The private link grants read access. Keep it out of chats, repositories and shared bookmarks. The viewer removes its fragment and keeps connection details in memory for this visit. Use the QR code again to reconnect.

## Reading the numbers

Sales use signed receipt totals. Average receipt uses only positive receipts. Returns show negative receipt totals. Product totals use quantities and line prices before receipt rounding. Gross profit uses recorded line costs. A terminal flag is a payment-method estimate. Fiscal and VAT flags describe recorded fields. The dashboard cannot confirm fiscal device acceptance or calculate tax owed from flags alone.

The source check lists empty or unavailable records. Native print forms, hardware actions and accounting exports remain in the desktop software. The register reads the active signed-in Manager or checkout session. Live updates replace at least three calendar days and refresh the catalog and stock. The checkout retains the last Manager receiving records. Open Manager to refresh those records and rebuild history. Older corrections arrive with the next full synchronization. The viewer distinguishes a saved local copy from online reports, shows the snapshot time in Yerevan, and lists the selected date range. A warning appears when online updates are unavailable.

## Privacy

Only viewer code, local fonts and synthetic examples belong in this repository. Never commit shop data, access links, QR codes, activation files or keys. No external analytics or third-party scripts are loaded. The default dashboard uses no report service. Live mode requires a paired connection to an authenticated relay.

Noto Sans Armenian is distributed under the SIL Open Font License. See FONT-LICENSE.txt.

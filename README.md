# SmallStar Reports

A responsive Armenian dashboard for sales, receipts, stock, purchasing and cash movements. One share link opens the latest online reports on a fresh browser. No account, file selection or QR scan is required. The bare public address contains no shop data. Run a static HTTP server in this directory to preview it. Run `node test.mjs` to check dates, joins and totals.

## Connect

- On the Mac, open SmallStar Reports and choose **Կիսվել** → **Պատճենել հղումը** to copy the complete link. **Բացել առցանց** opens the same reports in your browser. The optional QR code opens them on a phone. If the service is unavailable, the viewer shows a connection warning. A saved offline copy is available only when you explicitly select it. **Թարմացնել** returns to the online reports.
- To use a saved report, choose **Բացել ֆայլը** and open the private `.ssrep` file. The browser reads it on your device. Keep these files private.
- **Դիտել օրինակը** opens a fictional shop. The example data loads only after you choose this option.
- Reload the shared link to open the reports again. The SmallStar Online desktop shortcut remembers access in this browser after a successful connection. The bare Pages address then opens the online dashboard on this browser. Shared links do not enable this feature on other devices. The close button clears the dashboard, the remembered connection and the link from the current address. It does not revoke links already shared.

## View a report

- Use the sidebar to select a report. Press / to find one. Search product names in Armenian or Latin letters, for example `panir`.
- Choose a date range, sort columns, and select receipt numbers, products, days or months for details. Inventory and price reports show the latest snapshot.
- Download the filtered table as CSV or use the print button for PDF. The overview exports daily totals. Very large tables can be exported as CSV.
- While the page is visible, it checks for changes every ten minutes. **Թարմացնել** checks immediately for the latest upload. After time in the background, the page checks on return if due.

## Reading the numbers

Sales use signed receipt totals. Average receipt uses only positive receipts. Returns show negative receipt totals. Product totals use quantities and line prices before receipt rounding. Gross profit uses recorded line costs. A terminal flag is a payment-method estimate. Fiscal and VAT flags describe recorded fields. The dashboard cannot confirm fiscal device acceptance or calculate tax owed from flags alone.

The source check lists empty or unavailable records. Native print forms, hardware actions and accounting exports remain in the desktop software. The register reads the active signed-in Manager or checkout session. Live updates replace at least three calendar days and refresh the catalog and stock. The checkout retains the last Manager receiving records. Open Manager to refresh those records and rebuild history. Older corrections arrive with the next full synchronization. The viewer distinguishes a saved local copy from online reports, shows the snapshot time in Yerevan, and lists the selected date range. A warning appears when online updates are unavailable.

## Privacy

Only viewer code, local fonts and synthetic examples belong in this repository. Never commit shop data, access links, QR codes, activation files or keys. No external analytics or third-party scripts are loaded. Anyone with the full link can view and export all the reports. This link uses a separate read-only grant that can be revoked without changing the register or owner connection. Share it only with intended readers. The fragment stays in the address for copying and reloading, so browser history and bookmarks can retain it. The viewer sends no fragment to the static host and stores no keys in local or session storage. On the desktop shortcut only, the browser uses IndexedDB to remember the encrypted read link and a non-exportable key. Anyone using this browser profile can reopen the reports. An authenticated service serves encrypted updates. The link cannot upload changes.

Noto Sans Armenian is distributed under the SIL Open Font License. See FONT-LICENSE.txt.

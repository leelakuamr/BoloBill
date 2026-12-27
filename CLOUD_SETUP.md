# Barber and Cafe cloud update

## Install on Windows
1. Stop Vite and the local server. Extract the download to a temporary folder outside your Git project. From your existing BoloBill root run `node "<extracted folder>\install.mjs"`. Files must match the source version or the updated version. The installer makes a backup next to the project and leaves environment files untouched. The BoloBill subfolder also contains the complete source.
2. Run `npm.cmd test`, `npm.cmd --prefix frontend run lint`, and `npm.cmd --prefix frontend run build`. The existing dependencies suffice. A fresh checkout requires `npm.cmd ci`, `npm.cmd --prefix frontend ci` and the environment values documented in README.
3. If the three previous SQL migrations are installed, run **only** database/004_business_cloud.sql in the intended Supabase project's SQL Editor. Run the whole file once. On a new database follow the README order. The installer never connects to Supabase.
4. Deploy the frontend after applying the migration. Stop all older app sessions before switching. Use HTTPS and the same browser profile and exact URL that contains your old records. Localhost and Vercel do not share browser storage. No new API keys are needed.
5. Open each Barber or Cafe shop from the main device first. Check the counts and choose Import to cloud. If that shop is already populated, no import is offered. There is no automatic merge for histories on different devices. Preserve those copies for reconciliation. Import includes customer information, so use the correct owner and business. Do not clear browser data until verified.
6. Compare Sales, customers, rewards, outstanding credit and inventory against your original records. Sign in on a second device and check again. For a trial use a test shop, since saved bills and inventory changes are real.

## What syncs
- Barber services, billed staff and edited prices.
- Cafe menu, recipes, ingredients, stock movements, table records and orders.
- Both businesses' sales receipts, customer records, loyalty settings, loyalty history and Khata payments.
- Kirana retains the existing schema, scanner and checkout. No new appointment, queue or payment processing features are included.

## Coordination and limits
The existing login and shop ownership select the cloud shop. The new owner-scoped bb_business_state table stores one JSONB record per shop. A checkout sends the affected collections together. The database locks the shop, verifies the owner, business, revision and basic record constraints, and protects existing bill, repayment and movement history. Business calculations, recipe quantities and reward rules still run on the client. This version reads full shop snapshots and rewrites changed collections, so large histories need load testing and eventually pagination or normalized tables.

Each page reads the latest snapshot on entry. Focus and a 20-second check detect updates. Dashboard refreshes automatically. Other pages prompt to reload so edits stay visible. If a write fails or another device commits first, copy any draft details and reload. Check Sales before re-entering an order. There is no offline write queue. Voice uses the same save action and waits for acknowledgement. Barber and Cafe voice remain turn-based.

## Rollback
Before further edits, restore the matching files from the backup and remove only new paths listed in its new-files.txt. Do not delete cloud records. Older versions cannot read new cloud sales. Reconcile any new transactions before resuming billing on older code.

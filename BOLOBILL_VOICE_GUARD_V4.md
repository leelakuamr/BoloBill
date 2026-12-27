# BoloBill voice agent v4 — product grounding and analytics
Apply after BoloBill-Voice-Brain-v3.zip. Only changed voice/interpretation files are included. No SQL migration, secrets, manual billing, account, customer or inventory database files are changed.

The Sarvam pretrained conversation model still analyzes natural utterances. Its proposed product, quantity and unit must independently match the actual recognized utterance or a clearly established contextual reference. Where local parsing confirms a complete request, an incorrect model prediction cannot override it. An absent or ambiguous product must not be replaced by a different catalog item. For example, if the transcript says “టూ కేజీస్ కారం” and there is no matching chilli powder in the catalogue, the agent does not add dal or tea powder. If chilli powder is present under one of the recognized aliases, it can be added at its genuine shop price. Uncertain products or quantities receive targeted clarification. Final checkout and stock validation are unchanged.

Analytics includes recorded sales (today, last 7 calendar days, all time), today's average bill, highest item-line revenue product, recorded payment-method sales, product/customer counts, low-stock counts, estimated retail stock value, available coupon count, and Khata outstanding. It does not infer net profit or unrecorded expenses, or verify settlement of a payment.

## Install
Stop both terminals with Ctrl+C. Save ZIP in Downloads. In the existing BoloBill project PowerShell:
```powershell
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\BoloBill-Voice-Guard-v4.zip" -DestinationPath . -Force
```
Then run tests and build:
```powershell
node --test frontend/src/shopAgent.test.mjs frontend/src/naturalIntent.test.mjs frontend/src/productGrounding.test.mjs shopAssist.test.cjs
npm.cmd --prefix frontend run build
node server.js --local
```
In a new terminal:
```powershell
$env:VITE_API_URL="http://127.0.0.1:3000"; npm.cmd --prefix frontend run dev -- --port 5173 --strictPort
```
Test on a disposable Kirana shop: first say two kilograms of an item that does NOT exist. Verify that the draft remains unchanged. Then order a real item, ask stock and price, and ask today's sales or average bill. Confirm a test sale only after reviewing the exact receipt.

## Verification
36 automated conversation, grounding, analytics and mocked-model tests passed. These include the supplied live failure (missing chilli powder and attempted wrong dal/tea additions), wrong quantity, wrong product in a price question, and contextual reference. This revision's actual Vite build, live Sarvam microphone and Supabase save have not been tested here. Your previous direct Sarvam model health test succeeded, but that does not prove all live voice paths. The guard deliberately prefers a short question to an unverified item. No claim of universal speech accuracy or net-profit support.

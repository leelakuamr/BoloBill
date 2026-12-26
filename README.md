# BoloBill AI

**Voice billing for small shops in India** · Sarvam Year-End Hackathon · Solo project by Leela Kumar Eedupuganti

A shopkeeper sells 100 grams of sugar but quotes the price per kilogram. BoloBill turns that spoken order into an editable bill, converts the units and shows the total before the shopkeeper saves it.

## Try a two-item bill

Open **Kirana → New Bill**. Paste this line into **Transcript** to try the calculation without a microphone or API key. To try speech recognition, follow the local setup below and record the same order.

> 100 grams sugar, 1 kg ₹65, 500 ml oil, 1 L ₹260.

| Item | Quantity | Shopkeeper's rate | Calculation | Bill amount |
|---|---:|---:|---:|---:|
| Sugar | 100 g | ₹65/kg | 0.1 × ₹65 = ₹6.50 | ₹7 |
| Oil | 500 ml | ₹260/L | 0.5 × ₹260 = ₹130 | ₹130 |
| **Total before rewards** | | | | **₹137** |

The grocery calculator rounds each line separately. After conversion to paise, a remainder of 0–10 paise rounds down and 11–99 paise rounds up. For example, ₹6.10 becomes ₹6 and ₹6.11 becomes ₹7.

1. Check the item names, quantities, units and prices. Edit or remove any incorrect line.
2. Select **Add All to Bill** or review items individually. Check that **Current Bill** shows both items and ₹137 before rewards.
3. Choose a payment method and select **Confirm & Save Bill**. Open **Sales** to view the receipt, print it, save a PDF or share it through WhatsApp.

The transcript subtotal is a preview. Saving the bill is a separate action. Stock deductions require a linked inventory item.

## Where Sarvam AI fits

| Integration | What it does |
|---|---|
| [Saaras speech-to-text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | The browser records a short clip. Express forwards the audio to Sarvam using `saaras:v4` in transcription mode and returns the transcript. |
| [Sarvam Translate](https://docs.sarvam.ai/) | The translation script uses `sarvam-translate:v1` to prepare UI labels. React loads the saved language files when the user switches languages. |

BoloBill parses the transcript, matches products, converts quantities and calculates line totals in the browser. The owner can override a price for an individual sale.

**UI languages** include English and ten Indian languages — Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. Translation coverage varies. The language selector describes UI coverage, not tested voice accuracy in every language.

## Business workspaces

| Workspace | Workflows in the prototype |
|---|---|
| Kirana | Retail and wholesale rates, product inventory, loose quantities and customer credit records (Khata) |
| Barber shop | Custom service names, prices, durations and service billing |
| Café | Menu management, tables, orders and inventory |

Sales history, customer records, loyalty stars and receipts support repeat visits. Payment methods are recorded manually. WhatsApp sharing is initiated by the shopkeeper.

## Demo status

- The React frontend runs on Vercel. The Express backend runs on Render. [Check backend health](https://bolobill-backend.onrender.com/health).
- Local speech billing works with a server-side Sarvam key. The hosted route requires a verified owner session. Connecting the frontend to Supabase Auth and migrating shop records to a cloud database are pending.
- Shop records currently use browser local storage. Use sample data and disposable demo credentials. Clearing site data can erase records, and records do not sync across devices.

## Run locally

Use Node.js 24, npm and Git. Run the following in PowerShell.

### 1. Get the project

```powershell
git clone https://github.com/leelakuamr/BoloBill.git
cd BoloBill
npm ci
```

### 2. Start the API

For microphone input, create a private `.env` file next to `server.js`. Obtain your key from [Sarvam](https://indus.sarvam.ai/). Speech requests can consume credits.

```dotenv
SARVAM_API_KEY=replace_with_your_own_key
```

Keep the key out of Git, screenshots and all frontend variables. You can skip the key for a typed transcript.

```powershell
node server.js --local
```

Check [local health](http://127.0.0.1:3000/health) for `{"ok":true}`. Local mode skips account verification and binds to the laptop's loopback interface. Use it only on a trusted development machine.

### 3. Start the frontend

Open a second terminal in the repository root. Keep the first terminal running.

```powershell
cd frontend
npm ci
$env:VITE_API_URL = "http://127.0.0.1:3000"
npm run dev -- --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173), set up a demo shop and try the example above. Allow microphone access for recording.

## Verification

From the repository root, run these checks.

```powershell
node --test server.test.js
cd frontend
node translate.mjs --check
npm run build
```

The seven backend tests use mocked services. They cover health and CORS, authorization, missing configuration, audio validation, request limits and local mode. The locale check reports missing labels without translating them.

| Manual test | Expected result |
|---|---|
| Type the two-item example | ₹7 + ₹130 = ₹137 before rewards |
| Change sugar to ₹60/kg | 100 g costs ₹6 and the two-item total becomes ₹136 |
| Add a linked product beyond its available stock | The app blocks the excess quantity |
| Save and refresh in the same browser | The receipt remains in Sales |

## Deployment notes

| Service | Root | Build | Start or output |
|---|---|---|---|
| Render · Express | Repository root | `npm ci` | `node server.js` |
| Vercel · Vite | `frontend` | `npm run build` | `dist` |

For hosted voice access, configure `FRONTEND_ORIGIN`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `VOICE_OWNER_ID` on Render. The frontend must send a Supabase access token as a Bearer token to `POST /api/transcribe`. Verify owner access before setting `SARVAM_API_KEY` on Render. Never deploy with `--local`.

A successful health check confirms the server is reachable. A request without a token should return HTTP 401. Neither check verifies a complete online speech transaction.

## Next field tests

Test Telugu–English orders with background noise and overlapping speakers, compare the bill against a shopkeeper's calculation and check corrections before saving. Voice-based confirmation and automatic WhatsApp notifications are planned features.

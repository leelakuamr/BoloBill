# BoloBill AI

**Voice billing for Indian kirana shops** · Sarvam Year-End Hackathon · Solo project by Leela Kumar Eedupuganti

[Open BoloBill](https://bolobill-frontend-sand.vercel.app/) · [Backend health](https://bolobill-backend.onrender.com/health) · [Local setup](#run-locally)

A shopkeeper can say an order in Telugu or English, correct a quantity, remove an item and hear the total before saving the sale. BoloBill looks up the shop’s prices, checks stock and records the confirmed bill. The owner can also type or edit items on screen.

## Try a voice bill

Sign in with an authorized test owner and choose a Kirana test shop. Add Sugar and Rice with stock in kilograms. For this example, set Sugar to ₹65/kg and Rice to ₹60/kg. Open **Billing → New Bill**, choose Cash and Telugu, then tap **మాట్లాడుతూ బిల్లు చేయండి** (**Start conversation**) once. Allow microphone access and wait for the listening prompt before each turn.

| Say in Telugu | English equivalent | Expected result |
|---|---|---|
| ఒక కిలో చక్కెర | One kg sugar | ₹65 |
| రెండు కిలోల బియ్యం | Two kg rice | ₹185 |
| చక్కెర రెండు కిలోలకు మార్చు | Change sugar to two kg | ₹250 |
| బియ్యం తీసేయి | Remove rice | ₹130 |
| చాలు | Done | Hear the total and payment method |
| సరే | Yes | Confirm the sale after the save question |

“సరే” during item entry keeps the conversation open. Only confirm after checking the final amount. **Saving changes the shop’s records.** Check **Sales** for the receipt and **Inventory** for the stock deduction. If playback or the connection stops, check Sales before retrying.

For a loose-quantity test, use 100 g of sugar at ₹65/kg and 500 ml of oil at ₹260/L. The sugar line rounds from ₹6.50 to ₹7 and the oil costs ₹130. The expected total before rewards is **₹137**.

## What works today

| Area | Workflow |
|---|---|
| Owner access | Supabase authentication, shop registration and selection, browser navigation and row-level security policies |
| Kirana inventory | Product catalog, retail and wholesale pricing, quantity conversion, stock checks and stock updates on sale |
| Billing | Voice or typed input, editable lines, spoken review, confirmation, sales history and receipts |
| Customers | Cloud customer records, loyalty stars, reward eligibility, credit limits and Khata repayments |
| Payments | Cash, UPI, Card and Credit are recorded manually. The app does not verify settlement. |
| Receipts | Print, save a PDF or initiate WhatsApp sharing from the receipt |

Kirana is the focus of the cloud billing workflow. Barber and Cafe use [shop-scoped cloud records](CLOUD_SETUP.md); see [Human Voice 3.0](BOLOBILL_HUMAN_VOICE_3.md). The interface includes English, Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. Translation coverage varies. **Continuous conversation is available in Telugu and English.**

## How voice billing works

1. The React frontend records the shopkeeper’s speech. Express sends the clip to [Sarvam Saaras](https://docs.sarvam.ai/) through `POST /api/transcribe` using `saaras:v4`.
2. The app matches products, converts units, checks quantities and calculates amounts from shop data. In conversation mode, say the item and quantity without dictating a price.
3. Express uses Sarvam Bulbul (`bulbul:v3`) through `POST /api/bill-speech` to read back the order and ask for confirmation.
4. The confirmed Kirana sale updates Supabase. The owner can review the receipt in Sales.

Sarvam Translate helps prepare the saved interface labels. The regular web conversation uses the app’s own turn handling and speech endpoints.

### Private Sarvam Voice Agent test

The separate [Sarvam Voice Agent](https://docs.sarvam.ai/voice-agents/build/tools/https-tool) integration is in progress. The private owner panel can open a ten-minute session for one test call. The backend routes passed local checks with simulated data. The dashboard product lookup has been configured, but a live response from the test shop still needs verification.

| Agent tool | POST endpoint | Purpose |
|---|---|---|
| `lookup_product` | `/api/voice/products` | Return a matched product, unit price, unit and stock status |
| `calculate_total` | `/api/voice/totals` | Recalculate the subtotal, discount and total |
| `check_loyalty` | `/api/voice/loyalty` | Check a test customer’s reward eligibility |
| `save_bill` | `/api/voice/bills` | Request owner approval and check the saved bill ID |

Use a private draft and sample data. Start with writes disabled. The agent tools require a secure Bearer credential, a temporary `X-Bolo-Session` and the current call’s `X-Interaction-Id`. Keep the owner tab open. A pending approval is not a completed sale. Only report a save after receiving `saved` and a bill ID.

## Run locally

Use Node.js 24, npm, Git and a development Supabase project. Run these commands in PowerShell.

```powershell
git clone https://github.com/leelakuamr/BoloBill.git
cd BoloBill
npm.cmd ci
npm.cmd --prefix frontend ci
```

### 1. Prepare Supabase

For a **fresh test project**, run the SQL files in order in the [Supabase SQL Editor](https://supabase.com/dashboard). Check existing migrations before applying changes to an existing database.

1. [Owner and shop schema](database/BoloBill-01.sql)
2. [Kirana inventory and sales](database/002_kirana.sql)
3. [Customers, rewards and Khata](database/003_customers.sql)
4. [Barber and Cafe cloud records](database/004_business_cloud.sql)

### 2. Configure the application

Create `frontend/.env.local` with the public client settings for that project.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
VITE_API_URL=http://127.0.0.1:3000
```

Create `.env` next to `server.js` for local speech requests.

```dotenv
SARVAM_API_KEY=YOUR_SERVER_SIDE_KEY
```

Keep both files out of Git. Never put a server secret in a Vite variable. Speech requests may consume API credits.

### 3. Start both servers

In the first terminal at the repository root, run the local API on loopback. Local mode bypasses the hosted speech authorization check. Use it only on a trusted development computer.

```powershell
node server.js --local
```

In a second terminal at the repository root, start Vite.

```powershell
npm.cmd --prefix frontend run dev -- --port 5173 --strictPort
```

Open [localhost:5173](http://localhost:5173), sign in and use a test shop. A local frontend can still write to the configured cloud database.

## Deployment and verification

| Service | Configuration |
|---|---|
| Vercel | Root `frontend`, build `npm run build`, output `dist`. Set both Supabase client variables and point `VITE_API_URL` to the HTTPS backend. |
| Render | Repository root, build `npm ci`, start `node server.js`. Set `FRONTEND_ORIGIN`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VOICE_OWNER_ID` and `SARVAM_API_KEY`. |
| Optional private agent | Configure `VOICE_TOOL_SECRET` on the backend and in the agent’s secure credential store. Keep `VOICE_TOOL_WRITES=false` for lookup tests. |

Hosted speech access is limited to the configured owner. Never deploy with `--local`.

```powershell
node --test server.test.js
npm.cmd --prefix frontend run build
```

**Day 3 field check** · On the deployed web app, the owner tested adding spoken items, hearing the reply, automatic listening and saving after confirmation. Next, verify the private agent with a product whose price differs from the demo price, then check totals and rewards before testing owner-approved saves.

## Human Voice 2.0 - Real-Time AI Assistant

BoloBill AI is designed to deliver a natural,
human-like voice experience for shop owners.

### Key Improvements

- Real-time voice streaming using Sarvam AI.
- Reduced speech endpoint waiting time from 1450ms to 1000ms.
- Improved multilingual and mixed-language understanding.
- Context-aware billing and quantity corrections.
- Reduced unnecessary clarification questions.
- Improved voice interruption handling.
- Voice-based stock and price enquiries.
- Faster local processing for recognized commands.
- Existing billing and inventory safety preserved.

### Technology Stack

- React + Vite
- Node.js + Express
- Supabase
- Sarvam AI
- WebSocket Streaming
- Vercel + Render

### Development Status

- Human Voice 2.0 installed successfully.
- Frontend production build passed.
- Real-world voice performance testing ongoing.

### Project Vision

Make digital billing as simple and natural as
speaking to another human.


## AI Bill Scanner (beta)
Scan a JPEG, PNG or PDF shopping list in Kirana Billing. Sarvam Document AI reads the list and Sarvam LLM proposes product names, quantities and units. Prices and stock come from the selected shop, not the model. Review every row before adding to the normal bill. Existing payment and save flow remains unchanged. Uses the existing authorized voice owner and SARVAM_API_KEY. Live OCR accuracy and deployment still require testing.

## Guest Mode (hackathon showcase)

Select **Continue as Guest** without creating an account. Explore the sample Kirana dashboard, products, customers, manual and voice billing, receipts, sales and AI Business Assistant. The 30 products and three fictional customers are isolated in memory, and demo sales cannot change live shop records. Reset or exit to discard changes. Guest scanner and privileged services are unavailable.

To allow limited guest voice, set `GUEST_VOICE_ENABLED=1` on Render. See [Guest Mode setup and testing](GUEST_MODE.md) for limits and deployment checks.

## First-visit voice onboarding and enhanced voice
The first visit offers a language picker in all 11 supported languages. Generate the public welcome audio clips once using `node generate-welcome.mjs` and the existing backend Sarvam API key. Set `BOLO_TTS_MODEL=bulbul:v4-flash` on Render to opt into the new conversational voice personas; v3 remains the rollback/default. See [Welcome and voice setup](WELCOME_VOICE.md).

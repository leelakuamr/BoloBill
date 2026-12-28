# BoloBill AI — Speak. Calculate. Verify. Bill.

**A multilingual, voice-first billing and business assistant for Indian small businesses.**

Built by **Leela Kumar Eedupuganti**, a solo participant in the **Sarvam Year-End Hackathon**.

[Live application](https://bolobill-frontend-sand.vercel.app/) · [GitHub repository](https://github.com/leelakuamr/BoloBill) · [Backend health](https://bolobill-backend.onrender.com/health) · [Quick demo](#quick-demo-for-judges) · [Local setup](#local-setup)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![Supabase](https://img.shields.io/badge/Database-Supabase-3FCF8E?logo=supabase&logoColor=white)
![Sarvam AI](https://img.shields.io/badge/Voice%20%26%20Language-Sarvam%20AI-6554C0)
![Businesses](https://img.shields.io/badge/Businesses-3-087F5B)
![Languages](https://img.shields.io/badge/UI%20Languages-11-087F5B)

---

## Table of contents

- [Problem statement](#problem-statement)
- [Our solution](#our-solution)
- [Quick demo for judges](#quick-demo-for-judges)
- [Features](#features)
- [How it works](#how-it-works)
- [Sarvam AI integration](#sarvam-ai-integration)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Local setup](#local-setup)
- [Deployment](#deployment)
- [Testing and verification](#testing-and-verification)
- [Security and data privacy](#security-and-data-privacy)
- [Development journey](#development-journey)
- [Known limitations and roadmap](#known-limitations-and-roadmap)

## Problem statement

Small kirana stores, barber shops and cafes often rely on calculators, handwritten lists, registers and manually entered bills. A shop owner may need to serve several customers while calculating loose quantities, finding prices, updating stock and recording credit. Conventional point-of-sale software can add friction when the operator must type every item, navigate many screens or work in an unfamiliar language.

BoloBill AI asks: **What if running a shop could be as simple as speaking an order in your own language?**

## Our solution

BoloBill is a web-based billing and shop-management system that combines natural-language speech, an editable billing interface and shop-specific stored data.

- Speak multiple products, services or menu items in one turn.
- Match recognized items with the actual shop catalogue, calculate from the shop's prices and check available stock.
- Correct an order conversationally, listen to the amount, then confirm it.
- Record the sale, produce a receipt and update the relevant inventory and customer records.
- Ask the AI Business Assistant questions about existing business records.
- Let judges and new visitors try a separate sample shop without registering.

The goal is to reduce manual data entry, help owners use technology in their preferred language and preserve control of every financial transaction. The AI proposes interpretations; it does not invent prices or independently authorize a checkout.

## Quick demo for judges

**Live URL:** https://bolobill-frontend-sand.vercel.app/

### Try without signing up

1. Open the application on a microphone-capable browser.
2. On the first visit, choose a language or continue in English. The new welcome introduction uses prepared audio clips when available.
3. Select **Continue as Guest** to open the sample Kirana workspace. No account is required.
4. View the Dashboard, Products, Inventory or Customers. The sample workspace contains 30 fictional products, 3 fictional customers and 3 example bills.
5. Open **Voice Billing**, then start a conversation or choose **Live Voice**. Grant microphone permission when prompted.
6. Say: **"One kilo sugar and two kilos rice."**
7. Check the items and ask for the total. The supplied sample retail catalogue gives a total of **₹185** before any discount.
8. Say **"done"**, review the spoken total and payment method, then say **"yes"** only when asked to confirm the save.
9. Open Sales to inspect the demo receipt and Inventory to observe the demo stock deduction.
10. Open AI Assistant and ask **"How much sugar is in stock?"** or **"What are today's sales?"**
11. Use **Reset demo** to restore the sample records, or exit to sign in.

Guest sales are isolated from registered shops; closing or refreshing the guest workspace discards its session data. Guest voice depends on the server's configured API access and quota. Manual billing remains available if voice is unavailable.

### Example natural-language commands

| Spoken request | Expected behavior |
|---|---|
| "One kilo sugar and two kilos rice" | Add recognized items using the catalogue |
| "వెయ్యి గ్రాములు చక్కెర" | Interpret 1,000 grams as one kilogram |
| "ఆయిల్ రెండు లీటర్లు, కందిపప్పు ఒక కిలో" | Identify multiple named products and quantities |
| "Change sugar to two kilos" | Correct the existing quantity |
| "Remove rice" | Remove a matched item |
| "What is the price of sugar?" | Return a price without adding an item |
| "How much stock do we have?" | Answer from supported stock records |
| "Total" / "Done" | Review the bill, without silently saving it |
| "Yes" after the final save prompt | Confirm the sale |
| "Add two haircuts and one shaving" | Barber service billing |
| "Table four, two coffees and three samosas" | Cafe order with table context |

The actual product names, services, menu items and units must exist in the selected shop. Accents, noise and mixed-language utterances can affect recognition. Unknown products must not be substituted with unrelated catalogue items.

### Suggested short demo video

Record the live website with microphone audio: show first-visit language selection, open Guest Mode, make a spoken multi-item bill, correct a quantity, confirm the total, show the receipt and stock update, and ask one AI Business Assistant question. If guest speech is unavailable, test the registered voice workflow using a dedicated test shop. A recording should demonstrate the real application, not predicted results. Add the uploaded video link to this README once published.

## Features

### 1. Multi-business workspaces

| Feature | Kirana / Grocery | Barber / Salon | Cafe |
|---|:---:|:---:|:---:|
| Registered shop dashboard | ✓ | ✓ | ✓ |
| Manual billing | ✓ | ✓ | ✓ |
| Conversational AI voice billing | ✓ | ✓ | ✓ |
| Live speech streaming | ✓ | Turn-based | Turn-based |
| Shop-specific product/service/menu catalogue | Products | Services | Menu and recipes |
| Inventory | Product stock | — | Ingredient stock |
| Service / staff attribution | — | On billed services | — |
| Table and parcel context | — | — | ✓ |
| AI Bill Scanner | Owner-only beta | — | — |
| Customer records, loyalty and Khata | ✓ | ✓ | ✓ |
| Sales and receipts | ✓ | ✓ | ✓ |
| AI Business Assistant | ✓ | ✓ | ✓ |
| Cloud persistence | ✓ | ✓ | ✓ |
| Isolated guest demo | ✓ | — | — |
| Optional WhatsApp summary | ✓ | ✓ | ✓ |

Appointment scheduling, walk-in queue, dedicated staff-management pages, standalone reporting and expenses screens are not completed workflows. Some navigation items are placeholders.

### 2. Smart Kirana billing and stock

- Retail and wholesale prices, product aliases, units, editable quantities and rates.
- Weight and volume conversions such as kg to g and litres to ml.
- Line calculations from configured prices, with the existing whole-rupee rounding rule. The current manual code rounds up when the paise remainder is **greater than 10**.
- Example: 100 g sugar at ₹65/kg has a raw line value of ₹6.50, rounded to ₹7; 500 ml oil at ₹260/L costs ₹130. Total ₹137 before any reward.
- Check available stock during order entry and validate at checkout.
- Record only confirmed sales and show an itemized receipt. Payments are recorded as Cash, UPI, Card or Credit, not processed by a payment gateway.

### 3. Human Voice — conversational AI

- Normal microphone recording and automatic conversational turn-taking.
- Kirana Live Voice using WebSocket-based speech recognition.
- Multiple items in one utterance, contextual follow-up corrections, removals, units, price and stock questions.
- Flexible Telugu, English and mixed-language speech patterns, with additional language support.
- Local parsing for known commands and a Sarvam pretrained conversation model for flexible interpretation.
- Product grounding: AI proposals must agree with actual recognized items or established conversation context. Uncertain items or quantities trigger clarification, not a guessed sale.
- Spoken read-back and explicit confirmation of a final bill.
- Shared voice capture and business-specific order handlers for Barber and Cafe.
- Latest optional **Bulbul v4 Flash** voice profiles for natural speech; v3 remains the default until opted in.

The web assistant supports billing-domain conversations rather than an unrestricted general-purpose chatbot. Response latency and recognition accuracy depend on the connection, background noise, device, model access and language. It is not custom fine-tuning and does not promise perfect human-level understanding.

### 4. AI Bill Scanner — Kirana

Upload a JPEG, PNG or PDF shopping list (up to 5 MB) from the Scan & Bill workflow.

1. Sarvam Document AI extracts text from the uploaded document.
2. Sarvam's conversation model identifies product names, quantities and units.
3. The app matches the proposed rows against the actual shop catalogue.
4. The owner reviews and corrects the rows. The normal billing system computes prices.
5. Confirm the bill using the existing payment and save flow.

Scanner access is currently restricted to the configured voice owner. Guest, Barber and Cafe scanner access are not enabled. Real handwriting and OCR accuracy require testing; review all extracted rows.

### 5. Customers, rewards, Khata and receipts

- Customer lookup by mobile, purchase history and sales records.
- Loyalty visit tracking and coupons; the default Kirana program unlocks a ₹100 reward after 12 qualifying visits, usable on a later eligible bill of at least ₹2,000.
- Barber and Cafe defaults offer business-specific rewards; eligibility is controlled by the configured rules.
- Khata records credit purchases, outstanding balances and repayments.
- Printable and PDF receipts, manual WhatsApp sharing and optional consent-based automatic receipt summaries.
- Automatic WhatsApp sending requires a configured Meta sender, an approved template, the optional database migration and customer consent. API acceptance does not prove message delivery.

### 6. AI Business Assistant

Ask questions in a supported natural-language workflow. Answers are based on the currently selected shop's recorded data:

- Today's sales, recent sales and average bill.
- Product availability and low-stock items.
- Sales by items or recorded payment methods.
- Customer count and purchase history.
- Outstanding Khata and selected reward information.
- Open the billing workflow to make a new sale.

It does not infer net profit, unrecorded expenses or real bank/UPI settlement. Available answers vary by business and language.

### 7. Multilingual welcome and interface

The UI includes **English, Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia**.

The first-visit experience offers a language picker, a spoken prompt and a localized introduction explaining guest access, sign-in, billing and the AI assistant. With no interaction, English is selected after 20 seconds; selecting another language plays that language's introduction. The browser remembers completion and the selected language. Later visits do not repeat the welcome unless site data is cleared.

Welcome audio is generated once at build preparation using Sarvam, then served as static MP3 files. This avoids a new synthesis request for every site visitor. Browser autoplay policies may require a click. Audio generation and all language voices need verification before launch; UI availability does not imply equally reliable speech understanding in all 11 languages.

### 8. Authentication, shop isolation and cloud sync

- Supabase registration, sign-in, password recovery and multi-shop selection.
- Shop renaming without replacing the shop's identity.
- Owner-scoped data and row-level security policies (RLS).
- Kirana inventory, sales, customers, rewards and Khata in Supabase; Barber and Cafe use the business-cloud schema and revision checks.
- Earlier Barber/Cafe browser records can be imported into an empty cloud shop from the original browser. There is no automatic cross-device history merge.
- Separate, in-memory guest workspace, with no writes to real inventory or customer records.

## How it works

```mermaid
flowchart TD
    U["Shop owner or guest"] --> F["React and Vite frontend"]
    F --> M["Microphone / typed input / Kirana scan"]
    M --> B["Node.js and Express API"]
    B --> S["Sarvam Saaras v4 speech recognition"]
    B --> L["Sarvam conversation model / Document AI"]
    S --> V["Validated catalogue and order logic"]
    L --> V
    V --> C["Editable cart, verified prices, stock checks"]
    C --> T["Sarvam Bulbul spoken read-back"]
    T --> A{"Owner confirms save?"}
    A -->|"No / correction"| C
    A -->|"Yes, registered"| D["Supabase shop data"]
    A -->|"Yes, guest"| G["Isolated in-memory demo"]
    D --> R["Receipt, sales and stock"]
    G --> R
```

Manual input and recognized local commands can bypass the model when appropriate. Actual prices and totals are calculated by the application's billing logic, not supplied by the LLM. Speech and selected catalogue context are sent to the AI provider only as needed for the requested feature.

## Sarvam AI integration

BoloBill integrates multiple Sarvam capabilities in a single practical business workflow.

| Sarvam product | Purpose in BoloBill | Implementation |
|---|---|---|
| **Saaras v4** | Speech-to-text, Indian-language and code-mixed orders | [server.js](server.js), [liveVoice.cjs](liveVoice.cjs) |
| **Bulbul v3 / optional v4 Flash** | Natural spoken replies, bill confirmation and welcome clips | [billSpeech.cjs](billSpeech.cjs), [menuSpeech.cjs](menuSpeech.cjs), [ttsProfile.cjs](ttsProfile.cjs), [generate-welcome.mjs](generate-welcome.mjs) |
| **Sarvam 105B Conversations** | Structured interpretation of natural-language requests and OCR rows | [shopAssist.cjs](shopAssist.cjs), [menuAssist.cjs](menuAssist.cjs), [scanList.cjs](scanList.cjs) |
| **Document AI** | Extract text from shopping lists | [scanList.cjs](scanList.cjs) |
| **Sarvam Translate** | Prepare translation resources for the interface | [frontend/translate.mjs](frontend/translate.mjs) |
| **Voice Agents** (separate private integration) | Tool-calling experiment for real product lookup, totals, loyalty and owner-approved save | [voiceTools.cjs](voiceTools.cjs), [BOLOBILL_AGENT_UPDATE.md](BOLOBILL_AGENT_UPDATE.md) |

The registered and guest web voice billing features use BoloBill's own turn-handling pipeline with Sarvam speech and model APIs. The separate hosted Sarvam Voice Agent is a private test integration, not the same as web Live Voice. Its end-to-end live call verification is pending.

**Latest voice profile:** Set `BOLO_TTS_MODEL=bulbul:v4-flash` to enable conversational personas, including Aparna customer support for Hindi, Aparna companion for English and Pooja conversation for Telugu. Other languages use the configured profiles and require listening tests. Remove the variable or set `bulbul:v3` to roll back. See [WELCOME_VOICE.md](WELCOME_VOICE.md).

### Private Voice Agent tool routes

| Method | Route | Action |
|---|---|---|
| POST | `/api/voice-owner` | Owner-authorized session management |
| POST | `/api/voice/products` | Look up real catalogue products and stock |
| POST | `/api/voice/totals` | Recalculate a proposed order |
| POST | `/api/voice/loyalty` | Check reward eligibility |
| POST | `/api/voice/bills` | Request approval and check a saved bill |

These are intentionally private. Credentials are stored securely; the agent must supply its bearer credential, temporary session and current interaction identifier. Session duration is ten minutes. Start with writes disabled, use test data, and keep the owner tab open. Pending approval must never be reported as a successful sale.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, CSS, React Router, Lucide icons |
| Localization | i18next, react-i18next and saved translation resources |
| Visualization and receipts | Recharts, jsPDF, QR rendering |
| Backend | Node.js, Express, Helmet, rate limits, WebSocket |
| Database and authentication | Supabase (PostgreSQL, Auth, RLS, RPCs) |
| AI | Sarvam STT, TTS, LLM, Document AI, Translate; private Voice Agents experiment |
| Optional messaging | Meta WhatsApp Business Platform |
| Hosting | Vercel (frontend), Render (backend), Supabase (database) |
| Testing | Node.js test runner, deterministic and mocked-API tests, local/field checks |
| Version control | Git and GitHub |

## Project structure

```text
BoloBill/
├── README.md
├── package.json
├── server.js                  # Express API and authorization
├── liveVoice.cjs              # Live speech streaming
├── billSpeech.cjs             # Bill read-back
├── menuSpeech.cjs             # Barber and Cafe speech
├── ttsProfile.cjs             # v3 / v4 voice configuration
├── shopAssist.cjs             # Kirana language interpretation
├── menuAssist.cjs             # Services and menu interpretation
├── scanList.cjs               # Shopping-list OCR and extraction
├── voiceTools.cjs             # Private Voice Agent tools
├── guestAccess.cjs            # Temporary guest voice access
├── whatsapp.cjs               # Optional receipt summaries
├── generate-welcome.mjs        # Generate public welcome MP3s
├── database/
│   ├── BoloBill-01.sql
│   ├── 002_kirana.sql
│   ├── 003_customers.sql
│   ├── 004_business_cloud.sql
│   └── 005_whatsapp.sql
└── frontend/
    ├── package.json
    ├── public/
    │   └── welcome/           # Generated audio files
    └── src/
        ├── App.jsx
        ├── Billing.jsx
        ├── TalkBill.jsx
        ├── MenuVoice.jsx
        ├── ScanList.jsx
        ├── BusinessAssistant.jsx
        ├── WelcomeIntro.jsx
        ├── guestStore.mjs
        ├── businessStore.mjs
        ├── auth/
        ├── business/
        ├── barber/
        ├── cafe/
        ├── products/
        ├── inventory/
        ├── customers/
        ├── rewards/
        ├── khata/
        └── locales/
```

## Local setup

### Prerequisites

- Node.js **24 LTS** and npm (use a supported Node version compatible with the repository).
- Git.
- A Supabase project for registered-user testing.
- A Sarvam API key with access to the features you enable.
- A modern browser with microphone permissions; internet access for hosted services.

### Step 1 — Clone and install

Open a terminal. The commands below use PowerShell on Windows. On macOS/Linux replace `npm.cmd` with `npm`.

```powershell
git clone https://github.com/leelakuamr/BoloBill.git
cd BoloBill
npm.cmd ci
npm.cmd --prefix frontend ci
```

### Step 2 — Configure Supabase

Create a **development** project at [Supabase](https://supabase.com/dashboard). Open its SQL Editor and run the following files in order for a fresh project:

| Order | File | Purpose |
|---|---|---|
| 1 | [BoloBill-01.sql](database/BoloBill-01.sql) | Owners, shops, initial tables and RLS |
| 2 | [002_kirana.sql](database/002_kirana.sql) | Kirana inventory and sales |
| 3 | [003_customers.sql](database/003_customers.sql) | Customer, reward and Khata workflows |
| 4 | [004_business_cloud.sql](database/004_business_cloud.sql) | Barber and Cafe cloud persistence |
| 5 (optional) | [005_whatsapp.sql](database/005_whatsapp.sql) | WhatsApp receipt attempts |

For an existing database, back it up, inspect the applied migrations and apply only the missing steps. Do not recreate a live database to test the app.

Set the project's Auth Site URL and allowed redirect URLs for the actual frontend and password-reset workflow. For local development use `http://localhost:5173/` (or the exact loopback URL you use). For production use your Vercel frontend URL. Configure email confirmation and SMTP according to the requirements of your Supabase Auth project.

### Step 3 — Configure frontend environment

Create `frontend/.env.local`:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_API_URL=http://127.0.0.1:3000
```

Use only the public Supabase client key here. Never put a server-side API key or privileged database key in a `VITE_` variable.

### Step 4 — Configure backend environment

Create `.env` at the repository root, next to `server.js`:

```dotenv
SARVAM_API_KEY=YOUR_SARVAM_API_KEY
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
FRONTEND_ORIGIN=http://localhost:5173
VOICE_OWNER_ID=YOUR_SUPABASE_AUTH_USER_UUID
VOICE_ALLOW_ALL=1
GUEST_VOICE_ENABLED=1
BOLO_TTS_MODEL=bulbul:v4-flash
```

Replace placeholders with actual values. `VOICE_OWNER_ID` is the designated user's **Auth user ID**, not a shop ID. Register the owner first if necessary. Never share actual keys or commit environment files. The optional v4 flag requires provider access; delete it to use v3. To run only manual and guest UI flows, speech credentials can be left unconfigured.

### Step 5 — Prepare welcome audio

Run once at the root:

```powershell
node generate-welcome.mjs
```

This reads the local backend key and prepares 12 MP3 files (language prompt + 11 localized introductions) in `frontend/public/welcome/`. Existing valid clips are skipped; `--force` is for deliberate regeneration. The command may consume API credits but does not expose the key. If v4 access is unavailable, the welcome UI remains usable in text mode. Listen to all generated clips before publishing. Commit the generated public clips, not .env.

### Step 6 — Start the backend

In a first terminal, from the project root:

```powershell
node server.js --local
```

API health: http://127.0.0.1:3000/health

Local mode allows speech requests from the approved loopback development origin. **Do not deploy with `--local`.** A signed-in local frontend may still write to its configured Supabase database.

### Step 7 — Start the frontend

Open a second terminal, from the project root:

```powershell
npm.cmd --prefix frontend run dev -- --port 5173 --strictPort
```

Visit http://localhost:5173/ (or http://127.0.0.1:5173/).

The two servers need to remain running for local voice tests. Allow microphone access and follow the Guest Mode demo, or register and create a separate test shop.

### Step 8 — Run tests and create a production build

```powershell
npm.cmd test
npm.cmd --prefix frontend run build
```

Optional direct provider check:

```powershell
node check-voice-ai.cjs
```

This makes a small real Sarvam LLM request and may spend credits. The frontend build output is `frontend/dist/`.

## Deployment

### Backend — Render

Create a Node web service from the GitHub repository.

| Setting | Value |
|---|---|
| Root directory | Repository root |
| Build command | `npm ci` |
| Start command | `node server.js` |
| Health check path | `/health` |

Configure these values in the Render **Environment** page:

| Variable | Purpose / example |
|---|---|
| `SARVAM_API_KEY` | Private Sarvam key |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Public project key |
| `FRONTEND_ORIGIN` | `https://bolobill-frontend-sand.vercel.app` (exact deployed origin; no trailing slash) |
| `VOICE_OWNER_ID` | Approved owner's Supabase Auth user UUID |
| `VOICE_ALLOW_ALL` | `1` enables voice for signed-in non-owner users with caps |
| `VOICE_DAILY_LIMIT` | Optional per non-owner daily cap (default 200 requests) |
| `VOICE_DAILY_TOTAL` | Optional global non-owner daily cap (default 2000 requests) |
| `GUEST_VOICE_ENABLED` | `1` enables limited guest speech |
| `GUEST_SESSIONS_DAILY` | Optional default 30 |
| `GUEST_REQUESTS_PER_SESSION` | Optional default 20 |
| `GUEST_REQUESTS_DAILY` | Optional default 300 |
| `BOLO_TTS_MODEL` | `bulbul:v4-flash` (optional); default `bulbul:v3` |
| `VOICE_TOOL_SECRET` | Optional secure private hosted-agents credential |
| `VOICE_TOOL_WRITES` | `false` while testing lookups; only enable after owner-approval verification |

Keep private agent and WhatsApp settings disabled unless intentionally configuring them. Guest access uses time-limited sessions and an in-memory quota; limits reset on server restarts and are not durable production billing controls.

### Frontend — Vercel

| Setting | Value |
|---|---|
| Framework | Vite |
| Root directory | `frontend` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |

Set:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
VITE_API_URL=https://bolobill-backend.onrender.com
```

Ensure the welcome MP3s have been generated and included in Git before the build. Deploy the frontend and backend together when changing shared APIs. Add the deployed frontend origin to Supabase Auth redirect settings. Check backend health, sign-in, guest voice, welcome selection and a confirmed test bill after deployment.

### Optional integrations

- [Guest Mode setup and quotas](GUEST_MODE.md)
- [Barber/Cafe cloud setup](CLOUD_SETUP.md)
- [Human Voice 3.0 setup and examples](BOLOBILL_HUMAN_VOICE_3.md)
- [Natural-language interpretation](BOLOBILL_VOICE_BRAIN_V3.md)
- [Product grounding and analytics](BOLOBILL_VOICE_GUARD_V4.md)
- [Private Voice Agents integration](BOLOBILL_AGENT_UPDATE.md)
- [Multilingual welcome and v4 voice setup](WELCOME_VOICE.md)
- [WhatsApp sender and consent setup](WHATSAPP.md)

## Testing and verification

### Automated tests

The repository includes tests for speech routes and access control, grounded catalogue lookup, mixed-language requests, corrections, checkout confirmation, cloud store logic, read-only analytics, guest isolation, guest tokens, WhatsApp safeguards and welcome/voice profiles.

```powershell
npm.cmd test
npm.cmd --prefix frontend run build
```

An earlier Human Voice 3.0 revision passed 61 tests and a Vite production build on the developer's machine. The latest welcome and voice-profile patch passed **98 selected portable tests** and installer checks in the development workspace. This is not a claim that the entire latest HTTP suite, live Sarvam service, all languages or production build have already passed; run the complete commands above on the deployed revision.

### Manual and field test checklist

| Test | Expected result |
|---|---|
| Guest opens without signup | Sample dashboard, no real account created |
| Guest stock and sales isolation | A confirmed demo bill changes only the guest workspace |
| Refresh/reset guest | Initial dataset restored |
| First visit language chooser | Correct selected language and intro; English default when untouched |
| Repeat visit | Welcome does not repeat |
| Five spoken items in one order | Grounded items and quantities reviewed together |
| Missing product | No unrelated product silently added |
| Loose-weight/volume conversion | Correct conversion and configured rounding |
| Correction and removal | Draft updates without unwanted duplicates |
| Before final confirmation | No sale saved |
| Approved registered sale | Correct receipt and stock change |
| Cross-shop/cross-account access | Access denied to another user's records |
| Barber service order | Actual service prices and confirmed bill |
| Cafe menu order | Ingredient validation and correct order context |
| OCR extraction | Reviewed rows only; prices from the shop |
| AI stock and sales questions | Answers from actual selected-shop records |
| API quota or microphone failure | Clear error; manual billing remains available |
| Password recovery | Configured recovery email and redirect work |
| Optional WhatsApp receipt | Consent, correct saved bill, one automatic attempt |
| Private Voice Agent | Real lookup, total, loyalty and owner-approved save verified separately |

Real-world trial feedback from a local shop identified slow replies, repeated clarifications and difficulty with natural Telugu speech. That feedback drove the conversational and grounding improvements. Further recordings in noisy shop environments and measured latency/accuracy comparisons are roadmap items, not claimed benchmarks.

## Security and data privacy

- API keys stay on the server. Never publish `.env`, tokens or privileged Supabase keys.
- Hosted speech routes validate user identity; the designated owner and optional non-owner quotas control access. Scanner remains owner-only.
- Supabase RLS and owner-scoped RPCs support isolation, with business revision checks to detect competing writes.
- Guest sessions have separately enforced access and budgets; demo records remain in memory, not production tables.
- Origin restrictions, request limits, short-lived WebSocket tickets and input size limits reduce accidental exposure and abuse.
- The model is not allowed to invent prices, perform unchecked data writes or bypass the bill confirmation step.
- Audio and relevant order context may be processed by Sarvam. Use sample data for public demos; avoid speaking real personal information unnecessarily.
- Receipts and customer histories can contain personal data. Obtain permission before sending optional WhatsApp messages.
- This is a hackathon prototype. Security and reliability need deeper auditing before unrestricted commercial use.

## Development journey

| Stage | Work completed or introduced |
|---|---|
| Initial prototype | React UI, Express backend and basic manual billing |
| Business UI | Kirana, Barber and Cafe dashboards; responsive layouts; localized labels |
| Shop workflows | Products/services/menu, unit conversion, pricing, inventory, receipts, customer loyalty and Khata |
| Cloud foundation | Supabase Auth, shop selection, RLS, real Kirana stock and sales |
| Voice foundation | Sarvam STT, TTS, voice input, spoken confirmation and multilingual order parsing |
| Conversational voice | Multiple items, natural quantities, corrections, context, local grounding and AI interpretation |
| Human Voice 2.0 | Live speech streaming, reduced waiting, contextual queries and safer turn-taking |
| AI Bill Scanner | Shopping-list extraction, product matching and review-based billing for Kirana |
| Human Voice 3.0 | Barber and Cafe voice billing; configurable registered-user voice access |
| Cloud business update | Barber/Cafe data persistence, revision checking and import of prior data |
| AI Business Assistant | Shop-specific stock, sales, customer and credit questions |
| Messaging | Optional consent-based WhatsApp receipt summaries |
| Guest Mode | Signup-free isolated Kirana testing with 30 sample products |
| Latest welcome/voice update | First-visit language onboarding, static multilingual audio and optional Bulbul v4 Flash conversational voice profiles |

## Known limitations and roadmap

- Complete real microphone, OCR, v4 TTS and separate hosted Voice Agent verification for the latest release.
- Improve natural language understanding across accents, dialects, code-mixed speech and noisy environments.
- Measure end-to-end voice latency and reduce repeated clarification; do not sacrifice billing accuracy for speed.
- Expand turn-based Barber/Cafe conversation into tested streaming experiences.
- Add durable distributed quota enforcement, stronger observability, load testing and production-grade concurrency.
- Expand and test multilingual speech coverage (interface translations are broader than verified voice coverage).
- Complete expenses, detailed reports, appointment scheduling, queue and staff-management workflows.
- Add safe offline behavior, reconciliation and robust payment/delivery integrations if needed.
- Improve receipt messaging delivery tracking and automatic recovery for failed sends.

## Documentation and references

- [Sarvam AI API documentation](https://docs.sarvam.ai/)
- [Sarvam Bulbul speech models](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul)
- [Sarvam Voice Agent HTTP tools](https://docs.sarvam.ai/voice-agents/build/tools/https-tool)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [React](https://react.dev/)
- [Vite](https://vite.dev/guide/)
- [Express](https://expressjs.com/)
- [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite)
- [Render web services](https://render.com/docs/web-services)
- [Browser autoplay policies](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)
- [Meta WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/)

## Author

**Leela Kumar Eedupuganti** — solo developer, Sarvam Year-End Hackathon.

[GitHub](https://github.com/leelakuamr) · [Try BoloBill AI](https://bolobill-frontend-sand.vercel.app/)

**Vision:** Make digital billing accessible to small businesses by allowing owners to use their own language, their own catalogue and their own voice.


# BoloBill voice fix v2
This is an incremental patch for the project after BoloBill-Agent-Update.zip. It replaces only the listed voice-related source and billing UI files; there are no database migrations, configuration or secret files. Existing customer, sales, inventory, rewards, Khata, pricing, authentication and manual-form implementation remain in place. The existing legacy voice component files remain in the project, but their extra buttons are hidden from the main billing screen.

## Changes
- One Voice Billing entry with automatic microphone turn-taking. Manual Billing is the existing form. Extra voice recording and manual voice confirmation controls are no longer on that screen.
- Uses the existing reliable clip-based Sarvam STT/TTS endpoints (instead of the experimental websocket mode). The mic opens for each turn automatically; wait for Listening before speaking. This avoids self-transcription and silently interrupted playback. It is not full-duplex interruption like ChatGPT Voice.
- Local fast path for obvious commands, plus automatic Sarvam language-model structured intent fallback for flexible wording. Model output may propose only allowlisted actions; it cannot write to the database, execute code, invent a price or approve payment. Draft changes are reversible; the app reads back the final bill and requires a separate spoken confirmation before saving.
- Price/stock, aggregate sales/Khata/rewards/customer queries, corrections, bill list, linked product follow-ups and repeated order protection.
- A short-time same-item repeat prompts for confirmation rather than silently doubling it. Explicit "another" or "ఇంకో" bypasses the repeat clarification.
- Additional speech processing may use Sarvam credits. The app discloses that audio and relevant catalogue names are sent to Sarvam. To disable the model fallback, set BOLO_AI_HELP=off in the backend environment.

## Install on Windows
1. Stop both frontend/backend terminals with Ctrl+C. Save this ZIP in Downloads.
2. Open PowerShell in existing BoloBill root (server.js and frontend are in this directory). Back up or commit existing changes first.
3. Extract only these patch files:
```powershell
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\BoloBill-Voice-Fix-v2.zip" -DestinationPath . -Force
```
4. Test:
```powershell
node --test frontend/src/shopAgent.test.mjs frontend/src/naturalIntent.test.mjs shopAssist.test.cjs
npm.cmd --prefix frontend run build
```
5. Run the backend:
```powershell
node server.js --local
```
6. In a new terminal:
```powershell
$env:VITE_API_URL="http://127.0.0.1:3000"; npm.cmd --prefix frontend run dev -- --port 5173 --strictPort
```
7. Open localhost:5173, select a test Kirana shop, and start Voice Billing once. Speak natural sentences rather than reading sample commands exactly. Try a price or stock question, an item order, a follow-up quantity, an edit, and a final total. Confirm the saved receipt and single stock deduction in Sales and Inventory. Test with sample records only. Verify before committing or deploying both services.

## Verification limits
25 automated logic and mock model tests passed. The ZIP does not include dependencies, .env, database SQL, production data, or the original first patch. The full Vite build and live microphone/Sarvam integration of this revision need to be verified on your computer; local dependency installation was unavailable in this review environment. The last revision's build passed on your computer, but that does not prove this revision's build passes. The model is not fine-tuned, and no system can guarantee correct recognition of every voice, accent, or noisy recording. When uncertain, it asks a short question. The patch focuses on Kirana; cafe/barber are unchanged.

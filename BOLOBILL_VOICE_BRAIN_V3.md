# BoloBill voice brain v3
Apply after BoloBill-Voice-Fix-v2.zip. This is a targeted incremental patch. It does not replace the full project; no SQL migrations, .env or credentials, manual billing UI, customer, reward, or inventory database code are included.

## Change
Sarvam's pretrained conversation model is now the primary intent interpreter for ordinary spoken turns, with recent conversational context and a limited catalogue. Explicit save acknowledgement, pending confirmations and cancellation remain controlled by deterministic safety logic. The model may propose draft cart changes and read-only data operations, not write financial records or invent prices. The application verifies catalogue, unit, stock and amount. If the model returns an ambiguous intent, ask for a specific missing detail. If the model request fails, display a status notice and report a sanitized error in the backend log, then use the safe local parser when possible. A full-stock order uses real inventory and accounts for quantity already in the draft. Long pauses (roughly 2.35 seconds) are tolerated before ending a nonconfirmation recording. This deliberate tradeoff increases response latency.

## Install and verify (Windows PowerShell)
Stop active backend and frontend terminals (Ctrl+C). Download this ZIP and run from existing BoloBill project root:
```powershell
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\BoloBill-Voice-Brain-v3.zip" -DestinationPath . -Force
```
Run this first to verify a real natural-language model call using your existing backend environment:
```powershell
node check-voice-ai.cjs
```
Expected: "Sarvam natural-language model: OK". This makes a real small API request and may consume credits. It never displays the secret key. If it fails, check the sanitized status and backend account/API key/model access before attempting the demo. If the key or model API is unavailable, the deterministic fallback cannot offer open-ended conversation.

Then run:
```powershell
node --test frontend/src/shopAgent.test.mjs frontend/src/naturalIntent.test.mjs shopAssist.test.cjs
npm.cmd --prefix frontend run build
node server.js --local
```
In a second terminal:
```powershell
$env:VITE_API_URL="http://127.0.0.1:3000"; npm.cmd --prefix frontend run dev -- --port 5173 --strictPort
```
Open localhost:5173 and test against a disposable Kirana shop. Speak once, wait for the spoken reply and Listening status. Try natural stock/price questions, adding multiple items, a contextual follow-up, a correction and a total. Confirm the sale only after checking quantities/total. Check that inventory/Sales update exactly once.

## Verification
28 deterministic and mocked-model tests passed. This revision's live Sarvam account call, browser microphone, and complete Vite build need verification on your machine. Model and speech quality depend on the provider, access, latency, microphone and accent. This is integration with a pretrained model, not fine-tuning or ChatGPT-equivalent unrestricted intelligence. The voice interface still uses automatic turn-taking and only supports implemented shop operations. Real API use can consume credits. Sarvam's official docs describe the V2 chat completions endpoint and JSON mode: https://docs.sarvam.ai/api/token-factory/chat-completions .

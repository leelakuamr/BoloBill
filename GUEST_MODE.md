# BoloBill Guest Mode (Kirana showcase)

## What it does
- Continue as Guest on the existing sign-in screen, no signup or Supabase anonymous account.
- Existing dashboard, manual billing, voice billing, Live Voice, AI Business Assistant and sales/receipt views.
- 30 fictional inventory items, 3 fictional customers and 3 example bills. Sample catalogue and customer pages are read-only; confirmed sample sales deduct only guest stock.
- Guest workspace lives in memory (no live records, database writes or persistent demo storage). Reset demo recreates the dataset; exit or page refresh discards the workspace. Language settings remain as before.
- Registration, login, password reset, Kirana/Barber/Cafe registered-user flows remain separate.
- No guest scanner, WhatsApp, payment processing, reward changes, credit, or owner Sarvam Agent tool access. Guest receipt is visibly marked as a demo.

## Enable voice safely
Deploy this code to both Render and Vercel. In the Render backend Environment page add:
```dotenv
GUEST_VOICE_ENABLED=1
```
Keep SARVAM_API_KEY and FRONTEND_ORIGIN configured as before. No frontend flag, additional API key or SQL migration is needed. Existing VOICE_ALLOW_ALL behavior is unchanged. With guest voice disabled or unavailable, guest manual billing and typed business questions still work.

Optional backend caps (defaults):
```dotenv
GUEST_SESSIONS_DAILY=30
GUEST_REQUESTS_PER_SESSION=20
GUEST_REQUESTS_DAILY=300
```
A session token is issued only when voice is first requested, valid for 15 minutes. The voice socket has the existing 3-minute limit. Rate limits and daily budget are in-memory on each backend instance, restart resets them, and operations spend the deployment's Sarvam credits. Public guests can obtain a fresh session until the global cap is exhausted; this is a hackathon safeguard, not production identity or billing enforcement. Reset demo does not reset the token or quota; exit/reopen can create a new session if budget permits. Set GUEST_VOICE_ENABLED=0 and redeploy to disable guest voice. Guest voice accepts only the allowlisted speech/intent routes with a matching origin and temporary token; it never uses a real user access token.

## Test
From the project root:
```powershell
npm.cmd ci
npm.cmd --prefix frontend ci
npm.cmd test
npm.cmd --prefix frontend run build
```
On the deployed site, use an incognito window. Continue as Guest > Voice Billing > Live Voice. Say "1 kg sugar and 2 kg rice", then "done" and confirm after the read-back. Sample total ₹185 (retail, no discount). Sales should increase, Sugar stock decrease by 1 kg and Rice by 2 kg. Reset demo restores sample records. Open a second browser and verify the first guest's changes do not appear. Sign in to an existing real account and verify inventory and sales are unchanged. Test microphone permission and actual Sarvam speech, and verify registered-user flow. Guest voice sends sample catalogue names and audio to Sarvam; do not use real customer details.

Before launch, deploy backend and frontend together. If dependencies or real API credentials are unavailable, complete the live checks before claiming production readiness.

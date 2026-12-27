# BoloBill AI — Multi-Business Human Voice 3.0

Barber and Cafe now have voice billing in New Bill / New Order, Voice Billing and AI Assistant.
Kirana behaviour is unchanged (its microphone code moved to `frontend/src/voiceCapture.mjs`).
The AI Bill Scanner stays in Kirana only. The cloud update requires database/004_business_cloud.sql. See CLOUD_SETUP.md.

## Try it
- Barber: "Add two haircuts and one shaving" → "total" → "save bill" → "yes"
- Cafe: "table 4 two coffees three samosas and one sandwich" → "make it three coffees and remove the sandwich" → "total" → "save bill" → "yes"
- Also: "price of haircut", "today sales", "UPI", "parcel", "loyalty" and "apply reward" (type the customer mobile first).

## Safety
Prices come only from the shop's services or menu. A bill is saved only after it is read back and approved.
Anything only the AI model understood must be confirmed with yes. Cafe ingredient stock is checked before adding and again on save.

## Limits
- Turn-based conversation (speak, pause, reply), not full-duplex streaming.
- Built-in commands and spoken replies: English, Telugu, Hindi. Other languages depend on the AI interpreter and reply in English.
- Barber and Cafe use Supabase. Import earlier browser records from the original device.
- Tested with automated tests and a browser run with a mocked Sarvam. Live microphone accuracy still needs testing.

## Voice for all registered users
Set on Render: `VOICE_ALLOW_ALL=1`. Optional: `VOICE_DAILY_LIMIT` (per user, default 200 requests), `VOICE_DAILY_TOTAL` (all non-owner users, default 2000).
Keep `VOICE_OWNER_ID`. The bill scanner stays owner-only. Counters are in memory and reset when the server restarts.

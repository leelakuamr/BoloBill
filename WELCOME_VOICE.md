# First-visit voice welcome and Bulbul v4 Flash

This patch is based on BoloBill commit 33e058b plus the BoloBill-GuestMode update. Guest and registered workflows remain separate.

## Onboarding
On the first normal website visit, a language picker attempts to play the English language-selection prompt. Select any of the 11 languages to restart with a localized welcome that explains guest mode, sign-in, voice bills and the assistant. If left completely untouched for 20 seconds, select English. Interacting with the picker cancels the idle timeout. The visitor may stop/skip or continue at any point. The welcome automatically closes when the selected audio finishes. If playback is blocked or missing, the text and audio/continue buttons remain usable. The browser remembers completion and the selected language; later visits do not replay the welcome. Password reset and auth callback URLs bypass onboarding.

Autoplay with audible media is browser-controlled and frequently blocked before a click. Do not claim to bypass this setting. The language buttons start audio directly within their click handler.

## Generate welcome MP3 files on your laptop
Before deployment, from your existing BoloBill project root run:
```powershell
node generate-welcome.mjs
```
The script reads the existing backend root .env (or the process environment), using SARVAM_API_KEY without printing it. It sends exactly 12 fixed public scripts to Sarvam Bulbul v4 Flash using REST and saves MP3 files in frontend/public/welcome/. Existing valid MP3s are skipped so rerunning does not spend credits on them. Use --force only when deliberately regenerating. No third-party data or user bills are sent. Commit only the resulting public audio assets, not .env or keys. The MP3s are not included in this patch because the developer's actual Sarvam API key is not available in this environment. Without the MP3s the onboarding remains usable in text mode.

## Natural voice for the existing web assistant
After pushing the backend and frontend together, set Render Environment:
```dotenv
BOLO_TTS_MODEL=bulbul:v4-flash
```
Hindi uses the reference sample's documented Aparna customer care persona (aparna_hi_customer); English uses aparna_en_companion and Telugu uses pooja_te_conversation. Gujarati and Odia use documented language-specific customer voices; other languages use the Aparna persona cross-language with the selected language code and need auditioning. REST responses use 24 kHz, streaming preserves the existing web client's 16 kHz PCM contract. Numbers are preprocessed only for v4. This changes TTS synthesis, not billing/recognition rules. To immediately return to the tested old config, use BOLO_TTS_MODEL=bulbul:v3 (or remove the variable). The v3 configuration remains the default until you opt in.

The separate hosted Sarvam Voice Agents dashboard is not modified by this code. Open BoloBill AI > Voice & Language > Bulbul v4 > preview/select Aparna Customer Support for Hindi or an appropriate native-language voice. If that agent is not multilingual, check the appropriate language setting there. Test a spoken call before publishing.

## Verify
```powershell
node generate-welcome.mjs
npm.cmd test
npm.cmd --prefix frontend run build
```
Open a new incognito session on the deployed site. Choose Telugu; listen to the complete Telugu welcome. Reload: no duplicate onboarding. Repeat in a new incognito session, choose Hindi, then test the idle English default in a third. If autoplay is blocked, tap Hear welcome or a language. Try Guest voice billing and registered-user voice billing, Barber, Cafe and Business Assistant. Verify exact amount/quantity pronunciation, correct playback speed, and all important flows before leaving v4 enabled. Clear site data or open a fresh incognito session to replay onboarding for testing. No SQL migrations needed.

Official documentation:
https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul
https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/best-practices
https://docs.sarvam.ai/voice-agents/build/voice-language
https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay

# BoloBill voice agent update
Applies to the uploaded main branch snapshot (commit d7107772033729bc2970c6238c9ecdedf9c9a56a). This archive contains changed/new files only. It is not an entire replacement project or a trained model.

## Install
Save the ZIP to Windows Downloads. Open a terminal in your existing BoloBill project root (the folder containing server.js and frontend). Ensure your existing code is committed or backed up.

In PowerShell:
```powershell
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\BoloBill-Agent-Update.zip" -DestinationPath . -Force
```

In Command Prompt (cmd.exe):
```bat
powershell -NoProfile -Command "Expand-Archive -LiteralPath (Join-Path $env:USERPROFILE 'Downloads\BoloBill-Agent-Update.zip') -DestinationPath . -Force"
```

Review the changes with git status, then run:
```powershell
node --test frontend/src/shopAgent.test.mjs
npm.cmd --prefix frontend run build
```

Start/restart the backend and frontend using your existing configuration. For local development, use separate terminals:
```powershell
node server.js --local
npm.cmd --prefix frontend run dev
```

Keep existing .env files and Supabase configuration. No new dependencies or SQL migrations are included. Do not overwrite secrets. Test against a development/test shop. Test before committing and deploying both Render and Vercel. The original production speech-owner restriction is unchanged.

## Demo
Open AI Assistant (Kirana) or New Bill, then Live Voice. Select Telugu or English. Say:
1. "ఒక కేజీ కందిపప్పు" (or split it with a short pause after quantity).
2. "షుగర్ ఎంత స్టాక్ ఉంది?"
3. "అందులో నుంచి ఒక కిలో వేయి"
4. "ఇప్పటి వరకు ఎంత?"
5. "ఈరోజు సేల్స్ ఎంత?"
6. "చాలు" — listen to total and payment method.
7. "సేవ్ చేయి" — explicit checkout; check Sales and Inventory.
8. "what can you do?", "what is khata?", "open sales" (navigation is allowed only when no unresolved bill draft exists).

The optional AI help checkbox allows unclear additive speech and catalogue names to be sent to Sarvam. Suggested items are read back and require oral approval. No model can directly invent a price, perform a database write, or execute arbitrary website operations. Prices come from shop data; the existing purchase/stock/Khata validations remain. Long pauses may still require a follow-up clarification. The longer speech endpointing is a latency/accuracy tradeoff.

## Verification and limitations
13 local deterministic conversation tests passed in the supplied ZIP; syntax checks passed for changed non-JSX JavaScript. Full frontend build and live Sarvam/Supabase microphone integration were not tested here: dependencies could not be installed from the offline cache and live credentials were not provided. Test with genuine microphone recordings in a noisy shop and confirm exact totals, final confirmation, and a single sale/stock deduction. Check Sales before retrying after a network error.

This update targets the existing Kirana workflow, with selected read-only aggregate queries, feature explanations and navigation; cafe/barber prototypes, arbitrary site administration, Reports/Expenses/Settings and open-ended assistant reasoning are not implemented by this patch. Payment remains the selection on the billing screen; payment settlement itself is not verified. The live model is not fine-tuned. 

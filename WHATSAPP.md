# BoloBill WhatsApp receipt summaries

The existing manual share link still opens an itemized draft. The new optional checkbox sends a summary after a successful checkout for Kirana, Barber or Cafe. It starts unchecked, resets when the number changes, and applies only to that bill. Obtain customer permission first. No advertisements or marketing enrollment. Use one authorized owner and one Meta sender per installation.

## Setup

1. Install from the Cloud4 project root with the extracted install.mjs. Run npm test, npm --prefix frontend run lint and npm --prefix frontend run build. If the installer reports a different version, compare the files first.
2. After database steps 001 through 004, run database/005_whatsapp.sql once in the Supabase SQL Editor. It adds a separate attempt table and an authenticated function. No old receipts are sent.
3. Sign in at https://developers.facebook.com/apps/ and use the WhatsApp Business Platform setup. Select the test sender and verify your own recipient. Test the sample hello_world template from Meta first. It does not contain your receipt. Create an approved template for your sender using numbered body variables only, with no header or buttons. The language code and name must match. Example for bolobill_receipt_v1 in en_US:

Thank you for visiting {{1}}. Receipt #{{2}}. Total INR {{3}}. Payment method recorded: {{4}}. Loyalty stars: {{5}}. Reward unlocked on this bill: {{6}}. Please retain this receipt.

Sample values: Haru Cafe, 3C42A1B2-123, 160.00, CASH, 3, No. Meta decides template approval and category. If the sender cannot use your template, keep the feature off. Check current Meta pricing and policies before enabling. The template uses one language per deployment. The stars value can be N/A. A recorded method is not confirmation from a payment gateway.

4. Backend only, in the existing root .env for local development and Render environment settings for deployment. Keep existing values. Never use a VITE_ prefix for tokens or commit .env. Replace every placeholder. Use the API version shown in Meta's sample.

```dotenv
WA_MODE=test
WA_TEST_MOBILE=YOUR_VERIFIED_10_DIGIT_INDIAN_NUMBER
WA_PHONE_ID=YOUR_META_PHONE_NUMBER_ID
WA_TOKEN=YOUR_META_ACCESS_TOKEN
WA_VERSION=v27.0
WA_TEMPLATE=bolobill_receipt_v1
WA_LANGUAGE=en_US
WA_OWNER_ID=YOUR_SUPABASE_USER_UUID
```

The server also needs SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, even with --local. WA_OWNER_ID falls back to VOICE_OWNER_ID. Use the user UUID, not the shop ID. In frontend/.env.local and Vercel set VITE_WA_RECEIPTS=1, retaining the correct VITE_API_URL. Restart both services or redeploy after edits. Use a separate test shop. Each saved test sale changes records.

5. Log in as the configured owner. Enter the verified number, approve the checkbox for yourself, then save a test bill. In test mode other recipients are blocked. Check both the receipt status and your actual phone. Only change WA_MODE to live after you have a production sender, approved template and permission for each recipient. In live mode the test allowlist no longer applies. Set WA_MODE=off to disable.

## Failure handling

The backend verifies the Supabase session and owner, looks up the stored bill and mobile, and allows one automatic attempt per shop and bill. The browser initiates this request after saving. It is not a background delivery queue. A closed tab or disconnected device can prevent sending. No automatic retry even if Meta rejects the attempt. Accepted means the API accepted it, not that it reached the phone. No delivery webhooks are installed. Check the recipient before manually sharing again. Sales history never triggers automatic sends. The attempt record is not a delivery log.

References: https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/ and https://business.whatsapp.com/policy

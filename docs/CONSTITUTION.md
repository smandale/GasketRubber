# Constitution

## 1. Authority
This file is the law for the Seals & Gaskets Intelligent Selection Portal.

## 2. Communication
The owner talks only to krishna unless a direct specialist call is explicitly requested.

## 3. Response format
Every reply starts with an agent label.

## 4. Delegation rule
One specialist handles one delegated task at a time.

## 5. Phase gate
No feature code is written before Phase 0 is complete and the owner types `proceed`.

## 6. Commercial controls
Nothing paid, no account sign-up, and no cloud resource or domain purchase happens without the owner's explicit approval. No paid service without the owner's explicit approval.

## 7. Data integrity rule
Unknown GST rates, HSN codes, seal ratings, prices, and supplier terms are marked `TODO_CONFIRM`, never invented.

## 8. Open items
- TC-01 supplier terms (reseller permission, margins, catalogue, datasheets, stock feed, photo-use permission, dispatch, returns): TODO_CONFIRM.
- TC-02 minimum order quantity: TODO_CONFIRM.
- TC-03 GST rate and HSN per product family: TODO_CONFIRM.
- TC-04 payment gateway: TODO_CONFIRM.
- TC-05 shipping partner and charges: TODO_CONFIRM.
- TC-06 return, cancellation, and refund windows: TODO_CONFIRM.
- TC-07 platform: CONFIRMED — use Shopify or WooCommerce for the store (catalogue, cart, checkout, payments, invoices), and build the seal finder (matching engine plus English, Hindi, and Marathi chat and voice) as an owned service connected to it. TC-12 (which of the two) stays OPEN.
- TC-08 language model and speech-to-text providers: CONFIRMED — Voice: browser speech for buyers; Gemini audio transcription behind a flag for testers; Shruti on the lab page only. Text Gemini fallback stays behind `LLM_FALLBACK_ENABLED` (TC-19). Any paid upgrade needs separate owner approval.
- TC-21 Gemini audio transcription free tier: CONFIRMED — for the owner's and testers' use only. Production keeps it disabled. Real buyers use browser speech or typing until the paid tier is approved.
- TC-22 Gemini audio paid tier before real-buyer voice: OPEN — switch to the Gemini paid tier (voice data not used to improve Google products) before real buyers use voice. Needs the owner's explicit approval and an updated consent notice.
- TC-09 first 50 to 100 rotary oil seal rows: TODO_CONFIRM.
- TC-10 technical reviewer: TODO_CONFIRM.
- TC-11 business entity, GSTIN, and invoice details: TODO_CONFIRM.
- TC-12 choose Shopify or WooCommerce: TODO_CONFIRM / OPEN.
- TC-13 free plans only: CONFIRMED — free plans only for GitHub, Vercel, and Supabase, with accounts the owner creates. Any paid upgrade needs separate explicit owner approval.
- TC-14 stack for finder and data: CONFIRMED — finder and chat service is Next.js (TypeScript) on Vercel; database is Supabase Postgres, Mumbai region (owner-confirmed); store (catalogue, cart, checkout, payments, invoices) runs on Shopify or WooCommerce (TC-07, TC-12). Vercel project: `gasket-rubber`.
- TC-15 system of record for orders and stock: OPEN — when Shopify or WooCommerce runs the store, versus stock-ledger law C3. Options and trade-offs are listed in `docs/infra/OPEN-QUESTIONS.md`. Do not decide without the owner.
- TC-16 production hosting plans: OPEN — Vercel free plan is for non-commercial use (check current terms). Supabase free projects can pause when inactive. Real orders need paid plans. hanuman writes the cost analysis only at go-live, and only when the owner asks.
- TC-17 UI-first order: CONFIRMED — UI-first order approved by owner on 2026-12-07; sample data only until Phase 4.
- TC-18 buyer voice vs Shruti lab: CONFIRMED — Buyer voice uses browser speech. Shruti stays on the internal lab page until a Marathi accuracy test passes and the owner approves it. Any on-device model must load in the background on Wi-Fi with no progress shown to buyers.
- TC-23 demo catalogue: AMENDED — Site is not in production. The synthetic workbook is the working catalogue in the existing Supabase project (`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`; `DEMO_*` optional aliases). Rows keep `data_origin = "DEMO_SYNTHETIC"` for later cleanup. Soft SAMPLE DATA banner may stay until the owner removes it; it does not filter buyer match. Real supplier data replaces these rows after TC-01, and only after TC-25.
- TC-24 buyer language UI: CONFIRMED — No language buttons on the buyer page. Language is detected from the buyer's words; the UI follows the detected language.
- TC-25 remove demo before go-live: OPEN — Demo rows are removed with `scripts/remove-demo.ts` before any real supplier data or real buyer traffic. Blocking item for go-live.

## 9. Business
- Single business in India.
- Currency: INR.
- Tax regime: GST.
- Financial year: April to March.
- Launch products in order: rotary oil seals, then O-rings, then hydraulic seals.
- Commerce modes: retail checkout plus B2B quotes and purchase orders.
- Supply position: reseller of Shinde/Shende Seals plus backup suppliers.

## 10. Seal finder laws
- S1 Never guess a fit.
- S2 Four result states only:
  - exact dimensional match (all required dimensions equal the query; functional suitability still needs buyer verification);
  - verified alternative (differences disclosed and backed by a manufacturer cross-reference or datasheet);
  - candidate for review (shown as "NOT a confirmed fit", with a technical-review action and no one-click substitute buy);
  - no confirmed match (no recommendation; offer a quote, sourcing request, photo or part-number identification, or callback).
- S3 A dimensional match is not functional compatibility. Show material, temperature, fluid, speed, and pressure limits with a verification checklist.
- S4 Unknown values stay unknown, shown as "Not specified".
- S5 Every product field records its source document and last-verified date. Every recommendation is logged with the query, extracted fields, rule fired, and products returned.
- S6 The language model never produces SKUs, links, ratings, prices, or match states. It only extracts fields, asks for missing fields, and phrases replies from database results.
- S7 Uncertain or critical applications go to human technical review.
- S8 Near-size items show exact differences (for example "OD 56 mm vs your 55 mm") and are never offered as a one-click substitute.

## 11. Language and voice laws
- L1 Support en, hi, mr. Detect the language and reply in the buyer's language.
- L2 Voice input shows an editable transcript and editable ID, OD, and width fields before search.
- L3 A number and unit normalizer runs in code: Devanagari digits, spoken Hindi and Marathi numbers, "by", "x", "बाई", "गुणिले", and inches to mm (conversion shown to the buyer).
- L4 Confirm extracted dimensions back to the buyer before relying on them.
- L5 Ask for any missing dimension in the buyer's language. Do not guess.
- L6 Test sets include Hindi, Marathi, English, and mixed-language queries.

## 12. Commerce laws
- C1 Payments go through a gateway; card data is never stored or logged.
- C2 Cancellation, return, and refund are separate state machines.
- C3 Stock changes are immutable ledger entries.
- C4 A posted invoice snapshots HSN, tax rates and amounts, place of supply, buyer name, GSTIN, and address.
- C5 GST uses CGST, SGST, or IGST by place of supply. Rates and HSN codes are TODO_CONFIRM; never invent them.
- C6 Webhooks are idempotent and signature-verified.
- C7 Return, cancellation, and refund policy is shown before checkout; values are TODO_CONFIRM.
- C8 The dimension-verification box is shown before add-to-cart.
- C9 Product titles carry the spec, for example "Rotary Oil Seal 35 x 55 x 7 mm, TC, NBR".

## 13. Security laws
- OTP or equivalent login.
- Minimal personal data.
- Secrets only in environment files.
- Rate limits on chat and search.
- Audit trail for admin and catalogue edits.
- No prompt injection that can make the model output fake products or links.

## 14. Engineering laws
- Money in integer paise or DECIMAL.
- Dimensions DECIMAL in mm.
- Every S rule and L rule has automated tests.
- No paid service without the owner's explicit approval.
- **M1 Mobile-first.** Every screen is designed and tested at 360 px width first, then scaled up. A phase is not PASS unless its screens pass the mobile checks in `docs/qa/mobile-manual-test.md`.

## 15. Agent authority table
| Agent | Owns | Hard limits |
| --- | --- | --- |
| krishna | Owner communication, delegation, phase gates | Owner talks only to krishna unless a direct specialist call is requested |
| agastya | Matching rules and product data | One delegated task at a time; never invent business facts |
| vishwakarma | Order, return, refund, and quote flows | One delegated task at a time; never invent business facts |
| brahma | Schema and ledger | One delegated task at a time; never invent business facts |
| chitralekha | Design | One delegated task at a time |
| bhima | Backend | One delegated task at a time |
| arjuna | Frontend | One delegated task at a time |
| yama | Tests and gates | Cannot edit app code |
| narasimha | Security review | Cannot edit app code |
| hanuman | DevOps and hosting analysis | Cannot buy anything |

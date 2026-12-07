# Open infrastructure questions

## TC-19 — Gemini free tier (confirmed) and geography restriction

**Status:** CONFIRMED for India launch; restriction noted.

- Owner approves **Gemini API FREE tier only** as a fallback for reading size sentences (TC-19).
- No paid Gemini upgrade without separate approval.
- Free-tier content may be used by Google to improve its products — send only the cleaned search sentence after personal-data stripping.
- **Google's terms allow only paid Gemini services for users in the EU, UK, and Switzerland.** This store launches in **India only**. If selling or serving those regions later, do not enable the free-tier fallback there without a paid plan and fresh legal review.

## TC-20 — Logging buyer corrections

**Status:** OPEN. Do not store corrections yet.

Logging (original sentence, parsed sizes, corrected sizes) needs a consent notice and owner approval before anything is stored.

## TC-15 — System of record for orders and stock

**Status:** OPEN. Do not decide without the owner.

**Tension:** Store catalogue, cart, checkout, payments, and invoices run on Shopify or WooCommerce (TC-07 / TC-12). Constitution C3 requires stock changes as immutable ledger entries in our data model.

### Options

| Option | Idea | Trade-offs |
| --- | --- | --- |
| A. Store is system of record | Shopify/Woo owns orders and stock; Supabase stores finder data, recommendation logs, and enquiries only | Simplest ops; weak for C3 unless every store stock event is mirrored into an immutable ledger |
| B. Supabase is system of record | Orders and stock ledger live in Supabase; storefront syncs from / to the store | Strongest for C3 and GST invoice snapshots; higher integration cost; dual-write risk |
| C. Hybrid | Store owns checkout UX and payment; every paid order and stock movement posts an immutable ledger entry in Supabase | Meets C3 while keeping store UX; needs idempotent webhooks (C6) and clear conflict rules |
| D. Deferred | Launch finder + catalogue sync first; leave order/stock tables pending until TC-12 and go-live | Unblocks Phase 1 matching work; leaves commerce incomplete until decided |

### Notes

- Stock and order tables in `docs/infra/SUPABASE-PLAN.md` stay **pending TC-15**.
- Do not invent prices, ratings, GST rates, or HSN codes while this is open.
- Related open items: TC-04 payment gateway, TC-12 Shopify vs WooCommerce, TC-16 paid hosting for real orders.

## TC-16 — Production hosting plans

**Status:** OPEN.

- Vercel free: non-commercial use (check current terms before taking real orders).
- Supabase free: projects can pause when inactive.
- Real orders need paid plans.
- hanuman writes the cost analysis only at go-live, and only when the owner asks.

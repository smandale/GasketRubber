# Supabase plan (plan only)

Project ID: `rhxibmofvsdabqsycmtc` (Mumbai). Do not run migrations or create tables in Phase 0. Do not invent prices, ratings, GST rates, or HSN codes — use `TODO_CONFIRM` / `Not specified`.

## Tables (planned)

### products
- Identity: id, sku, title (spec-style per C9), family (rotary oil seal | O-ring | hydraulic seal).
- Dimensions DECIMAL mm: id_mm, od_mm, width_mm (and family-specific fields as needed).
- Material, temperature, fluid, speed, pressure limits — nullable; unknown stays null / "Not specified" (S4).
- Provenance: source_document, last_verified_at (S5).
- Commerce fields (price, HSN, GST rate): nullable `TODO_CONFIRM` until TC-03 / owner data.
- No fabricated ratings.

### cross_references
- Links manufacturer / alternate part numbers to products.
- Backing: source_document, last_verified_at.
- Used only for **verified alternative** (S2); differences must be disclosable.

### recommendation_logs
- query_raw, language, extracted_fields (JSON), rule_fired, match_state, product_ids_returned.
- Created for every recommendation (S5).
- Append-oriented; no silent overwrite of history.

### enquiries
- Buyer contact fields (minimal), enquiry_type (quote | sourcing | photo_id | part_number | callback | technical_review).
- Linked query / recommendation_log id when available.
- Status for human follow-up (S7).

### stock_ledger / orders (pending TC-15)
- **Do not create until TC-15 is decided.**
- If approved later: stock changes as immutable ledger entries (C3); posted invoices snapshot HSN, tax, place of supply, buyer GSTIN/address (C4).
- See `docs/infra/OPEN-QUESTIONS.md`.

## Row-level security

- Deny by default on every table.
- Enable RLS before any table is used.
- Anon key: only explicitly granted, least-privilege policies (prefer read of public catalogue fields after launch rules exist).
- `SUPABASE_SERVICE_ROLE_KEY`: server only; never in client or `NEXT_PUBLIC_*`.
- Admin and catalogue edits require an audit trail (security laws).

## Migrations convention

- Folder: `supabase/migrations/`.
- Naming: `YYYYMMDDHHMMSS_description.sql`.
- Apply only after owner approval and Phase gates allow feature work.
- Phase 0: folder exists; no migration files that create live tables yet.

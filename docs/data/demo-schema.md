# Catalogue schema (synthetic working data)

Target: `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (optional aliases `DEMO_SUPABASE_*`).  
Browser one-shot: `POST /api/seed-catalogue` with header `x-seed-catalogue: once` (returns counts only).  
Remove marked rows before go-live with `scripts/remove-demo.ts` (TC-25 OPEN). Soft SAMPLE banner stays until the owner removes it.

## Tables

- `products` — primary catalogue (record_id unique)
- `product_materials`
- `product_type_guide`
- `operating_conditions`
- `compatibility_entries`
- `search_examples`

## Security

- RLS on every table, deny by default, no public policies.
- Only server-side service role reads/writes.
- Never commit keys. Never log secret values.

## Data rules

- Every product row: `data_origin = 'DEMO_SYNTHETIC'` (removable marker), `source_document = 'Synthetic demo entry - no real datasheet'`.
- Placeholder temps/pressures/speeds shown as "Not specified".
- Compatibility "Illustrative - NOT verified" never treated as approved.
- Buyer match uses the full working catalogue; banner does not filter rows.

# Demo catalogue schema

Migration: `supabase/migrations/0001_demo_catalogue.sql`  
Target: `DEMO_SUPABASE_URL` + `DEMO_SUPABASE_SERVICE_ROLE_KEY`.  
Same URL as live `SUPABASE_URL` is allowed **only** when `DEMO_ALLOW_SAME_PROJECT=true` (TC-23 AMENDED).  
Browser one-shot: `POST /api/demo/seed` with header `x-demo-seed: once` (requires `DEMO_ALLOW_SAME_PROJECT=true`; returns counts only). See `docs/qa/phase-4-demo.md`.  
Remove demo before go-live with `scripts/remove-demo.ts` (TC-25 OPEN).

## Tables

| Table | Sheet / purpose |
| --- | --- |
| `products` | Product_Catalog (84 rows) |
| `product_materials` | Material_Guide |
| `product_type_guide` | Product_Type_Guide |
| `operating_conditions` | Operating_Conditions |
| `compatibility_entries` | Compatibility_Matrix |
| `search_examples` | AI_Search_Training |

Dropdown_Values and Data_Dictionary are documentation in the workbook only (not loaded).

## Security

- RLS enabled on every table.
- **No policies** → deny by default for anon/authenticated.
- Only the server service role (DEMO key) reads/writes.
- Never commit DEMO or live keys. Never use live `SUPABASE_URL` for this seed.

## Buyer-safe rules

- Every product row: `data_origin = 'DEMO_SYNTHETIC'`, `source_document = 'Synthetic demo entry - no real datasheet'`.
- Compatibility “Illustrative - NOT verified” is stored; matcher never treats it as approved evidence.
- Placeholder temp/pressure/speed may be stored; buyer UI shows **Not specified** until a real datasheet is linked.
- Images are illustrations (`image_id` → `public/samples/...`); never confirm dimension or identity.
- Price / GST / real supplier fields stay null / not loaded.

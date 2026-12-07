# Deploy smoke-test

Build on branch `dev` after the owner types `proceed` for the smoke test only.

## Goal

Prove the Next.js app can boot on a Vercel **preview** and reach Supabase with the server-only service-role key.

## Surface

1. Home page (`/`): title **Seals Portal smoke test**; shows the JSON fields from `/api/health` (English only).
2. `GET /api/health` (server-only):
   - Reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from `process.env`.
   - Makes one read-only request to Supabase.
   - Returns `{ "ok": true | false, "supabase": "ok" | "error", "checkedAt": ISO time }`.
   - Never returns the URL, keys, or raw error text.
3. Service-role key is used only inside the route. Never `NEXT_PUBLIC_*`. Never imported into client code.

## Verify

- Local: `npm install` then `npm run build`.
- Push to `github` remote branch `dev` only (not `main`, not Origin).
- Vercel Preview must have `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (names only to confirm).
- Open `https://<preview-url>/api/health` and confirm JSON.

## Out of scope

- Catalogue, chat, checkout, Phase 1 feature code, merging to `main`.

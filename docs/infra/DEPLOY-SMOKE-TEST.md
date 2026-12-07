# Deploy smoke-test

Built after the owner typed `proceed`.

## Goal

Prove the Next.js app on Vercel can boot and reach Supabase with server-side credentials.

## Surface

1. Home page (`/`): brand + smoke status text.
2. `GET /api/health`:
   - Reads `SUPABASE_URL` and `SUPABASE_ANON_KEY` from env.
   - Calls Supabase Auth health (`/auth/v1/health`).
   - Returns `{ "ok": true }` or `{ "ok": false, "error": "..." }` with no secrets.
3. `SUPABASE_SERVICE_ROLE_KEY` is never sent to the client and is not used by this route.

## Owner checklist

- [x] Repo on GitHub `GasketRubber` (T-011).
- [x] Vercel project `gasket-rubber` with env vars (T-010).
- [x] Supabase Mumbai confirmed.
- [x] Owner typed `proceed`.
- [ ] Open `https://gasket-rubber.vercel.app/api/health` after this commit deploys; expect `{ "ok": true }` (T-012).

## Pass criteria

- Home page loads on the Vercel URL.
- `/api/health` returns HTTP 200 with `ok: true`.
- No secrets appear in HTML, client JS, or response bodies.

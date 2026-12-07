# Deploy smoke-test plan (plan only)

Do **not** build this yet. Runs only after the owner types `proceed`.

## Goal

Prove the Next.js app on Vercel can boot and reach Supabase with server-side credentials.

## Minimal surface (after proceed)

1. A single Next.js page (home) that renders a static "health pending / ok" message — no catalogue UI, no finder UI.
2. `GET /api/health` route that:
   - Reads `SUPABASE_URL` and server-safe credentials from env.
   - Performs a lightweight Supabase connectivity check (for example a no-op or `select 1` style ping).
   - Returns JSON `{ "ok": true }` on success, or `{ "ok": false, "error": "..." }` without leaking secrets.
3. Never send `SUPABASE_SERVICE_ROLE_KEY` to the client. Prefer service role only inside the API route if needed; otherwise anon + RLS.

## Owner checklist before running

- [ ] Repo files on GitHub `GasketRubber` (T-011).
- [ ] Vercel project imported and env vars set (T-010).
- [ ] Supabase Mumbai confirmed; keys copied by owner (not via chat).
- [ ] Owner typed `proceed`.

## Pass criteria

- Home page loads on the Vercel URL.
- `/api/health` returns HTTP 200 with `ok: true`.
- No secrets appear in HTML, client JS, or response bodies.

## Out of scope for this smoke test

- Matching engine, chat, voice, checkout, migrations that create business tables.

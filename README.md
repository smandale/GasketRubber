# Seals & Gaskets Intelligent Selection Portal

Finder/chat service (Next.js + TypeScript) for seal selection. Store commerce will use Shopify or WooCommerce (TC-12 open).

## Current status
- Phase 0 smoke app: home page + `GET /api/health` (Supabase connectivity).
- No catalogue, matching engine, or checkout yet.

## Local run
```bash
cp .env.example .env.local
# Fill SUPABASE_URL and SUPABASE_ANON_KEY yourself. Never commit secrets.
npm install
npm run dev
```

Open http://127.0.0.1:3417 and http://127.0.0.1:3417/api/health

## Deploy
- GitHub: `smandale/GasketRubber`
- Vercel project: `gasket-rubber` → https://gasket-rubber.vercel.app
- Env vars: see `.env.example`. Never put `SUPABASE_SERVICE_ROLE_KEY` in `NEXT_PUBLIC_*`.

## Docs
- `docs/CONSTITUTION.md` — project law
- `docs/PHASES.md` — phase gates
- `docs/infra/SETUP.md` — owner setup steps
- `docs/agents/STREAM-BOARD.md` — task board

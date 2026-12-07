# Stream Board

| Task | Topic | Status | Owner | Notes |
| --- | --- | --- | --- | --- |
| T-001 | Platform decision (TC-07) | DONE | Owner | CONFIRMED: Shopify or WooCommerce for store; seal finder built as owned service connected to it. TC-12 still OPEN. |
| T-002 | Catalogue schema | ASSIGNED | brahma | Owner review required before downstream use. |
| T-003 | Four-state rules | ASSIGNED | agastya | Owner review required before downstream use. |
| T-004 | Security baseline | ASSIGNED | narasimha | Phase 0 planning assignment only. |
| T-005 | Choose Shopify or WooCommerce (TC-12) | OPEN | Owner | Waiting for owner decision. |
| T-006 | Git and config | DONE | hanuman | `.gitignore`, `.env.example`, and git remotes in place. Commit ready locally. |
| T-007 | Supabase plan | DONE | brahma | `docs/infra/SUPABASE-PLAN.md`. No tables created. |
| T-008 | Infra security review | DONE | narasimha | `docs/security/INFRA-REVIEW.md`. |
| T-009 | Smoke-test plan | DONE | hanuman | `docs/infra/DEPLOY-SMOKE-TEST.md`. Build only after proceed. |
| T-010 | Create Vercel project; connect repo; set Supabase region and keys | OPEN | Owner | Owner-run. Do not call Vercel or Supabase APIs. |
| T-011 | Repository state check / GitHub push | BLOCKED | Owner | Commit `5119ffa` on local `main`. `github` remote added. Push failed: no GitHub auth in this environment. Owner must complete browser/credential sign-in or grant Cursor access to `smandale/GasketRubber`, then ask to retry push. |

# Infrastructure setup (owner-run)

Owner creates all accounts and projects. Agents do not call GitHub, Vercel, or Supabase APIs and do not create cloud resources. Free plans only (TC-13) until you approve a paid upgrade.

Target repo: `https://github.com/smandale/GasketRubber` (private).  
Supabase project ID: `rhxibmofvsdabqsycmtc`, region Mumbai.  
Do not paste passwords, API keys, or tokens into chat.

## a. Upload or push Phase 0 files to GitHub

### Option 1 — git (if git exists on your machine)

```bash
# From the folder that holds the Phase 0 files
git remote -v
# If origin is not GasketRubber, add or switch it:
git remote add github https://github.com/smandale/GasketRubber.git
# or: git remote set-url origin https://github.com/smandale/GasketRubber.git

git checkout -b main
git add .
git status
git commit -m "Phase 0 foundation and infra plans"
git push -u github main
# If remote is already named origin and points at GasketRubber:
# git push -u origin main
```

Confirm the remote before the first push. Do not force-push over unknown history without checking GitHub first.

### Option 2 — GitHub website upload (no local git push)

1. Open `https://github.com/smandale/GasketRubber`.
2. Use **Add file → Upload files** (or create files manually).
3. Upload the Phase 0 tree, including `CLAUDE.md`, `docs/`, `.claude/agents/`, `.cursor/rules/`, `.gitignore`, and `.env.example`.
4. Commit on `main`.
5. Tell krishna when the upload is complete so T-011 can close.

## b. Import the repo in Vercel

1. Sign in to Vercel with the account you own.
2. **Add New → Project**.
3. **Import** `GasketRubber`.
4. Keep the free plan (TC-13). Do not upgrade unless you separately approve it.
5. Do not ask agents to call Vercel.

## c. Environment variables in Vercel

1. Open the Vercel project → **Settings → Environment Variables**.
2. Add names from `.env.example` only; paste values yourself from Supabase / providers.
3. Required names: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYMENT_WEBHOOK_SECRET`.
4. Mark `SUPABASE_SERVICE_ROLE_KEY` as server-only (Production / Preview / Development as needed; never expose to the browser).
5. Never put the service-role key in any `NEXT_PUBLIC_*` variable.
6. Leave provider keys empty until you enable a feature; do not invent values.

## c2. Gemini free-tier fallback (TC-19) — owner only

The site works with the fallback **off** (default). Do this yourself; never paste keys into chat.

1. Open [Google AI Studio](https://aistudio.google.com/) and create an API key for the **free tier**.
2. Pick a current free-tier Flash or Flash-Lite model id from Google's pricing / model list (for example a Flash-Lite id). Do not rely on hard-coded names in app code — set `GEMINI_MODEL` yourself.
3. Locally, put these names in `.env.local` (values never committed):
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL`
   - `LLM_FALLBACK_ENABLED=true` only when you want the fallback on
4. In Vercel → **Settings → Environment Variables**, add the same three names for **Preview** and **Production**.
   - Server-only: **no** `NEXT_PUBLIC_` prefix.
5. Kill switch: set `LLM_FALLBACK_ENABLED` to anything other than `true` (or remove it) to disable calls immediately.
6. After enabling, run the gold eval yourself: `npx tsx scripts/eval-gold.ts` (reads env; never prints the key). Review `docs/qa/gold-results.md`. Wrong-number rate must be 0 before accepting the fallback.
7. Geography: free tier is for the India launch only — see `docs/infra/OPEN-QUESTIONS.md` (EU/UK/CH restriction).

## c3. Gemini audio transcription for testers (TC-21) — owner only

Audio voice is **off by default**. Production must stay disabled until TC-22 (paid tier) is approved. Do this yourself; never paste keys into chat.

1. Reuse `GEMINI_API_KEY` from Google AI Studio (free tier for tester use only).
2. Set `GEMINI_TRANSCRIBE_MODEL` to the current audio transcription model id from [Google’s audio transcription docs](https://ai.google.dev/gemini-api/docs/speech-to-text) (for example the documented `gemini-3.5-transcribe` id — confirm on the live docs before setting).
3. Locally in `.env.local` (values never committed):
   - `GEMINI_TRANSCRIBE_MODEL=`
   - `VOICE_AUDIO_ENABLED=true` only while you and partners are testing
4. In Vercel → **Settings → Environment Variables**:
   - Add `GEMINI_TRANSCRIBE_MODEL` for **Preview** (and optionally Development).
   - Set `VOICE_AUDIO_ENABLED=true` on **Preview only**.
   - **Production** must keep `VOICE_AUDIO_ENABLED` unset or `false`.
   - Server-only: **no** `NEXT_PUBLIC_` prefix.
5. Confirm `/api/voice-config` returns `{ "audioVoice": false }` when the flag is unset, and `true` only on Preview after you set it.
6. Fill `docs/qa/audio-manual-test.md` yourself. Do not invent results.
7. TC-22: before real buyers use voice clips, switch to the **paid** Gemini tier (data not used to improve Google products) and update the consent notice — needs your explicit approval.

## d. Supabase checks

1. Confirm project `rhxibmofvsdabqsycmtc` is in **Mumbai**.
2. Before any tables go live: enable **row-level security** on every table (deny by default; see `docs/infra/SUPABASE-PLAN.md`).
3. Find API keys under **Project Settings → API**. Copy them yourself into Vercel; never paste them into chat.
4. Do not ask agents to call Supabase or create tables in this phase.

## e. Branches and deployments

1. On GitHub create branches `main` and `dev` if they do not exist.
2. Use `main` for the production Vercel deployment.
3. Use `dev` for ongoing work; rely on Vercel **preview deployments** for `dev` and pull requests.
4. Agents do not create the Vercel project or change hosting for you.

## f. Free-plan limits (TC-16)

- Vercel free plan is for non-commercial use under current terms — verify before real orders.
- Supabase free projects can pause when inactive.
- Real production orders need paid plans; hanuman writes the cost analysis only at go-live, and only when you ask.
- Until then: free plans only (TC-13).

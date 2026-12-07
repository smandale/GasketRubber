# Wireframes (mobile first)

HTML sketches: `docs/design/wireframes/`.

## Homepage

1. **SAMPLE DATA, not real products** banner (full width, always visible).
2. Brand: Seals & Gaskets Intelligent Selection Portal.
3. Language toggle: English | हिंदी | मराठी.
4. Finder bar (primary): text input for size / description.
5. Mic button: visible, **disabled**, labelled "coming soon".
6. Example prompts (all three languages), e.g.:
   - EN: `oil seal 35 x 55 x 7`
   - HI: `ऑइल सील ३५ x ५५ x ७` (TODO_CONFIRM)
   - MR: `ऑइल सील ३५ x ५५ x ७` (TODO_CONFIRM)
7. Results region below.

## Ask panel

- Shown when response `type = ask`.
- Lists missing fields (ID / OD / width) via translation keys.
- No result cards yet.

## Result cards (four distinct types)

1. **Exact dimensional match** — checklist beside result; nulls as "Not specified".
2. **Verified alternative** — differences + evidence source.
3. **Candidate for review** — label **"NOT a confirmed fit"**; technical-review action; **no** add-to-cart.
4. **No confirmed match** — quote / sourcing / callback actions; no product recommendation.

## Mobile

- Single column.
- Finder sticky under banner.
- Cards full width; checklist stacks under exact match.

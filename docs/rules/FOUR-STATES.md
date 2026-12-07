# Four-state matching rules (S1–S8)

Authority: Constitution seal finder laws. Implement exactly. Never guess a fit (S1).

## Units

- All dimensions are millimetres.
- Compare numeric values after parsing/normalization.
- Exact match uses **zero tolerance**.

## States (S2) — exactly four

### 1. Exact dimensional match

- Required dimensions **ID, OD, and width** all equal the query (mm, zero tolerance).
- Dimensional equality is **not** functional compatibility (S3).
- Always attach material, temperature, fluid, speed, and pressure limits (or "Not specified") plus a verification checklist.
- Allowed actions may include continue / verify; never invent ratings or prices.

### 2. Verified alternative

- Product differs from the query in at least one disclosed way.
- Requires a **cross-reference id** or **datasheet id** on the product (`evidence`).
- Must show exact differences (S8), e.g. `OD 56 mm vs your 55 mm`.
- Never offered as a one-click substitute.

### 3. Candidate for review

- Near-size: not exact, and every compared dimension differs by **at most 1 mm** (Phase 2 sample rule), **or** missing critical product data that blocks confirmation when dimensions are otherwise exact.
- Label: **"NOT a confirmed fit"**.
- Must include a **technical-review** action.
- **Never** a one-click substitute buy (S8).


### 4. No confirmed match

- No product recommendation list.
- Offer **quote**, **sourcing request**, and/or **callback** (and photo/part-number identification when available later).
- Do not invent SKUs or links (S6).

## Unknowns (S4)

- Null / missing field values stay null in data.
- UI displays them as **"Not specified"**.

## Provenance and logging (S5)

- Every product field has `source_document` and `last_verified_at` when real data exists.
- Sample rows use `source_document = "SAMPLE"` until Phase 4 (TC-17).
- Every recommendation response must be loggable with query, extracted fields, rule fired, and products returned (logging storage ships in Phase 4).

## Language model boundary (S6)

- The model never produces product ids, links, ratings, prices, or match states.
- It may only extract fields, ask for missing fields, and phrase UI copy from contract message keys / database results.

## Human review (S7)

- Uncertain or critical applications go to human technical review (candidate state + technical-review action).

## Near-size (S8)

- Show exact differences.
- Never one-click substitute.

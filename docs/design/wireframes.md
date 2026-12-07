# Wireframes (mobile first)

HTML sketches: `docs/design/wireframes/`.
**M1:** Design at **360 px** first. Breakpoints: 320, 360, 390, 412, 768, 1024.

## Homepage (360 px)

1. **SAMPLE DATA** banner — compact (one line), never covers content; sticky/top, does not eat the finder.
2. Brand: Seals & Gaskets Intelligent Selection Portal (wraps on narrow widths).
3. Language toggle: English | हिंदी | मराठी — **wraps**, no sideways scroll; each target ≥ 44×44 px, 8 px gap.
4. Finder row (one column):
   - Sentence input (full width, font ≥ 16px).
   - Mic button: **large**, within thumb reach, next to / under the finder box; min 44×44 (prefer ~48).
5. Speak-in / listening status with text (and colour): idle | listening + level meter + Stop | reading | error.
6. Example prompts (all three languages).
7. Confirm / size card / results below.

## Size card (small screens)

- ID, OD, and Width as **three full-width stacked rows**.
- Source label ("from order, please confirm" / etc.) **under each value**.
- At ≥768 px may sit in three columns.

## Primary action

- "Search these sizes" — **full width**, ≥ 48 px tall.
- Stays visible near the bottom on small screens (sticky bar with `padding-bottom: env(safe-area-inset-bottom)`).
- Must not cover focused inputs (scroll-padding / sticky placement below content).

## Mic states (colour + text)

| State | Text | Colour cue |
| --- | --- | --- |
| Idle | Mic | brand-soft |
| Listening | Stop + "Listening…" + level meter | listening blue |
| Reading | "Reading your sentence…" | reading / warn |
| Error | Error + help | danger |

Permission denied: short steps for **Android Chrome** and **iPhone Safari** (i18n; hi/mr TODO_CONFIRM).

## Ask panel

- Shown when response `type = ask`.
- Lists missing fields (ID / OD / width) via translation keys.
- No result cards yet.

## Result cards (four distinct types)

Full width, stacked. **State label first** and clearly visible:

1. **Exact dimensional match** — checklist under result; nulls as "Not specified".
2. **Verified alternative** — differences + evidence source.
3. **Candidate for review** — **"NOT a confirmed fit"** first; technical-review action; **no** add-to-cart.
4. **No confirmed match** — quote / sourcing / callback; no product recommendation.

## Mobile voice notes

- Start AudioContext / MediaRecorder only after mic tap (iPhone Safari).
- iPhone: `audio/mp4`; Android Chrome: `audio/webm;codecs=opus`.
- No SpeechRecognition on iPhone: no error spam — audio path if enabled, else typing hint.
- Release mic tracks on stop, leave page, background, or screen lock; keep text so far.
- Typing never blocked while voice runs.

## Height

Full-height shells use `min-height: 100dvh` (not `100vh`).

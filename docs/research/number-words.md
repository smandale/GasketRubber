# Number words dictionary — native review

Source of truth: `src/data/number-words.json`.

**Status:** Hindi (`hi`) and Marathi (`mr`) entries are marked **TODO_CONFIRM native review**. English (`en`) covers 0–999 with hyphenated and spaced compounds.

## Rules for editors

- Every spelling must be a **fixed** key → number. No fuzzy or edit-distance matching.
- Add Roman spellings buyers actually type (e.g. Marathi `panchawan` = 55).
- Half forms use the `half_prefix` list + a following number word (`साडे सात` / `sade sat` = 7.5).
- Do not invent sizes from unclear STT; if a spelling is missing, list it under “not understood” in the UI.

## Languages

| Key | Content |
| --- | --- |
| `en` | English words 0–999 (`thirty-five`, `thirty five`, …) |
| `hi` | Devanagari + Roman Hindi 0–100 and hundreds — **TODO_CONFIRM** |
| `mr` | Devanagari + Roman Marathi 0–100 and hundreds — **TODO_CONFIRM** |

## High-priority spellings to confirm

| Value | Hindi (sample) | Marathi (sample) |
| --- | --- | --- |
| 35 | पैंतीस / paintis / paintees | पस्तीस / pastis / pastees |
| 55 | पचपन / pachpan | पंचावन्न / panchawan / panchavan / panchawann |
| 7 | सात / saat / sat | सात / saat / sat |
| 7.5 | साढ़े सात / saade saat | साडे सात / sade sat |

Please add any missing regional Roman spellings you hear from buyers; keep the JSON keys exact.

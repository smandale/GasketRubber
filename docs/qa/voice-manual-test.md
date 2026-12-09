# Manual voice test checklist (Phase 3)

Fill on **Chrome desktop** and **Chrome Android**. Real-voice accuracy stays UNVERIFIED until this sheet is completed or the owner sends a written waiver.

Privacy: speech goes to the browser vendor. Do not say private information.

| # | Lang | Phrase to speak | Heard transcript | ID | OD | Width | Correct? (Y/N) | Device |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | EN | oil seal thirty five by fifty five by seven | | | | | | |
| 2 | EN | thirty five x fifty five x seven | | | | | | |
| 3 | EN | ID thirty five OD fifty five width seven | | | | | | |
| 4 | EN | oil seal 35 by 55 by 7 | | | | | | |
| 5 | EN | forty by sixty two by seven | | | | | | |
| 6 | EN | twenty five by forty by seven | | | | | | |
| 7 | EN | fifty by seventy by ten | | | | | | |
| 8 | EN | thirty by fifty by seven | | | | | | |
| 9 | EN | two inch by two inch by one inch | | | | | | |
| 10 | EN | thirty five 55 seven | | | | | | |
| 11 | HI | ऑइल सील पैंतीस बाई पचपन बाई सात | | | | | | |
| 12 | HI | पैंतीस बाई पचपन बाई सात | | | | | | |
| 13 | HI | आई डी पैंतीस ओ डी पचपन चौड़ाई सात | | | | | | |
| 14 | HI | तीन पाँच बाई पचपन बाई सात | | | | | | |
| 15 | HI | चालीस बाई बासठ बाई सात | | | | | | |
| 16 | HI | पच्चीस बाई चालीस बाई सात | | | | | | |
| 17 | HI | पचास बाई सत्तर बाई दस | | | | | | |
| 18 | HI | तीस बाई पचास बाई सात | | | | | | |
| 19 | HI | साढ़े सात | | | | | | |
| 20 | HI | दो इंच | | | | | | |
| 21 | MR | ऑइल सील पस्तीस गुणिले पंचावन्न गुणिले सात | | | | | | |
| 22 | MR | पस्तीस गुणिले पंचावन्न गुणिले सात | | | | | | |
| 23 | MR | आयडी पस्तीस ओडी पंचावन्न रुंदी सात | | | | | | |
| 24 | MR | पस्तीस बाई पंचावन्न बाई सात | | | | | | |
| 25 | MR | चाळीस गुणिले बासष्ट गुणिले सात | | | | | | |
| 26 | MR | पंचवीस गुणिले चाळीस गुणिले सात | | | | | | |
| 27 | MR | पन्नास गुणिले सत्तर गुणिले दहा | | | | | | |
| 28 | MR | तीस गुणिले पन्नास गुणिले सात | | | | | | |
| 29 | MR | साडे सात | | | | | | |
| 30 | MR | दोन इंच | | | | | | |
| 31 | EN→MR mix | Select **मराठी**, then say: मला oil seal 35 by 55 by 7 | | | | | | |
| 32 | MR | मला ऑइल सील 35 बाय 55 बाय 7 हवा | | | | | | |
| 33 | MR | मला ऑइल सील पस्तीस बाय पंचावन्न बाय सात पाहिजे | | | | | | |
| 34 | HI | मुझे ऑयल सील पैंतीस बाई पचपन बाई सात चाहिए | | | | | | |
| 35 | EN | I need oil seal 35 by 55 by 7 | | | | | | |
| 36 | EN | Mic toggle: start, then press **Stop** within 2s (must return to idle) | | | | | | |
| 37 | EN | Mala oil seal 35 by 55 by 7 (must keep listening through the whole sentence; sizes 35/55/7) | | | | | | |
| 38 | EN | Mala Oil seal 35257 inch (no sizes; ignore 35257; Search disabled; no absurd mm conversion) | | | | | | |
| 39 | EN | oil seal 35 buy 55 buy 7 → 35/55/7 | | | | | | |
| 40 | EN | oil seal 35 bye 55 bye 7 → 35/55/7 | | | | | | |
| 41 | EN | 3 inch by 4 inch by 1 inch → 76.2 / 101.6 / 25.4 with conversion notes | | | | | | |
| 42 | EN | 5000 by 55 by 7 → ID empty, OD 55, width 7; unclear note for 5000; Search disabled | | | | | | |
| 43 | EN | With empty ID/OD/width, confirm **Search these sizes** is disabled | | | | | | |
| 44 | EN | Ask/missing UI shows ID, OD, Width — never `id_mm` / `od_mm` / `width_mm` | | | | | | |
| 45 | EN | Continuous: pause ~1s mid-sentence — must NOT stop; silence ~5s after last word — must stop | | | | | | |
| 46 | EN | Listening label shows language + “Stops after 5 seconds of silence”; **no** Speak-in chooser before first mic; default start hi-IN | | | | | | |
| 47 | MR | मला oil seal पस्तीस बाय पंचावन्न बाय सात — if STT mishears, ID/OD stay empty (not shifted); Width may be 7; unclear words shown; Speak again in: buttons | | | | | | |
| 48 | EN | Paste transcript `मला oil sell बसतेस बाहेर पचवत बाहेर सात` → ID —, OD —, Width 7; unclear बसतेस, पचवत | | | | | | |
| 49 | EN | Tip under mic visible; no Shruti / model download text on buyer page | | | | | | |
| 50 | any | After failed read only: “Didn't catch that? Try again in: मराठी \| English” restarts mic in that language | | | | | | |
| 64 | HI | Type `क्या आप मेरे लिए 35 बाय 555 बाय 7 का ऑयल सील दोगे` with page labels English then मराठी → detected **हिंदी** both times; 35/555/7; confirm (not block) | | | | | | |
| 65 | any | Under input: “We understood your sentence as: …” + optional **Change** (never required) | | | | | | |
| 51 | EN/MR | Type `Oil seal by panchawan` → no slots filled; ask which dimension is 55; language Marathi markers | | | | | | |
| 52 | EN | `oil seal 35 x 55 x 7` → 35/55/7; please confirm | | | | | | |
| 53 | EN | `35 55 7` → 35/55/7; please confirm | | | | | | |
| 54 | EN | `width 7 ID 35 OD 55` → labeled; Search enabled after confirm | | | | | | |
| 55 | HI | `आयडी ३५ ओडी ५५ रुंदी ७` → 35/55/7 from labels | | | | | | |
| 56 | MR | `पस्तीस बाय पंचावन्न बाय सात` → 35/55/7 | | | | | | |
| 57 | MR | `paintis by panchawan by saat` → 35/55/7 | | | | | | |
| 58 | MR | `sade sat` → 7.5; ask which dimension | | | | | | |
| 59 | EN | `35.5 by 55 by 7 mm` → 35.5/55/7 | | | | | | |
| 60 | EN | `2 inch by 3 inch by 0.5 inch` → conversion notes; values in range | | | | | | |
| 61 | EN | `5000 by 55 by 7` → ID empty; OD 55; width 7; 5000 out of range | | | | | | |
| 62 | EN | `oil seal NBR 35 by 55 by 7` → sizes + material NBR shown | | | | | | |
| 63 | EN | `xyzzy 35 by 55 by 7` → unknown xyzzy listed; sizes ok | | | | | | |

## Typed-test sheet (any-format)

| # | Typed text | Expected |
| --- | --- | --- |
| T1 | Oil seal by panchawan | Unassigned 55; ask ID/OD/width; slots empty |
| T2 | oil seal 35 x 55 x 7 | 35/55/7 please confirm |
| T3 | 35 55 7 | 35/55/7 please confirm |
| T4 | width 7 ID 35 OD 55 | Labeled; no order-confirm |
| T5 | आयडी ३५ ओडी ५५ रुंदी ७ | 35/55/7 labels |
| T6 | पस्तीस बाय पंचावन्न बाय सात | 35/55/7 |
| T7 | paintis by panchawan by saat | 35/55/7 |
| T8 | sade sat | 7.5 ask which |
| T9 | 2 inch by 3 inch by 0.5 inch | 50.8 / 76.2 / 12.7 + conversion |
| T10 | 5000 by 55 by 7 | ID —; OD 55; width 7 |
| T11 | mala oil seal hawe ahet ani tyanchi size ahe 35 by 55 by 7 | 35/55/7 confirm; ignored grey; lang MR |
| T12 | मला ऑइल सील हवे आहेत आणि त्यांची साईज आहे 35 बाय 55 बाय 7 | 35/55/7; lang MR |
| T13 | mujhe oil seal chahiye aur size hai 35 by 55 by 7 | 35/55/7; lang HI |
| T13b | क्या आप मेरे लिए 35 बाय 555 बाय 7 का ऑयल सील दोगे | hi; 35/555/7; confirm (555 in range); same with page labels EN/HI/MR |
| T13c | I need oil seal 35 by 55 by 7 | en; 35/55/7; same × page labels |
| T13d | oil seal 35x55x7 | en (no markers → last device or English); 35/55/7 |
| T13e | mala oil seal hawe ahet ani size ahe 35 by 55 by 7 | mr; 35/55/7; same × page labels |
| T14 | mala 35 by 55 by 7 chi oil seal pahije | 35/55/7 |
| T15 | oil seal hawe ahe, ID 35, OD 55 ani width 7 | labeled; no order-confirm |
| T16 | 35 ani 55 ani 7 | 35/55/7 |
| T17 | 35 by 55 by 7 ani 40 by 60 by 8 | two runs; ask which |
| T18 | mala oil seal hawe ahet ani 35 by 55 | 35/55; width —; ani ignored |
| T19 | oil seal 35 by sevn | ID 35; OD unknown; sevn red not-understood |

## Page-label × typed detection (must match)

Type: **क्या आप मेरे लिए 35 बाय 555 बाय 7 का ऑयल सील दोगे**

| # | Page label | Detected language | ID | OD | Width | Confirm (not block)? | Device |
| --- | --- | --- | --- | --- | --- | --- | --- |
| L1 | English | हिंदी | 35 | 555 | 7 | Y | |
| L2 | हिंदी | हिंदी | 35 | 555 | 7 | Y | |
| L3 | मराठी | हिंदी | 35 | 555 | 7 | Y | |

## Browser speech fallback (fill results)

| # | Step | Expected | Pass? | Device |
| --- | --- | --- | --- | --- |
| B1 | First mic tap (no prior success) | Starts hi-IN; no language chooser before attempt | | |
| B2 | Failed read (no sizes / unknown words) | “Didn't catch that? Try again in: मराठी \| English” | | |
| B3 | Tap मराठी / English | Restarts mic in that language only | | |
| B4 | Gemini audio path (flag on) | No language choice; language from response | | |

Also use `/lab/voice` browser timeline + **Copy timeline** if listening ends early; paste the timeline to the owner (not stored).

Notes for testers: after speaking, edit transcript/fields if needed, then press **Search these sizes** (enabled only when ID, OD, and width are all valid). Mark Correct only if final confirmed sizes match the intended mm values. Page labels change UI copy only. Use **Try again in** only after a failed read. Hindi/Marathi number spellings: see `docs/research/number-words.md` (**TODO_CONFIRM**).

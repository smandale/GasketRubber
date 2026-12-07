# Shruti accuracy sheet (owner fill-in)

Do **not** invent results. Leave cells blank until a human speaks the phrase on the named device.

**Lab only:** open `/lab/voice` (internal test page, noindex). Do not use the buyer homepage for Shruti.

## Lab page steps

1. Open `/lab/voice` on Chrome desktop or Chrome Android (https preview or local).
2. Confirm the yellow **Internal test page** badge is visible.
3. Press **Clear model cache** if you need a true first-load measurement.
4. Press **Load Marathi and Hindi models**. Wait until status says models ready. Note download size and time.
5. Optionally go offline and confirm the offline check still reports cache present.
6. Press **Record and compare**, speak a phrase, or press Stop / wait 3 s of silence.
7. Record transcript, detected language, ID/OD/width, and time taken below.
8. Buyer page (`/`) must never show download progress; verify in a private window if needed.

Privacy: Shruti on-device path keeps audio in the browser. The buyer page uses browser speech (vendor processes audio).

## Download / performance (fill after first load on each device via `/lab/voice`)

| Device | First-load download size (MB) | Time to first result (s) | Works offline after first load? (Y/N) | Notes |
| --- | --- | --- | --- | --- |
| Chrome desktop | | | | Expected ~59.2 MB (29.5 Hindi + 29.7 Marathi) once |
| Chrome Android | | | | |

## Marathi phrases (10)

| # | Phrase | Device | Transcript | Correct sizes? (Y/N) | Language chosen | Comments |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | मला ऑइल सील 35 बाय 55 बाय 7 हवा | Chrome desktop | | | | |
| 2 | मला ऑइल सील 35 बाय 55 बाय 7 हवा | Chrome Android | | | | |
| 3 | पस्तीस गुणिले पंचावन्न गुणिले सात | Chrome desktop | | | | |
| 4 | पस्तीस गुणिले पंचावन्न गुणिले सात | Chrome Android | | | | |
| 5 | मला ऑइल सील पस्तीस बाय पंचावन्न बाय सात पाहिजे | Chrome desktop | | | | |
| 6 | मला ऑइल सील पस्तीस बाय पंचावन्न बाय सात पाहिजे | Chrome Android | | | | |
| 7 | Mala oil seal 35 by 55 by 7 | Chrome desktop | | | | |
| 8 | Mala oil seal 35 by 55 by 7 | Chrome Android | | | | |
| 9 | चाळीस गुणिले बासष्ट गुणिले सात | Chrome desktop | | | | |
| 10 | चाळीस गुणिले बासष्ट गुणिले सात | Chrome Android | | | | |

## Hindi phrases (10)

| # | Phrase | Device | Transcript | Correct sizes? (Y/N) | Language chosen | Comments |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | मुझे ऑयल सील पैंतीस बाई पचपन बाई सात चाहिए | Chrome desktop | | | | |
| 2 | मुझे ऑयल सील पैंतीस बाई पचपन बाई सात चाहिए | Chrome Android | | | | |
| 3 | पैंतीस बाई पचपन बाई सात | Chrome desktop | | | | |
| 4 | पैंतीस बाई पचपन बाई सात | Chrome Android | | | | |
| 5 | ऑइल सील पैंतीस बाई पचपन बाई सात | Chrome desktop | | | | |
| 6 | ऑइल सील पैंतीस बाई पचपन बाई सात | Chrome Android | | | | |
| 7 | चालीस बाई बासठ बाई सात | Chrome desktop | | | | |
| 8 | चालीस बाई बासठ बाई सात | Chrome Android | | | | |
| 9 | पच्चीस बाई चालीस बाई सात | Chrome desktop | | | | |
| 10 | पच्चीस बाई चालीस बाई सात | Chrome Android | | | | |

## Status

- Buyer page automated checks: PASS (see `docs/qa/phase-3.md`)
- Real-voice accuracy / Shruti performance: **UNVERIFIED** until this table is filled on `/lab/voice`

# Manual Gemini audio vs browser speech test (TC-21)

Owner and partner only. **Leave result columns empty** until you run the test with `VOICE_AUDIO_ENABLED=true` on Preview.

Privacy: when the audio path is on, the clip is sent to Google’s free-tier transcription. Do not say anything private. Production must keep the flag off.

Consent: accept the on-page notice once per device (stored as yes/no in localStorage only).

Phrase set (speak each once on Gemini audio, once on browser speech when possible):

| # | Sentence spoken | Page language | Gemini transcript | Browser-speech transcript | Gemini sizes OK (Y/N) | Browser sizes OK (Y/N) | Time Gemini (s) | Time browser (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | oil seal 35 by 55 by 7 | English | | | | | | |
| 2 | oil seal thirty five by fifty five by seven | English | | | | | | |
| 3 | ID 35 OD 55 width 7 | English | | | | | | |
| 4 | 35 55 7 | English | | | | | | |
| 5 | I need oil seal 35 by 55 by 7 | English | | | | | | |
| 6 | oil seal NBR 35 by 55 by 7 | English | | | | | | |
| 7 | width 7 ID 35 OD 55 | English | | | | | | |
| 8 | 2 inch by 3 inch by half inch | English | | | | | | |
| 9 | ऑइल सील पैंतीस बाई पचपन बाई सात | हिंदी | | | | | | |
| 10 | मुझे ऑयल सील पैंतीस बाई पचपन बाई सात चाहिए | हिंदी | | | | | | |
| 11 | आयडी ३५ ओडी ५५ चौड़ाई ७ | हिंदी | | | | | | |
| 12 | mujhe oil seal chahiye aur size hai 35 by 55 by 7 | हिंदी | | | | | | |
| 13 | पैंतीस बाई पचपन बाई सात | हिंदी | | | | | | |
| 14 | मला ऑइल सील पस्तीस बाय पंचावन्न बाय सात पाहिजे | मराठी | | | | | | |
| 15 | mala oil seal hawe ahet ani size ahe 35 by 55 by 7 | मराठी | | | | | | |
| 16 | पस्तीस बाय पंचावन्न बाय सात | मराठी | | | | | | |
| 17 | आयडी पस्तीस ओडी पंचावन्न रुंदी सात | मराठी | | | | | | |
| 18 | mala oil seal hawe ahet ani tyanchi size ahe 35 by 55 by 7 please | मराठी | | | | | | |
| 19 | oil seal chahiye 40 by 62 by 7 aur NBR material | English | | | | | | |
| 20 | mala oil seal hawe ahet, ID 35, OD 55 ani width 7 | मराठी | | | | | | |

Notes for testers:

- Record page language (labels) separately from what you speak.
- Mark sizes OK only when confirmed ID/OD/width match the intended millimetres.
- If Gemini path is busy, note fallback to browser speech in the Gemini transcript cell as `FALLBACK`.
- Do not invent results.

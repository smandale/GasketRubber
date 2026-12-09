# Voice engines (prototype research)

Facts for Phase 3; no paid signup in this phase.

## Engines

- **Browser SpeechRecognition** (Chrome, Edge, recent Safari): free, no API key; `en-IN`, `hi-IN`, `mr-IN`. Audio is sent to Google or Microsoft over the internet. No Firefox. Brave often fails. Kept as **buyer mic** and lab timeline diagnostics.
- **Shruti** (udgamlabs, Apache-2.0): free; ~29.5 MB Hindi (`shruti.cact`) + ~29.7 MB Marathi (`shruti-marathi.cact`); runs offline in the browser after first download. Audio never leaves the device on this path. Published accuracy is the project’s own; we must test ourselves before trusting it (**under test**).
- **AI4Bharat IndicWhisper / IndicConformer** (MIT): free software; needs a server with real compute. Not free to host without owner-approved infrastructure.
- **Sarvam AI**: ₹100 free credit, then about ₹0.49/minute; needs an account → owner approval required (TC-08 / commercial controls).

**Current policy (TC-08 / TC-18 / TC-21):** buyers default to **browser speech** (or typing). **Gemini audio transcription** is behind `VOICE_AUDIO_ENABLED` for owner/testers only (Production false). Shruti stays on `/lab/voice` until a Marathi accuracy test passes and the owner approves it. No progress or model download is shown to buyers. Paid Gemini audio for real buyers needs TC-22 approval.

## Language selection (honest limits)

The free browser SpeechRecognition engine **cannot detect the spoken language automatically**. Typed (and final transcript) language is detected from sentence markers (`detectLanguage.ts`), never from the page label. Browser recognition **defaults to `hi-IN`**, unless the buyer’s last successful sentence on this device was Marathi or English — then that language is used. There is **no Speak-in chooser** before the first attempt. After a failed read (no sizes / unknown words), the buyer may tap **“Didn't catch that? Try again in: मराठी | English”** to restart the mic in that language. That is the only time the buyer picks a recognition language, and only as a fallback.

The flagged Gemini audio path uses Google’s transcription model with **automatic language detection** (no language parameter sent) and a custom vocabulary (`src/data/voice-vocabulary.json`, ≤1000 phrases). It remains **test-only** until the paid tier is approved (TC-22). Free-tier audio may be used to improve Google products — tester consent is required. Other automatic-detection engines (Sarvam, Whisper, etc.) still need separate owner approval.

## Shruti sources and licence

| Item | Source |
| --- | --- |
| Shruti Hindi weights | https://huggingface.co/udgamlabs/Shruti (`shruti.cact`, ~29.5 MB) |
| Shruti Marathi weights | https://huggingface.co/udgamlabs/shruti-marathi (`shruti-marathi.cact`, ~29.7 MB) |
| Project / checksums | https://github.com/udgamlabs/shruti (`SHA256SUMS`) |
| Browser engine (needle WASM) | Bundled under `public/shruti/needle/` from udgamlabs/shruti `examples/browser/needle/` (Cactus needle, Apache-2.0) |
| Licence | **Apache-2.0** (weights and engine). Notices: `public/shruti/NOTICE`, `public/shruti/LICENSE`, `public/shruti/needle/NOTICE.txt`, `public/shruti/needle/LICENSE.txt` |

### Checksums used in this app (from udgamlabs/shruti `SHA256SUMS`)

| File | SHA-256 |
| --- | --- |
| `shruti.cact` | `b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065` |
| `shruti-marathi.cact` | `f51a92944cc25515e703518cfef5ec9c52bf0db4cf91741530ebdded1df5bb05` |
| `needle.js` | `a675c66f506a1b6f922d852c0cc0b82a843ce9d0fab6a80a408106f516df126f` |
| `needle.wasm` | `a6f87da3e7a9e83c13982979f115cf0afa4b1a63641e58f31aa87dec8afd13d2` |

Models download once from Hugging Face into Cache Storage (`gasket-shruti-v1`), with SHA-256 verification before use. Expected first-load download ≈ **59.2 MB** (both language models). Needle WASM is served from this site (~1 MB).

## Runtime behaviour in this app

1. Buyer mic: **BrowserSpeechEngine** with continuous listening, **5 s** silence stop (reset on `speechstart` / `soundstart` / every `result`), **30 s** max, Stop button, and auto-restart on browser `onend` until those limits or a fatal error.
2. Transcript is built from result segments by index (finals + current interim); restarts append without duplicating earlier text.
3. Browser recognition starts in `hi-IN` by default (or last successful device language if mr/en); **Try again in** is the only language fallback after a failed read. Page labels never set recognition language.
4. Prefer Shruti on `/lab/voice` only after Load; if Shruti fails → browser path for lab compare.
5. Lab `/lab/voice` also records a **browser event timeline** (Copy timeline; not stored).
6. Never send mic audio to our server on the Shruti path.

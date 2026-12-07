# Voice engines (prototype research)

Facts for Phase 3; no paid signup in this phase.

## Engines

- **Browser SpeechRecognition** (Chrome, Edge, recent Safari): free, no API key; `en-IN`, `hi-IN`, `mr-IN`. Audio is sent to Google or Microsoft over the internet. No Firefox. Brave often fails. Kept as **fallback** when on-device Shruti cannot load.
- **Shruti** (udgamlabs, Apache-2.0): free; ~29.5 MB Hindi (`shruti.cact`) + ~29.7 MB Marathi (`shruti-marathi.cact`); runs offline in the browser after first download. Audio never leaves the device on this path. Published accuracy is the project’s own; we must test ourselves before trusting it (**under test**).
- **AI4Bharat IndicWhisper / IndicConformer** (MIT): free software; needs a server with real compute. Not free to host without owner-approved infrastructure.
- **Sarvam AI**: ₹100 free credit, then about ₹0.49/minute; needs an account → owner approval required (TC-08 / commercial controls).

**Current policy (TC-08 / TC-18):** buyer page uses **browser speech only**. Shruti stays on the internal lab page `/lab/voice` until a Marathi accuracy test passes and the owner approves it. No progress or model download is shown to buyers. No paid service approved.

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

1. Prefer Shruti: record on-device → run Hindi and Marathi models on the same clip → pick transcript via `detectLanguage` marker scores.
2. If Shruti is unsupported, too slow, or fails checksum/load → **BrowserSpeechEngine** fallback (vendor cloud STT).
3. Keep 3 s silence stop, 20 s max, and Stop button.
4. Never send mic audio to our server on the Shruti path.

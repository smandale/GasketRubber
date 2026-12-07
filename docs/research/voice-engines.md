# Voice engines (prototype research)

Facts for Phase 3; no paid signup in this phase.

- **Browser SpeechRecognition** (Chrome, Edge, recent Safari): free, no API key; `en-IN`, `hi-IN`, `mr-IN`. Audio is sent to Google or Microsoft over the internet. No Firefox. Brave often fails. Good for a free prototype.
- **Shruti** (udgamlabs, Apache-2.0): free; ~30 MB per language; runs offline in the browser. Published accuracy is the project’s own; we must test ourselves before trusting it.
- **AI4Bharat IndicWhisper / IndicConformer** (MIT): free software; needs a server with real compute. Not free to host without owner-approved infrastructure.
- **Sarvam AI**: ₹100 free credit, then about ₹0.49/minute; needs an account → owner approval required (TC-08 / commercial controls).

**Recommendation:** Use the browser engine now behind a small interface (`VoiceEngine`). Revisit Shruti or Indic models after the manual Chrome voice checklist is filled in. Any paid path needs explicit owner approval.

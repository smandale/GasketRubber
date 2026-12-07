# Buyer page mobile performance

Measured on a local `next build` + `next start` (Turbopack production output) for `/`.

## Initial JavaScript (first document scripts)

| Metric | Value |
| --- | --- |
| Initial JS (gzip, compresslevel 9 of script chunks linked from `/`) | **~200 KB** |
| Target | As small as practical on slow 4G; flag if **> 200 KB gzipped** |
| Over 200 KB? | **FLAG — at the 200 KB line** (mostly Next/React framework chunks; app + i18n + CSS-in-JS stubs are a minority) |

Notes:

- Voice engines (`BrowserSpeechEngine`, `ClipAudioRecorder` class bodies) load only after the buyer taps the mic (dynamic `import()`). Capability checks live in a tiny `capabilities` module so MediaRecorder class code stays out of the first paint.
- No Shruti / on-device model URLs or lab worker code appear in the buyer page’s initial script list.
- Fonts use `font-display: swap` with Latin + Devanagari subsets via `next/font`.
- No large marketing images on the buyer page.
- Layout sizes are set in CSS so labels/buttons reserve space before fonts finish swapping.

Re-measure after major buyer-page changes: load `/`, sum gzip sizes of `/_next/static/chunks/*.js` linked from the HTML.

# Mobile manual test (M1)

Owner and partner. **Leave results empty** until you run these on real phones.

Devices: Android phone with Chrome · iPhone with Safari.

Privacy: browser speech uses the vendor service; recorded audio (if enabled on Preview) goes to Google free tier. Do not say anything private.

| # | Step | Android Chrome | iPhone Safari | Notes |
| --- | --- | --- | --- | --- |
| 1 | Load the buyer page at normal mobile width | | | No horizontal scroll |
| 2 | Switch page labels: English → हिंदी → मराठी | | | Labels wrap; no overflow; mic language unchanged (page labels = UI only) |
| 3 | Type `oil seal 35 by 55 by 7` and Prepare sizes | | | ID/OD/Width stack; Search ≥ 48px tall |
| 4 | Confirm Search these sizes | | | Result state label first; cards full width |
| 5 | Mic: browser speech (flag off) | | | Live transcript; typing still works |
| 6 | Mic: recorded audio if Preview has `VOICE_AUDIO_ENABLED=true` | | | Consent; INTERNAL TEST banner; iPhone uses mp4 |
| 7 | Deny microphone permission, then allow and retry | | | Help text for Android / iPhone; can type instead |
| 8 | Rotate phone portrait ↔ landscape while on finder | | | No clipped primary controls |
| 9 | Start listening, lock screen / switch app, unlock | | | Mic stops; text so far kept |
| 10 | Slow network (Chrome throttling / Network Link Conditioner) | | | Page usable; no blank forever |

## Pass criteria (when filled)

- No horizontal scroll at ~360 px.
- Touch targets feel ≥ 44×44; Search full-width on phone.
- Hindi/Marathi labels readable without truncation.
- Voice never blocks typing.

Real-device accuracy stays **UNVERIFIED** until this table is filled.

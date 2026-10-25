Oche Club Preview 1.0.12 — Empty Done records zero.

- **OcheClub-1.0.12-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: public build identity, signing-certificate fingerprint and checksums.

Done can be pressed without entering any points in the keypad, exact-hit X01 entry and dartboard calculator. Empty or cleared input records zero points as three misses. In X01, Done saves and advances to the next player immediately; zero visits count toward the three-dart average. Undo restores the score, player and average, and failed saves keep the entry available for retry.

All other modes can end an untouched turn with their normal missed-turn rules. Halve-it still halves the score and Golf still adds five strokes for a missed hole. Completed games remain closed to scoring.

Dark navy/slate surfaces and per-player three-dart averages for X01/Count Up remain available. Existing saved games retain their scores and names.

English/Danish language support, all 12 modes/rulebooks, top player scores, Around Double/Triple buttons, one-step X01 Done, up to three legal checkout routes and themed confirmations remain available offline.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **14**). Earlier Preview versions update in place with the preserved Preview signing key. The original alpha app uses a separate ID. Names and saved games stay on the device; there are no ads, accounts, subscriptions or network permission. Signing keys are never included in Git.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, averages, languages, themed confirmations, close/relaunch and persistence checks. The workflow publishes the tested bytes without rebuilding or re-signing them.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

Oche Club Preview 1.0.22 — Live totals above the scoring controls.

- **OcheClub-1.0.22-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: build identity, public signing-certificate fingerprint and checksums.

The X01 calculator now puts its running total directly above the dartboard, including the equation (for example, T20 + T19 shows **60 + 57 = 117**). The number-pad total sits immediately above its keys. The main exact-hit buttons also show the confirmed turn total and equation above them; Undo updates the sum. Totals stay visible while scrolling the controls on small phones.

Match history, six offline languages, checkout help and the existing scoring rules are retained. Calculator hits remain a draft until Done; the main exact-hit editor records each dart with Add dart.

English, Danish, German, Spanish, French and Brazilian Portuguese cover the app, history, all 12 rulebooks, calculators, checkout help, confirmations and privacy text. Follow the primary device/Android app language or select an override with the language badge. All translations ship in the app; language changes preserve names, scores, averages and history.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **24**). Earlier Previews update in place using the preserved Preview signing key. Signing keys are never included in Git. No ads, accounts, subscriptions, analytics or Android network permission.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, native-storage/process-death checks, match-history persistence, languages and the existing full-height Cricket/other game checks. The workflow publishes the tested bytes without rebuilding or re-signing them. Private repository downloads require a GitHub account with repository access.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

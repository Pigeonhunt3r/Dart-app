Oche Club Preview 1.0.23 — Add scores in the calculator.

- **OcheClub-1.0.23-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: build identity, public signing-certificate fingerprint and checksums.

The numeric calculator now has a **+** key for adding separate scores. Enter **20 + 19** to see **39**, then **+ 5** to see **44**. The expression and running sum appear above the keys and stay visible while scrolling. You can also enter a complete turn total as before.

**C** clears the entire calculation. Backspace edits the current value and can return to the previous one. **Done** records the displayed sum once and advances the X01 player. Failed saves keep the calculation for retry; Undo restores the score and player. A sum that finishes a game uses the usual final-dart and darts-used confirmation. Keyboard + is supported, and focus is preserved when the calculator updates.

Match history, six offline languages, checkout help and the existing scoring rules are retained. Calculator hits remain a draft until Done; the main exact-hit editor records each dart with Add dart.

English, Danish, German, Spanish, French and Brazilian Portuguese cover the app, history, all 12 rulebooks, calculators, checkout help, confirmations and privacy text. Follow the primary device/Android app language or select an override with the language badge. All translations ship in the app; language changes preserve names, scores, averages and history.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **25**). Earlier Previews update in place using the preserved Preview signing key. Signing keys are never included in Git. No ads, accounts, subscriptions, analytics or Android network permission.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, native-storage/process-death checks, match-history persistence, languages and the existing full-height Cricket/other game checks. The workflow publishes the tested bytes without rebuilding or re-signing them. Private repository downloads require a GitHub account with repository access.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

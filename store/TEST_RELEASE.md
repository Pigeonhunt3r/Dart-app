Oche Club Preview 1.0.24 — Matching number pads with live addition.

- **OcheClub-1.0.24-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: build identity, public signing-certificate fingerprint and checksums.

The main **501/X01 Number pad** now matches the calculator’s Turn total tab: the same 1–9 keys, Clear and backspace on the right, a wide 0 and a tall **+** key. The equation and running sum appear directly above it. **20 + 19 + 5** shows **44**. Count Up uses this layout too, and the pop-up’s Turn total tab uses the same controls and calculation logic.

**Done** saves the displayed sum once and advances the X01 player. Clear resets every value; backspace edits the current value or returns to the previous one. Rules, history and calculator dialogs preserve the unsubmitted main-pad calculation. Failed saves retain it for retry. Undo restores the score/player, and new turns/rematches start with an empty calculation. Finishing sums use the normal final-dart and darts-used confirmation.

Match history, six offline languages, checkout help and the existing scoring rules are retained. Calculator hits remain a draft until Done; the main exact-hit editor records each dart with Add dart.

English, Danish, German, Spanish, French and Brazilian Portuguese cover the app, history, all 12 rulebooks, calculators, checkout help, confirmations and privacy text. Follow the primary device/Android app language or select an override with the language badge. All translations ship in the app; language changes preserve names, scores, averages and history.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **26**). Earlier Previews update in place using the preserved Preview signing key. Signing keys are never included in Git. No ads, accounts, subscriptions, analytics or Android network permission.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, native-storage/process-death checks, match-history persistence, languages and the existing full-height Cricket/other game checks. The workflow publishes the tested bytes without rebuilding or re-signing them. Private repository downloads require a GitHub account with repository access.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

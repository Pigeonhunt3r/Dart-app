Oche Club Preview 1.0.14 — Scrollable Cricket and direct Double/Triple marks.

- **OcheClub-1.0.14-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: public build identity, signing-certificate fingerprint and checksums.

Cricket and Cut-throat Cricket keep their scoreboard below the players in a bounded area that scrolls vertically and horizontally. Player headings and target labels stay visible. Selecting, adding and undoing darts preserves the board’s scroll position.

Choose Double or Triple and Add dart without choosing a number. Each hit gives one closing mark; three close the row, and additional hits on those rows give no points. The calculator also has direct Double/Triple buttons. Numbered targets and Bull retain their normal scoring, and Classic Cricket keeps its seven rows. The English/Danish rulebook and guidance explain these rules.

Empty Done, player handoff, averages, Undo and existing saved scores remain available.

Dark navy/slate surfaces and per-player three-dart averages for X01/Count Up remain available. Existing saved games retain their scores and names.

English/Danish language support, all 12 modes/rulebooks, top player scores, Around Double/Triple buttons, one-step X01 Done, up to three legal checkout routes and themed confirmations remain available offline.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **16**). Earlier Preview versions update in place with the preserved Preview signing key. The original alpha app uses a separate ID. Names and saved games stay on the device; there are no ads, accounts, subscriptions or network permission. Signing keys are never included in Git.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, averages, languages, themed confirmations, close/relaunch and persistence checks. The workflow publishes the tested bytes without rebuilding or re-signing them.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

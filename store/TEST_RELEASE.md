Oche Club Preview 1.0.21 — Match history and six offline languages.

- **OcheClub-1.0.21-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: build identity, public signing-certificate fingerprint and checksums.

The history icon opens the latest **200 completed matches**, newest first. Search by player or game, then expand a result for its completion date, rule variant, players, winners, final scores/progress/lives and tracked X01/Count Up averages. Shared wins retain every winner. Results stay on this device and remain available offline and during play.

Finishing a game saves its result in the same acknowledged write as the winning action. Rematch, another mode and End session keep completed results; Undoing a winning action retracts that result. Reloading does not create duplicates. An older active game keeps playing. The one completed result still present in an old save is imported once with Date unavailable because the old app did not track its finish time.

**Clear match history** deletes completed results after confirmation while keeping the current game and pending input. **About → Delete all saved data** also clears the current game, names and Undo. Failed saves/deletions leave data unchanged and can be retried.

English, Danish, German, Spanish, French and Brazilian Portuguese cover the app, history, all 12 rulebooks, calculators, checkout help, confirmations and privacy text. Follow the primary device/Android app language or select an override with the language badge. All translations ship in the app; language changes preserve names, scores, averages and history.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **23**). Earlier Previews update in place using the preserved Preview signing key. Signing keys are never included in Git. No ads, accounts, subscriptions, analytics or Android network permission.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, native-storage/process-death checks, match-history persistence, languages and the existing full-height Cricket/other game checks. The workflow publishes the tested bytes without rebuilding or re-signing them. Private repository downloads require a GitHub account with repository access.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

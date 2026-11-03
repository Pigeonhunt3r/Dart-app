Oche Club Preview 1.0.25 — Cricket winners and match history.

- **OcheClub-1.0.25-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: build identity, public signing-certificate fingerprint and checksums.

Cut-throat Cricket now checks every player after a scoring hit. A player who has closed all targets can become the winner during an opponent’s turn when penalties raise another player’s score. Previously this win was missed, leaving the game unfinished with no history entry. The winning action now announces the correct winner and saves the result; simultaneous qualifying winners are retained together.

Completed Classic and Extended Cricket games save their names, winners, scores and closing marks. The history checks cover both inline and calculator entry, zero-point wins, reload, rematch, Undo/re-win, failed-save retry and ending the session. In the calculator, **Done** confirms the draft before its result is saved.

**End game** before a winner is declared still discards the unfinished match. Its confirmation now explains that clearly in all six languages. Completed results remain in history when ending a session.

Match history, six offline languages, checkout help and the existing scoring rules are retained. Calculator hits remain a draft until Done; the main exact-hit editor records each dart with Add dart.

English, Danish, German, Spanish, French and Brazilian Portuguese cover the app, history, all 12 rulebooks, calculators, checkout help, confirmations and privacy text. Follow the primary device/Android app language or select an override with the language badge. All translations ship in the app; language changes preserve names, scores, averages and history.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **27**). Earlier Previews update in place using the preserved Preview signing key. Signing keys are never included in Git. No ads, accounts, subscriptions, analytics or Android network permission.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, native-storage/process-death checks, match-history persistence, languages and the existing full-height Cricket/other game checks. The workflow publishes the tested bytes without rebuilding or re-signing them. Private repository downloads require a GitHub account with repository access.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

Oche Club Preview 1.0.26 — Halve-it Bullseye rules and Cricket hit averages.

- **OcheClub-1.0.26-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: build identity, public signing-certificate fingerprint and checksums.

**Halve-it:** Bull 25 and Bullseye 50 have separate, visible hit controls. The calculator puts both Bull buttons above the board. Bullseye scores **50** in the Double round and in the default **Bullseye on Triple** house rule; outer Bull does not score on either of those targets. The Bull round accepts 25 or 50. Standard numbered-triples-only rules remain selectable before a game. Previews do not create a nonexistent 75-point triple Bull.

Scoring and turn guidance use the same target check, so a qualifying Bullseye adds 50 instead of halving the score. Older unfinished Halve-it matches without an explicit variant adopt the requested house rule for future turns; earlier scores are not recalculated. Existing completed records keep their original rules.

**Cricket and Cut-throat:** Player cards and completed results show **Hits / turn**, a successful-target-dart average from 0 to 3. **T20 + miss + miss = 1.00**; doubles, triples, Bullseye and selected ring rows each count once. Hits on a closed Cricket target still count as target hits; other numbers and misses count zero. The average is target hits ÷ darts counted × 3. Ending a turn early counts skipped darts as misses; an immediate winning turn counts only the darts actually thrown.

Counters are saved per player and retained through Undo, failed-save retry, app restart and completed match history. **Start a new Cricket match to track this average.** Older games/results have no reliable dart counts and show **—**; their scores and history are retained.

Match history, six offline languages, checkout help and the existing scoring rules are retained. Calculator hits remain a draft until Done; the main exact-hit editor records each dart with Add dart.

English, Danish, German, Spanish, French and Brazilian Portuguese cover the app, history, all 12 rulebooks, calculators, checkout help, confirmations and privacy text. Follow the primary device/Android app language or select an override with the language badge. All translations ship in the app; language changes preserve names, scores, averages and history.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **28**). Earlier Previews update in place using the preserved Preview signing key. Signing keys are never included in Git. No ads, accounts, subscriptions, analytics or Android network permission.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, native-storage/process-death checks, match-history persistence, languages and the existing full-height Cricket/other game checks. The workflow publishes the tested bytes without rebuilding or re-signing them. Private repository downloads require a GitHub account with repository access.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

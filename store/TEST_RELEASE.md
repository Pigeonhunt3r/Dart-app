Oche Club Preview 1.0.27 — Cricket wins for the first player to close every row.

- **OcheClub-1.0.27-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: build identity, public signing-certificate fingerprint and checksums.

**Cricket:** New matches default to **First to close**. Whichever player closes every required row first wins immediately, regardless of points. Player 2 can win with 0 points while player 1 has 20. Extra points remain visible, but do not decide the winner under this house rule. Classic and Extended targets and both input methods use the same win condition.

**Scored Cricket** remains selectable before a match and requires every row closed plus the highest or tied score. The selected rule appears in the heading, live guidance and completed history, and is retained by rematches and restarts. Existing matches without a stored win condition retain their original scored rule. **Start a new Cricket match to use the new default.** Completed history is preserved. Cut-throat keeps its lowest-penalty rule.

Halve-it's Double/Bullseye and Triple house rule, successful-dart averages, 12 game modes, names, match history, six offline languages, checkout help, Undo and failed-save retry remain available. T20 plus two misses still averages 1.00 successful darts per turn, and each player's counters persist in history. Calculator hits remain drafts until Done.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **29**). Earlier Previews update in place using the preserved Preview signing key. Signing keys are never included in Git. No ads, accounts, subscriptions, analytics or Android network permission.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, scoring, native-storage/process-death checks, match-history persistence, languages and the existing full-height Cricket/other game checks. The workflow publishes the tested bytes without rebuilding or re-signing them. Private repository downloads require a GitHub account with repository access.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

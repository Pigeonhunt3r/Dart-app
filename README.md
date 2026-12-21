# Oche Club

[Download the Android Preview and web app](downloads/README.md) · [Automated builds](https://github.com/Pigeonhunt3r/Dart-app/actions)

An offline darts scorekeeper for 1–8 players, available as an Android app and an installable web app. The app follows the device’s primary language when supported and falls back to English. It supports English, Danish, German, Spanish, French and Brazilian Portuguese. Android 13+ also supports the system’s per-app language setting. You can play without an account, database or external JavaScript dependencies. The current game, undo history and latest 200 completed matches are saved automatically on the device. Android confirms each disk write, and the web app uses localStorage.

## Run locally

Requires Node.js 22 or later.

```sh
npm ci --ignore-scripts
npm start
```

The server listens on port 3000 on all network interfaces. Set `PORT` to use a different port, and open the app through your development platform’s port access. The server serves only the files on its public allowlist. Git metadata and other project files stay private.

```sh
npm run check
npm test
```

## Games

To play solo, choose any game and select **Play against the bot** in setup. Pick **Easy**, **Medium**, **Hard** or **Expert**. Higher levels miss less often, aim for more triples and hit doubles more reliably. Medium is the default and plays like the original bot.

The bot takes its turns automatically and shows the darts it threw. Its level appears beside its score and in match history. A rematch keeps the same level. Choose **Another mode with the same players** to carry the level into the next game or change it in setup.

- **X01.** Play 301, 501, 701 or 1001 with double-out or straight-out. A bust cancels the whole turn. Live checkout suggestions show singles, doubles, triples and Bull combinations that fit the darts left.
- **Cricket and Cut-throat Cricket.** Extended play adds Double and Triple to 15–20 and Bull. Classic play is also available. Closures, scoring and penalties follow the selected rules.
- **Around the World.** In Extended play, singles, doubles and triples advance one, two or three targets, followed by a numbered Double, a numbered Triple and Bull. Classic play uses 1–20 and Bull.
- **Around the Doubles.** Hit D1 through D20 in order.
- **Shanghai.** Play seven rounds or win immediately with a single, double and triple on the round’s target.
- **Halve-it.** Start at 40 and play nine targets. Missing a target with all three darts halves your score.
- **Count Up.** Play eight turns.
- **Baseball.** Play nine innings.
- **Killer.** Each player gets a number and three lives. Hit your own double to become a Killer.
- **Elimination.** Reach exactly 301. Landing on another player’s score resets that player to zero.
- **Golf.** Play nine holes. The last dart determines the score for the hole, and you can end your turn early.

Local darts rules vary. The in-app rulebook explains the variants available in Oche Club. X01 checkout suggestions list valid combinations with the darts left. Some routes use fewer darts, and players may prefer other valid combinations.

Players share one device and their data stays on that device. The app runs offline using bundled assets. Barlow Condensed and DM Sans are distributed under the SIL Open Font License, with license files in `src/fonts/`.

## Project structure

`src/engine.js` contains pure functions for game rules and checkout calculations. `src/bot.js` generates a bot visit using the same scoring rules. `src/guidance.js` explains the next target and action based on the current match. `src/app.js` manages the interface and local storage. `server.js` serves the static files directly. `test/engine.test.js` covers game progression, wins, busts and checkout routes.


## Android builds and distribution

The Play Store plan for **Oche Club** is a one-time paid download without ads, accounts, subscriptions or in-app purchases. The project in `android/` bundles the full game using AndroidX WebViewAssetLoader and runs offline without an app server or Internet permission. Use an up-to-date Android System WebView.

```sh
./scripts/android.sh assembleDebug lintDebug bundleRelease assembleRelease
```

Building requires a full JDK 17 or 21 installation, Android SDK 36 and Build Tools 35.0.0. Cloud tools and caches live outside the checkout. The Gradle wrapper is pinned and verified with SHA-256. Install the debug APK directly for testing. Set up publisher signing before distributing a release APK or Android App Bundle.

Play Store publication, publisher signing and testing on physical Android devices are separate steps. Production signing keys belong outside Git. See the [Play Store guide](store/PLAY_STORE.md), [Android and iPhone distribution guide](store/DISTRIBUTION.md) and [privacy policy](PRIVACY.md).

## Direct installs and planned iOS support

`npm run build:web` exports a standalone web app to `dist/`. Host it over HTTPS and install it from an Android browser or through **Safari → Share → Add to Home Screen** on iPhone. The first load requires a connection. After that, the browser caches the game for offline use. The web app is available for self-hosting and has no paywall.

A native iOS version is planned. Building and signing it requires macOS, Xcode and Apple provisioning. For supported ways to install a native build, see the [distribution guide](store/DISTRIBUTION.md) for personal devices, Ad Hoc and regional options.


## Repeatable browser and Android checks

```sh
# Install the compiler and Android SDK in the cloud using checksum-verified downloads.
python scripts/setup-android.py
# Run npm start in a separate terminal first.
npm run test:browser
```

The browser suite uses Chromium at `/usr/bin/chromium` or the executable specified by `CHROMIUM_PATH`. Set `TEST_BASE_URL` to use a different server address. The suite covers all 12 games, their rulebooks, finishes through both input methods, multiple checkout routes, Undo, reload, local deletion and offline play. Screenshots go to the Git-ignored `artifacts/` directory.

Run `node --test test/simulation.test.js` to repeat the gameplay audit. It plays all 25 rulesets from every supported roster size and starter position and checks shared wins, stalled games, and all one- to three-dart X01 checkout totals.

Android lint uses its standard checks with no project-level exclusions or baseline. The toolchain script writes to `/workspace` and accepts the SDK licenses during installation. Add an Android emulator with `python scripts/setup-android.py --emulator` if needed. Test on a physical device before selling the app.


## Score entry and beginner guides

X01 and Count Up open with the same **0–9 calculator layout** shown in the pop-up’s Turn total tab. Enter a complete score or add separate values with **+**. Entering 20 + 19 + 5 shows **44** directly above the keys. Clear resets the whole calculation. Backspace edits values. **Done** records the sum once. A total is a full turn and can only be entered before any individual darts have been recorded. For a double-out checkout, choose **Double out** for a numbered double or **Bullseye (50)** for the centre. A single, triple or outer Bull is a Bust under double-out rules.

The **Dart hits** view uses repeated target taps instead of separate Single, Double and Triple buttons. Tap a number once for single, twice for double or three times for triple, then press **Add dart**. The selected dart is a preview until confirmed. A fourth tap returns to single. Bull cycles between 25 and Bullseye (50), and Miss records zero. The next dart starts with a fresh selection, including when it hits the same number. Extended Cricket shows nine scoring rows, with Double and Triple before Bull. Choose whether a dart counts toward its number or its separate Double/Triple row, then press Add dart; Double and Triple need no number and award closing marks only. Classic Cricket keeps the original seven rows. All target-based modes keep exact field information so marks, closures and wins remain correct.

Tap the **dartboard icon** to open the hit calculator. Choose the exact single, double or triple field on the board, or use the large Bull/Miss buttons, review the dart previews, and press **Done**. Closing this calculator discards its unconfirmed draft. It also has a numeric-total tab for X01 and Count Up. **Bust** in X01/Elimination cancels the whole turn, including any opponent resets.

Every game card has an **ⓘ** rulebook with the aim, rules and an example. X01 shows several legal checkout combinations, including bull routes, when the remaining score is low enough. Only combinations that fit the darts left and finish rule are shown. Six languages follow the device settings, with a saved manual override and English fallback.

## GitHub builds and test downloads

This repository contains the source, Gradle wrapper, fonts and licenses, tests and guides. The versioned Preview APK and web ZIP are available directly from GitHub in [downloads/v1.0.37-alpha.1](downloads/v1.0.37-alpha.1/).

GitHub Actions builds and tests pushes to `main` and pull requests. A `v*-alpha.*` tag also triggers a GitHub prerelease with the APK, web ZIP and checksums when Actions and its token have the required permissions. Check the Actions run for build and publication status. The workflow publishes development downloads through GitHub.

After a local Android build, sign the Preview APK with the dedicated Preview 2 key. Create the snapshot with `npm run package:downloads -- --create-snapshot <tag> --apk <signed-apk>` and verify it with `--verify-snapshot <tag>`. The release workflow uses `--publish-snapshot <tag>` to copy the exact signed files. It checks the signing certificate and source files, and each snapshot stays available at its original version.


## Android installation and local storage

**Oche Club Preview 2** (1.0.37, version code 39) uses the application ID `dk.pigeonarmy.ocheclub.preview2`. Updating from Preview 2 version 1.0.36 keeps saved games and match history. The original Preview, `dk.pigeonarmy.ocheclub.preview`, can stay installed alongside it with its own match history. The production application ID is `dk.pigeonarmy.ocheclub`.

The public Preview 2 signing certificate fingerprint is in `android/preview2-signing-cert.sha256`. Keep the private key and its backup outside Git, and use the same key for updates. Regular CI builds use a temporary debug key. Versioned downloads require the pinned Preview 2 certificate.

GitHub Actions runs `npm run test:android` on KVM-accelerated Android 15 and 16 emulators. The test covers installing alongside the old app, reinstalling with the same certificate, launching the actual Android WebView, all 12 game cards, the calculator and Done, Undo, the number pad and saves after a process restart. Tagged runs test the exact APK before publication.

On Android, Oche Club 1.0.2 and later save games through a local bridge to the app’s private storage. The app confirms each disk write before showing the change. Older Preview games migrate from WebView storage at startup, and deletions persist after a restart. The web version uses localStorage.

The reported Samsung installation error occurred on a fresh install and remains undiagnosed. The automated checks cover the APK and Android runtime. Checking Samsung’s settings for installing apps from files requires the device.

## Language

All 12 rulebooks, goals/examples, controls, calculators, checkout advice, validation, privacy/deletion text and exit dialogs support English, Danish, German, Spanish, French and Brazilian Portuguese. The primary device language selects a supported translation; unsupported languages fall back to English. Portuguese regional variants use the Brazilian translation. The language badge opens System language plus all six native-language names. Manual choices persist separately from scores and survive restart. System restores browser/Android app-language preferences. Android 13+ advertises all six languages in its per-app settings. All catalogues ship in the APK and offline web cache; there is no translation service or runtime language download. `src/locales/` holds the catalogues, and `src/i18n.js` resolves locales and preferences. Player names and saved scores are not translated.

From 1.0.4, a failed save leaves the score, undo state or deletion unchanged and shows an error. Undo retains the last 200 actions so long games keep a bounded save file. The compatibility message also works before modern JavaScript features are available.

## Players and the next game

Every fresh game setup starts with blank name fields. Each player must enter 1–24 characters, with at least one non-space character; surrounding whitespace is trimmed. Rematch preserves the same names, mode and settings while resetting scores and undo. After a win or shared win, choose Rematch, Another mode with the same players, or End session. Continuing shows the named group and pre-fills the next setup; names stay editable, and games that require two players explain when another person must be added. Completed results are saved in Match history. End session clears the active game and undo stack, so the next fresh setup is blank; earlier results and their player names remain in history until deleted.

After entering at least two player names, tap **Shuffle starter** to pick who throws first at random. The rest of the roster follows in its listed order. For a multiplayer rematch, tap **Rematch** and select the player whose dart landed closest to Bull, or tap **Use player order**. To switch modes, tap **Another mode with the same players** on the results screen or in the **End game** menu. Choose the closest player when the Bull chooser opens, then pick and start the next game.

## Interface refresh (Preview 1.0.6)

The scoring interface uses cool light surfaces, slate text, a blue accent, larger active-player scores and touch-sized controls. A visible numeric keypad, a real dartboard calculator button and repeated-tap field entry replace the previous multiplier selector. Player setup, rematches, continuing with the same group, rulebooks, offline scoring and acknowledged local saves remain available.

From Preview 1.0.6, the EN/DA button opens App language: follow the system, English or Dansk. Android reads its system/per-app locale from LocaleManager before creating WebView. An explicit choice is saved separately from the game and persists after restart; returning to System language restores the Android or browser preference. Language changes preserve the saved game and undo history.

## Scores, live guidance and extended rules (Preview 1.0.7)

All player scores appear above score entry, with the active player highlighted. The interface uses a darker slate backdrop and cool gray panels. Every mode explains the current target, what counts, and whether to add a dart, finish the turn or move to the next player. X01 shows its available checkout alternatives beside score entry; a direct double finish does not hide other valid combinations. If only one finish is legal with the darts left, only that finish is shown.

Fresh Around the World games use the extended variant: hit the current numbered target to advance one/two/three targets for single/double/triple. Skips continue through 1–20 → Double → Triple → Bull: D20 leaves Triple and T20 leaves Bull. Any unskipped Double/Triple stage requires its numbered ring; Bullseye does not satisfy a numbered Double stage. Bull or Bullseye must always be hit to win. Classic mode advances one target per hit and goes directly from 20 to Bull.

Fresh Cricket and Cut-throat games use nine rows: 20–15, Double, Triple and Bull. Each row needs three marks. A D20 can count as two marks on 20 **or** one mark on Double; one dart credits one row. Three numbered doubles close Double, and three numbered triples close Triple. The separate Double and Triple buttons award closing marks only, with no extra points. Extra hits on numbered rows and Bull still score normally while an opponent has that row open. Bullseye gives two Bull marks. Classic mode has the original numbers and Bull only.

The setup screen offers Extended and Classic rules. Existing saved games with no variant setting retain Classic rules, including undo and rematch, so an update does not change a match already underway.


## Easier turn entry (Preview 1.0.8)

Around the World has explicit **Double** and **Triple** hit buttons. On numbered targets they record D/T of the current number and apply the selected variant's progression; at the final Double/Triple stages they record the required numbered ring. Bull remains a separate final target. Repeated number taps still work.

Player cards, target boxes, hit buttons, number keys and guidance use larger text, and **Miss** has a darker slate background. X01 **Done** now saves the score and advances to the next player in one action, whether using the regular keypad, dartboard calculator or exact-hit input. Partial calculator visits end on Done; a winning checkout stays on the results screen. Undo restores both the score and player, while failed saves keep the entered score or calculator draft for retry. Bust also completes the X01 turn and identifies whose turn was cancelled.

X01 checkout help shows **up to three** distinct legal routes. Fewer appear only when fewer are possible with the remaining darts and finish rule.


## Themed confirmations (Preview 1.0.9)

End game and Delete saved data use app-styled dialogs instead of browser confirmations. Each dialog clearly names its action and offers Keep playing or Keep data as the initially focused button. Cancel, Escape and Android Back dismiss only the top dialog; cancelling data deletion returns to About. A failed save keeps the confirmation open with an inline error and a retry button, preserving the current scores and player names.

Android Back also uses the same themed dialog when closing the app. Close app finishes only this Android Activity through a narrow local bridge, keeping the saved game for the next launch. The native resource dialog remains a fallback if the packaged app page is unavailable. Confirmations follow the app's English/Danish language setting and work offline.


## Dark surfaces and score averages (Preview 1.0.10)

The entire app now uses a dark navy background, slate panels and lighter text. Player cards, number pads, target buttons, rulebooks, calculators and confirmation dialogs follow the same palette. Android system bars, startup background and the installable web theme use the matching dark colour.

New X01 and Count Up games show each player's **three-dart average** beside the score: points scored ÷ darts counted × 3, displayed to two decimal places. Misses count, and an X01 Bust cancels the turn's points while counting a three-dart visit. Averages update with exact hits and numeric totals, persist with the match, follow Undo, and reset on Rematch.

A normal numeric turn total counts as three darts. When entering a checkout total, choose the actual 1–3 darts used; the app checks that the finish is possible in that count. Exact-hit checkouts already know their dart count. Older saved games retain their scores and names, but cannot have a reliable historical average calculated without dart counts: start a new game or rematch to enable tracking. The About averages disclosure explains this beside the player cards.


## Live calculator total (Preview 1.0.11)

The dartboard calculator shows a large running total above the board, with each dart’s points in an addition such as 60 + 40 + 25 = 125. The total also stays visible with Done while scrolling. The numeric tab updates this footer total on every digit, deletion and Clear. Undo removes the last dart from the sum. These are draft hit totals; Done applies the selected game’s scoring rules.


## Empty Done records zero (Preview 1.0.12)

Done is available without entering a score in the regular keypad, exact-hit X01 entry and the dartboard calculator. An empty or cleared entry records a zero-point visit with three misses. X01 advances to the next player in the same save, and its three-dart average includes the missed turn. Undo restores the score, player and averages; a failed save remains available for retry. Other modes can end an untouched turn using their normal missed-turn rules, including Halve-it’s halving and Golf’s five strokes. Completed games cannot record more turns.


## Cricket scoreboard placement (Preview 1.0.13)

Cricket and Cut-throat Cricket display their target/marks table directly below the player cards and above turn guidance and score entry. The table spans the content width on phones and larger screens. Classic and Extended variants use the same placement.


## Scrollable Cricket status and direct closing marks (Preview 1.0.14)

Cricket/Cut-throat keep the scoreboard below the players in a bounded area that scrolls vertically and horizontally. Player headings and target labels stay visible while scrolling. Selecting, adding and undoing darts preserve both scroll positions. Choose Double or Triple, then Add dart, without choosing a number; three hits close the row and further hits give no points. The calculator offers the same direct one-mark buttons. Numbered targets and Bull retain normal scoring; Classic Cricket retains its seven rows. English/Danish rules and guidance explain this variant.


## Cricket hit markers (Preview 1.0.15)

Cricket and Cut-throat Cricket display one, two and three hits as `x`, `xx` and `xxx`, on every row in Classic and Extended variants. The English/Danish legend uses the same notation. Existing saved mark counts and scoring rules are unchanged.


## Around skips and visible winners (Preview 1.0.16)

Around doubles/triples carry their skips through the final targets: D18 → 20, T18 → Double, D19 → Double, T19 → Triple, D20 → Triple and T20 → Bull. Bull must still be hit. Rules, examples and near-finish guidance explain the sequence in English/Danish. Winning now scrolls to the top and focuses the named winner card, including calculator finishes and restored wins, so it is visible above the scoring controls. The existing Rematch/Another mode/End session choices remain available.


## Cricket scrolling (Preview 1.0.17)

This intermediate bounded-table scrolling change passed browser checks but failed native Android gesture checks and was not published. Preview 1.0.18 restores the full-height table instead.


## Full-height Cricket scoreboard (Preview 1.0.18)

Cricket and Cut-throat show the entire target table in the page again, with no height limit or internal vertical scrolling. Swiping up or down over any target scrolls the whole page. Extra player columns still scroll sideways, with pinned target labels and the horizontal position retained through scoring and Undo. Classic and Extended variants share this layout.


## Cricket target order (Preview 1.0.19)

Cricket and Cut-throat list targets as 15, 16, 17, 18, 19, 20, Double, Triple and Bull. The scoreboard, hit buttons, first-open-target guidance and English/Danish rules use the same ascending order. Classic games list 15–20 followed by Bull. The full-height table and normal page scrolling remain available.


## More offline languages (Preview 1.0.20)

Adds German, Spanish, French and Brazilian Portuguese alongside English/Danish, with automatic primary-device detection, manual overrides, Android app-language registration and localized compatibility/exit messages. All games, rulebooks and scoring screens are translated. Saved games, names, averages and Undo remain intact across language changes. Bust state is stored independently of its translated message, including third-dart busts and restored games.


## Match history (Preview 1.0.21)

The history button in the header opens the latest 200 completed matches, newest first. Search players or game names, expand a result to see every player, winners (including ties), final scores/progress/lives and tracked X01/Count Up three-dart averages. Each result includes its mode, variant and local completion date. History works offline in all six languages and remains available while playing.

Completion and its archive entry use one acknowledged save. Rematches, another mode and End session retain earlier results; repeated reloads do not duplicate them. Undoing a winning action retracts only that result. An older active game keeps playing; the one completed result still available in an old save is imported once with Date unavailable, since its original finish time was never tracked. Older games that were already discarded cannot be recovered.

Match history → Clear match history deletes completed results after confirmation while preserving the current game and pending input. About → Delete all saved data also removes the current game, names and Undo. Deletion survives reload and failed writes remain retryable. History stays in the same native/browser storage snapshot as the game, without separate accounts, network calls or sync.

New results include the throws that ended the game, or identify a result decided at the end of the final round. Numeric X01 checkouts save the entered score and dart count, plus the selected finish type for double-out. Exact-hit entry records the actual fields hit, and previously recorded numbered doubles remain visible in history.


## Cricket win conditions (Preview 1.0.27)

New Cricket matches default to **First to close**: the first player to close all required rows wins immediately, regardless of point totals. This applies equally to every player position, in Classic and Extended modes and through either scoring input. Extra points remain visible but do not decide this house-rule winner. **Scored Cricket** remains selectable at setup and requires all rows closed plus the highest or tied point total. Cut-throat retains its lowest-penalty rule.

The selected win condition appears in the match heading, live guide and saved history, and survives rematches and restarts. Older matches without a stored win condition retain their original scored rule; completed results are preserved. Start a new match to use the new default.

# Oche Club Preview downloads

**Oche Club Preview 2 · 1.0.37**

- [Download Android Preview APK](https://github.com/Pigeonhunt3r/Dart-app/raw/refs/heads/main/downloads/v1.0.37-alpha.1/OcheClub-1.0.37-preview.apk)
- [Download web ZIP](https://github.com/Pigeonhunt3r/Dart-app/raw/refs/heads/main/downloads/v1.0.37-alpha.1/OcheClub-web.zip)
- [Checksums](v1.0.37-alpha.1/SHA256SUMS.txt)
- [Build identity and public signing-certificate fingerprint](v1.0.37-alpha.1/BUILD_INFO.json)
- [Test-release notes](../store/TEST_RELEASE.md)

**Oche Club Preview 2** uses Android package ID `dk.pigeonarmy.ocheclub.preview2`. Updating from Preview 2 version 1.0.36 keeps its saved games and history. The original Preview can stay installed alongside it with its own match history.

Earlier downloads include [Preview 2 version 1.0.36](v1.0.36-alpha.1/), [version 1.0.35](v1.0.35-alpha.1/), [version 1.0.34](v1.0.34-alpha.1/), [version 1.0.33](v1.0.33-alpha.1/), [version 1.0.32](v1.0.32-alpha.1/), [version 1.0.31](v1.0.31-alpha.1/), [version 1.0.30](v1.0.30-alpha.1/), [version 1.0.29](v1.0.29-alpha.1/), [version 1.0.28](v1.0.28-alpha.1/), and [the original Preview 1.0.27](v1.0.27-alpha.2/).

The APK is a debug development build for personal testing. The versioned APK is the canonical download; the release workflow copies its exact bytes and checks its certificate, hashes and current app assets instead of publishing a fresh random-key CI build. Native installation, scoring and immediate process-death persistence checks on Android 15 and 16 must pass before an alpha release is published. Signing keys are never included in Git.

The web ZIP needs HTTPS hosting before browser installation on Android or Safari → Add to Home Screen on iPhone. A native iPhone application is a later milestone.

[GitHub test release](https://github.com/Pigeonhunt3r/Dart-app/releases/tag/v1.0.37-alpha.1) · [Build and native-install results](https://github.com/Pigeonhunt3r/Dart-app/actions)

Version 1.0.2 added acknowledged Android disk saves so the latest score survives an abrupt process stop. The generic Samsung fresh-install error has not yet been reproduced on the user’s phone; no existing-install signature conflict is assumed.

Version 1.0.3 adds English throughout, with Danish selected from device settings. Android also supports its system per-app language setting. Native tests check changing between English and Danish while retaining the saved score.

Version 1.0.5 adds required player names and post-game choices for a rematch, another mode with the same players, or ending the session.

Version 1.0.6 redesigns the interface with a light slate-and-blue palette, large active scores and a visible regular number pad for X01/Count Up. The dartboard icon opens the calculator. Exact-hit entry uses repeated target taps for single/double/triple, followed by Add dart, with no separate multiplier selector.

If the language does not match your phone, use the EN/DA button and select **English**, or **System language** to follow Android. Preview 1.0.6 reads the Android locale service directly and saves optional language choices on the device.

Version 1.0.7 puts all player scores above entry, darkens the background and explains the current target and next action in every mode. Fresh Around the World games allow single/double/triple number skips, then require numbered Double → numbered Triple → Bull. Fresh Cricket/Cut-throat games add separate Double and Triple rows before Bull; each dart credits one selected row. Classic variants remain selectable, and older saved games keep their Classic rules. Available X01 checkout alternatives now appear beside score entry.

Version 1.0.8 adds Around Double/Triple hit buttons, bigger text and a darker Miss button. In X01, Done saves and advances to the next player immediately, with undo and failed-save retry protection. Checkout help shows up to three legal suggestions.

Version 1.0.9 replaces browser End game/Delete confirmations and the normal Android exit prompt with themed app dialogs. Cancel/Back/Escape preserve the game; failed saves keep the dialog open for retry. English and Danish follow the app language.

Version 1.0.10 switches the full interface to dark navy/slate and adds per-player three-dart averages for new X01/Count Up games. Averages include misses and Busts, persist and undo with scores, and use actual checkout dart counts. Existing saved games are preserved; a new game/rematch enables average tracking.

Version 1.0.11 makes the calculator total visible while entering hits: a large sum and addition above the board, plus a total that stays with Done. Numeric totals, backspace, Clear, misses and last-dart Undo update immediately.

Version 1.0.12 enables Done on empty keypad/exact X01/calculator entries. Empty or cleared input counts as three misses and zero points, with the usual X01 player handoff, averages, Undo and save-retry protection. Untouched turns can also be ended in other modes according to their missed-turn rules.

Version 1.0.13 moves the Cricket/Cut-throat scoreboard directly below the players, above guidance and scoring controls, in both Classic and Extended variants.

Version 1.0.14 gives Cricket a bounded scoreboard with vertical/horizontal scrolling, pinned headings/targets and preserved scroll position. Double/Triple entry now needs no number in either scoring view or calculator: one closing mark per hit, three to close, no extra points. Numbered rows and Bull score normally.

Version 1.0.15 displays Cricket/Cut-throat hits as x, xx and xxx for one, two and three hits, with a matching English/Danish legend.

Version 1.0.16 carries Around skips through the Double/Triple stages (D20 → Triple, T20 → Bull), keeps Bull as the required final hit, and automatically brings the named winner card into view after a win or reload.


Version 1.0.17 was not published: its bounded-table scroll handoff passed browser checks but failed native Android gesture checks.


Version 1.0.18 restores the full-height Cricket/Cut-throat table. All target rows appear in the page; swipes over the table scroll the whole page directly. Extra player columns still scroll sideways.


Version 1.0.19 orders Cricket/Cut-throat targets as 15, 16, 17, 18, 19, 20, Double, Triple, Bull in the table, hit buttons and guidance. Classic games use 15–20 then Bull.


Version 1.0.20 adds German, Spanish, French and Brazilian Portuguese. All six languages work offline, follow primary device/Android app language, and can be selected from the language badge. Manual changes preserve saved names, scores and averages.


Version 1.0.21 adds offline match history for the latest 200 completed games. Open the history icon to search players/games and review dates, rule variants, winners, final scores and tracked averages. Rematches and End session keep completed results; Undo corrects a winning result. Clear history preserves the current game, while About → Delete all saved data removes both. All six languages include the history screens.

Version 1.0.22 puts the live X01 turn total directly above the dart buttons and calculator board. Confirmed darts show their running sum and equation; Undo updates both. The numeric calculator total sits immediately above the number pad. Totals stay visible as the controls scroll on small phones.

Version 1.0.23 adds a + key to the numeric calculator. Enter separate scores, such as 20 + 19 + 5, to see the expression and running sum of 44 above the keys. Clear resets the whole calculation; backspace edits values and can return to the previous one. Done records the sum once, with the usual checkout confirmation and Undo.

Version 1.0.24 puts the full calculator layout directly on the main X01/Count Up Number pad screen. Both number pads share the same keys, styling and calculation logic: +, wide 0, Clear, backspace, and the equation/running sum above the keys. Main-pad Done records the sum once; draft values survive rulebook/history use and failed saves, while a saved turn/rematch starts a fresh calculation.

Version 1.0.25 fixes a missed Cut-throat Cricket win: an opponent’s penalty hit can make an already closed player eligible to win. All players are now checked after each hit, so the game ends and the correct result is saved immediately after confirmation. Classic/Extended Cricket history is checked for both entry methods, reload, rematch, Undo, failed-save retry and session ending. The End game dialog explicitly explains when an unfinished result will be discarded.

Version 1.0.26 adds explicit Bull 25/Bullseye 50 choices in Halve-it, with Bull buttons above the calculator board. Bullseye scores on Double and, by default, the requested Triple house rule. Standard numbered-triples-only rules remain selectable; older unfinished Halve-it games adopt the house rule for future play. Cricket/Cut-throat now show successful target hits per three darts (0–3), not marks: T20 plus two misses is 1.00. Each target dart counts once, including selected Double/Triple rows and Bullseye. Counts persist in completed history and support Undo/reload. Start a new Cricket match to track this metric; old games/results without dart counts show —.

Version 1.0.27 makes **First to close** the default Cricket win condition: any player who closes every required row wins immediately, even with fewer points. **Scored Cricket** remains selectable and also requires the highest or tied score. Classic/Extended targets and both input methods support the same rule. The heading, guide and history name the win condition; rematches retain it. Existing matches without this setting keep their original scored rule, and completed results are retained. Start a new match to use the new default.

Version 1.0.28 records winning throws in Match history and lets the closest player to Bull start a multiplayer rematch or a new mode with the same players. It also improves recovery from damaged saves, keyboard hit selection, and offline cache isolation.

Version 1.0.29 adds **Shuffle starter** to multiplayer name entry. It randomly picks the first player, shows their name, and keeps the remaining players in the listed order.

Version 1.0.30 opens the **Closest to Bull** chooser when you tap **Rematch** in a multiplayer game. Tap the closest player's name to give them the first turn, or choose **Use player order**.

Version 1.0.31 also opens the Bull chooser when switching modes with the same players. After picking the next mode, tap **Choose starter**, then tap the player whose dart landed closest to Bull.

Version 1.0.32 opens the Bull chooser as soon as you tap **Another mode with the same players**. This option is available on the results screen and in the **End game** menu. The selected player gets the first turn in the next game.

Version 1.0.33 simplifies the numeric 501 checkout picker to **Double out**, **Bullseye (50)**, and the Bust option. It applies to the main number pad and the calculator's **Turn total** tab.

Version 1.0.34 fixes scoring and feedback issues found while simulating all 12 games. Halve-it keeps Bull at 25 after repeated taps, X01 shows a zero turn total after a bust, confirming existing darts in the calculator preserves Undo, and Killer marks eliminated players as out.

Version 1.0.35 restores the oldest result when Undo retracts a win at the 200-match limit. It also recovers valid completed games from older saves with damaged Undo data, retries saving those results before leaving the game, and honors Clear match history after a failed save.

Version 1.0.36 adds an offline bot opponent to every game. Choose **Play against the bot** in setup to play with one human name.

Version 1.0.37 adds **Easy, Medium, Hard and Expert** bot opponents to all 12 games. Medium plays like the original bot. Rematches keep your level, and new bot results show it in match history.

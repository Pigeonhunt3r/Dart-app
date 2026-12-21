# Validation record

## Preview 1.0.37 bot difficulty

Each of the four levels completes all 25 rulesets against a player who misses every dart. The tests check saved games, Undo snapshots, final results and winning finishes. Over 500 seeded visits per level in Count Up and Around the Doubles, each step up scores more points, misses less often and hits more target doubles.

In 250 simulated 501 double-out games per level, the mean of the per-game three-dart averages was 29.8 for Easy, 50.8 for Medium, 72.3 for Hard and 97.9 for Expert. Individual games vary.

With identical random inputs, Medium matched the 1.0.36 bot on all 5,861 visits in 480 games. The setup controls fit 11 viewport widths from 320 to 1,366 pixels in all six languages. An upgrade from the 1.0.36 web ZIP preserved a finished bot match and its history, then played Count Up offline on Expert.

The mobile browser test checks level selection, save recovery, Undo, rematches, changing games, an offline finish from a legacy save, searching history by level and switching back to human play. The signed Android upgrade test opens a bot result from 1.0.36 at Medium. The native Count Up test selects Expert, restarts the app and checks the level after Undo.

## Preview 1.0.36 bot opponent

Deterministic simulations finish legal bot matches across all 25 rulesets and verify the saved winner and finish. The mobile browser suite covers named setup, shuffled starter, randomized visits, failed-save retry, Undo, reload, rematch, switching games with the bot, and a bot checkout recorded in match history while offline.

The Android smoke test plays a Count Up visit against an actual bot in WebView. It compares the bot's recorded darts with its score, reopens the match after a process stop, and verifies that Undo restores the previous human scoring state.

## Preview 1.0.35 second gameplay audit

On a phone viewport, 50 selected visits across all 25 rulesets were replayed inline, through the calculator, and by starting inline and switching to the calculator after reloading. All 150 runs agreed on the saved game, scores, winner and any archive entry. The calculator checks also verify that draft changes and a draft Undo leave the saved game untouched until Done.

History regressions cover Undo at the 200-match limit, including a failed write and reload. A valid older result can be archived when its Undo data is partly damaged. If the startup write fails temporarily, ending the session or starting another game archives that result in the same save. Clearing history after a failed import keeps the completed scoreboard and still clears the archive across a reload.

The tagged Android smoke test finishes a Shanghai match on Preview 2 version 1.0.34 before installing version 1.0.35 over it. It compares the complete saved state and reopens the closest-to-Bull chooser from the retained result on Android 15 and 16.

## Preview 1.0.34 gameplay simulation

The repeatable engine audit covers all 25 rulesets across the 12 games. It finishes 896 matches spanning every supported roster size and starter position, 420 shared-win matches, 42 early Shanghai wins and 600 seeded matches. It also checks stalled matches, 2,160 X01 checkout and manual-entry cases, 4,032 Around the World and Around the Doubles target attempts, and 3,213 round-specific scoring attempts.

The browser audit finishes every game through both inline entry and the calculator. It checks the winner, archived result, reload and Undo on a phone viewport. The regressions cover Halve-it Bull 25 after repeated taps, X01 turn totals after a bust, Undo after confirming existing darts in the calculator, and out-of-play labels in Killer.

## Preview 1.0.27 Cricket win conditions

New Cricket games default to **First to close**: any player wins immediately after closing every required row, regardless of points. **Scored Cricket** remains selectable and retains the highest-or-tied-score requirement. Both Classic and Extended targets support both rules. The current rule appears in setup, the match heading, live instructions and archived results. Rematches retain the rule; older games and completed records without it retain scored rules. Cut-throat's lowest-penalty condition is unchanged.

All **111 unit tests** and **11 browser suites** pass. New engine coverage plays tied-score closures from every player position in two- and eight-player games, checks lower-score first-to-close wins, scored/legacy lead and tie requirements, immutability and immediate termination. The new browser suite runs Classic/Extended, inline/calculator, first-to-close/scored and tied/behind scenarios. It verifies player 2's name and history winner, failed-save retry, Undo/replay, reload, rematches and old unfinished scored saves. The six-language rulebook checks remain required; the complete translated rulebook keys include both win conditions.

Cricket setup was also checked in all six languages at 320/390px without horizontal overflow. Screenshots under `store/screenshots/1.0.27-*` show the setup and a natural player-2 win at 0 points against player 1's 20. Both were visually reviewed.

Android debug/unsigned release APK/AAB builds, syntax, web export and immutable snapshot verification pass. Lint reports 0 errors and 2 existing warnings. VersionCode 29 native checks add a complete two-player Extended Cricket game using actual controls: player 1 scores 20, player 2 closes all rows at 0 and wins via calculator Done. Checks cover the archived winner and rule, Undo/replay, rematch retention and history after process death. Publication of `v1.0.27-alpha.2` requires the exact signed APK to pass Android 15/16 and published-byte verification.

This records development checks, not commercial store readiness.

The first tag, run [43334863056](https://github.com/Pigeonhunt3r/Dart-app/actions/runs/43334863056), passed Android 15 including the natural second-player win. Android 16 installed/reinstalled the APK and passed its early scoring checks, then failed before a Danish native Back test because `mCurrentFocus` belonged to **Application Not Responding: com.google.android.apps.messaging**. The Oche Club Activity remained resumed and its saved 401/501 state rendered correctly.

Alpha 2 keeps the **exact same APK and web ZIP bytes**. The emulator-only focus helper now recognizes only a focused ANR from the known Launcher or Messaging packages, stops that unrelated package once, and asserts that the app PID and complete saved game stay unchanged. Oche Club ANRs, unknown packages, other unfocused windows and all existing focus/Back assertions still fail normally. Two unit tests cover the package allowlist and refusal to hide app/unknown ANRs. System UI's existing explicit Wait path remains separate. Both Android versions must pass again before publication.

## Preview 1.0.26 Halve-it Bullseye and Cricket hit averages

Halve-it has explicit Bull/Bullseye controls in every round and both calculator shortcuts above its board. Bullseye qualifies on Double and the requested default Bullseye-on-Triple house rule; a selectable standard variant keeps Triple limited to numbered triples. Scoring and both guidance paths share `halveHit`, so the preview and applied score agree. Bullseye remains 50 points and a triple Bull is still invalid. Older unfinished Halve-it games without a variant adopt the house rule for future play; completed legacy records retain standard-rule labels and past scores are not recalculated.

Cricket/Cut-throat track per-player successful target darts in optional `hitStats` counters. Each accepted number/Bull or selected ring-row dart counts once, including closed targets; misses and non-target numbers count zero. `hitAverage` is hits ÷ darts × 3, bounded at 0–3. Ended partial turns count skipped darts as misses; immediate wins retain the actual dart count. Existing games/results without counters retain an unknown average until a new match. The optional counters are copied into history without rejecting older records or changing storage/clear-history semantics.

All **106 unit tests** and **10 browser suites** pass. Added checks cover Double/Triple/Bull scoring and house/standard choices, shared guidance, 1/2/3 hit averages, player-specific weighted totals, ring/Bull/closed-target hits, early turns, wins, missing/invalid old counters, immutable results and reload. The new browser suite plays complete Halve-it games through both input methods, tests failed-save retry/Undo, verifies standard Triple misses, shows 1/2/3 then weighted Cricket averages, checks saved results and legacy migration, and exercises all six languages at narrow widths. Both screenshots were visually reviewed and retained under `store/screenshots/1.0.26-*`.

Android debug/unsigned release APK/AAB builds, lint (0 errors, 2 existing warnings), syntax and web export pass. VersionCode 28 native checks add a complete Halve-it game with Bullseye on Double/Triple/Bull, saved house settings, live 1/2/3 Cricket averages, weighted counters, completed-history averages and process-death persistence. The build job budget increases from 30 to 40 minutes for the extra complete games on both Android versions; all existing assertions and per-check time limits remain required. The immutable `v1.0.26-alpha.1` APK must pass Android 15/16 and published-byte verification before release.

## Preview 1.0.25 Cricket winners and match history

Cut-throat Cricket could leave a match unfinished after an opponent's penalty hit made an already closed player the winner. Only the active player's win conditions were evaluated, so the winning result was never archived. The scorer now evaluates every player after each Cricket-family hit and retains every simultaneous qualifying winner. Existing atomic game/result storage, Undo retraction and history-deletion behavior are unchanged.

Two new engine regressions failed before the fix and passed afterward: an opponent-turn winner (both Classic and Extended) and shared winners from one penalty hit. History units cover natural Cricket/Cut-throat finishes with zero scores, serialized closing marks, off-turn winner identity, reload deduplication and Undo. All **99 unit tests**, **nine browser suites**, syntax and web export pass. Android debug/unsigned release APK/AAB builds and lint pass (0 errors, 2 existing warnings).

The history browser suite now plays four natural ordinary Cricket wins across Classic/Extended and inline/calculator entry, then checks reload, rematch, completed End game and End session retention. It also plays four complete three-player Cut-throat games in which Casey's final hit raises Bo from 0 to 45 while Alex has all targets closed at 20: Alex wins during Casey's turn. These verify failed-save retry, exact winners/scores, Undo/re-win with a corrected completion timestamp, reload and ending the session. Tests use the Bull buttons and choose one of the two equivalent single-number SVG areas explicitly.

The existing End game confirmation now states that ending an unfinished match discards its result; it does not fabricate a winner or archive abandoned games. This text is translated in all six catalogues. The versionCode 27 native smoke adds a complete three-player Extended Cut-throat game using actual controls, then checks the correct archived winner/scores after ending the session and a native process stop. It retains an Android history screenshot. Android 15/16 exact-APK checks and published-byte comparisons remain release gates for `v1.0.25-alpha.1`.

## Preview 1.0.24 matching main and pop-up number pads

The main X01/Count Up Number pad now uses the photographed calculator's layout, display and addition behavior. Both surfaces share the same arithmetic, key markup and styles: 1–9, Clear/backspace at the right, wide 0, tall + and the running expression/sum above the keys. Main-pad Done records that sum through the existing scoring and final-dart checks. Keyboard typing preserves the existing Enter-to-submit shortcut and normal focused help-button behavior.

Local checks passed: 95 unit tests, all nine browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). New main-pad checks exercise 20 + 19 + 5 = 44, backtracking/Clear, keyboard addition, a retained draft across rules/calculator dialogs, failed-save retry, a single saved turn, reset for the next player, Undo and an added-value 141 double-out finish. The history suite now clears history while retaining a pending 60 + 40 calculation and then confirms its full 100 points. An outdated 12-key assertion was updated for the added + key. The average suite caught an Enter/focus regression, which was corrected and rechecked with the visit/history suites.

Computed button styling and grid placement match between the main and pop-up pads at 320/390/412/1440px. The sum remains visible during entry and layouts do not overflow. The main and pop-up screenshots were visually checked and retained as `store/screenshots/1.0.24-main-pad.png` and `store/screenshots/1.0.24-popup-pad.png`.

VersionCode 26 native smoke verifies the main pad's live 44-point sum, equation, unchanged native save before Done, recorded 457 remaining and Undo to 501. It captures the actual packaged main calculator as an Android screenshot. Android 15/16 checks on the immutable `v1.0.24-alpha.1` APK remain release gates; published-asset proof is recorded through `refs/notes/oche-preview-releases`.

## Preview 1.0.23 numeric addition

The numeric calculator supports separate values with + and shows their expression and running sum above the keys. Clear resets all terms; backspace edits the current term and can reopen the previous one. Done records the displayed total through the existing scoring rules. The calculator keeps focus across updates so keyboard digits, + and backspace continue to work.

Local checks passed: 95 unit tests, all nine browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). New browser checks cover 20 + 19 = 39, + 5 = 44, backtracking, Clear, keyboard addition, retained values across calculator tabs, one-save Done, failed-save retry, Undo and a 60 + 57 + 24 double-out checkout. A 390px screenshot was visually checked and retained as `store/screenshots/1.0.23-addition.png`; the sum stays visible and the keypad fits at 320px.

The versionCode 25 native smoke checks addition, the equation, draft-only state before Done, the recorded 39-point visit and Undo in the real WebView. The immutable `v1.0.23-alpha.1` APK must pass Android 15/16 installation and the complete native smoke before release publication. Published-asset proof is recorded in `refs/notes/oche-preview-releases`.

## Preview 1.0.22 live calculator totals

The X01 exact-hit editor shows its confirmed dart sum and equation directly above the hit buttons. The calculator board total now sits immediately above the board, and the numeric total immediately above the keypad. Sticky positioning keeps those totals visible while scrolling the controls; existing draft/Done, Undo and scoring behavior is unchanged.

Local checks passed: 95 unit tests, all nine browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). Browser checks verify 60 + 40 = 100, Undo to 60 and 0, totals directly above their controls, calculator drafts, misses, numeric edits and Done. Additional 320px and 412px phone checks verify both calculator totals remain visible after scrolling. The 390px screenshot was visually checked and retained as `store/screenshots/1.0.22-live-total.png`.

VersionCode 24 native smoke assertions verify the same control placement and live total/Undo in the packaged WebView. Android 15 and 16 checks on the immutable `v1.0.22-alpha.1` APK remain publication gates; release proof is recorded through `refs/notes/oche-preview-releases` after the published bytes match the tested artifacts.

## Preview 1.0.21 match history

Adds a searchable, expandable offline history of the latest 200 completed matches across all modes. Entries retain names/order, winner indices (including ties), final scores/progress/lives, rule options, round and actual X01/Count Up scoring statistics. Dates use the device's locale/time zone. The one completed result still available in an older save is imported once with an unknown-date label; earlier discarded games cannot be recovered.

The winning game and archive entry commit in one native/browser storage snapshot. Stable match IDs distinguish identical rematches. Undo retracts the corrected winning result, reloads do not duplicate it, and End session/mode changes retain completed results. Clearing only the archive preserves the live game and pending keypad input; a marker keeps cleared completed results from returning after restart. Privacy deletion removes all game data. Failed score/save/deletion operations retain acknowledged data and can be retried. All six language catalogues include the history UI and privacy changes. The new module is in the explicit HTTP allowlist, Android assets, web export and v27 offline cache.

Local checks passed: **95 unit tests**, all **nine browser suites**, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). The final history suite additionally passed after the import-date and text-size changes. It exercises natural Shanghai and calculator/numeric X01 finishes, shared Count Up wins, exact averages, escaped names, search, Undo/re-win, independent rematches, reload, failed-write retry, irreversible deletion/tombstones, retained live/draft input, legacy result import and six-language offline layouts at 320/390/1440px. The mobile history screenshot was visually checked and retained as `store/screenshots/1.0.21-history.png`.

The versionCode 23 native smoke adds real saved-history checks after X01/Shanghai finishes, rematch, session ending, a process force-stop/relaunch with no active game and cancellation of history deletion. Android 15/16 exact-APK checks remain publication gates. This cloud machine has no KVM, and the restored environment currently blocks api.github.com at the proxy despite the saved draft allowing it. Git read/write still works. Tagged CI now records successful byte-verified releases in `refs/notes/oche-preview-releases`, or failed job steps/annotations in `refs/notes/oche-preview-failures/<run-id>`, so their results are inspectable through ordinary private Git access. Release publication downloads all four published assets again and compares each byte with the tested artifacts before writing its proof. An isolated local Git/gh fixture verified the note push, unchanged rerun, tampered-asset rejection and failure-annotation record; this is a test of the reporting scripts, not a substitute for native checks.

The immutable `v1.0.21-alpha.1` snapshot verifies exact source assets, versionCode 23 and the unchanged pinned Preview certificate. Native/remote publication evidence is recorded separately after the tagged checks complete. The first tagged run (`41154518629`) passed its browser/build gates and Android 15 match-history, scoring, locale and translated-dialog checks, then read the language directly after reconnecting to a newly started WebView. Its diagnostic showed `about:blank`, an empty body and an empty HTML language. `connectWebView` now waits for the packaged app URL and rendered game/home before returning, preserving the original language/persistence assertions. Alpha 2 uses the exact same signed APK bytes as alpha 1; only the native readiness harness and release references changed. Tagged run `41155872843` then passed the full Android 15 smoke, including all six languages, manual language persistence, debugging recovery and close/relaunch. Android 16 failed before app installation: the emulator log reported only 3506.86 MB free versus 7372.80 MB needed for its default userdata partition. Both test AVDs now use an explicit 2048M data partition, and the first AVD and its no-longer-needed API 35 system image are removed after their completed checks before creating the second. The failure reporter preserves a sanitized emulator-startup excerpt when boot fails. Temporary diagnostic workflows were removed after retrieving the original log. Alpha 3 retains the same signed APK and web ZIP bytes as the first two snapshots.

## Preview 1.0.20 six offline languages

Adds German, Spanish, French and Brazilian Portuguese alongside English and Danish. Each translated catalogue has all 408 entries with matching interpolation placeholders. All current literal UI translation keys are covered. Language resolution uses the primary device language, normalizes regional German/Spanish/French variants and maps Portuguese variants to Brazilian Portuguese. All six choices are available in the in-app picker and Android locale configuration. Manual preferences persist separately from the saved game. The old-WebView compatibility message and native fallback exit strings are localized too.

The catalogues are bundled under `src/locales/`, included in the web server’s explicit public-asset list, Android assets, exported web package and service-worker cache. Checkout fields, SVG accessible names, mode names/tags, finish selectors, Bust buttons and glossary labels now use translations. The one-player scoreboard heading uses the existing singular label. Bust messages are stored in language-independent form so a third-dart Bust without a padded miss remains classified correctly after translation/reload.

Local checks passed: 85 unit tests, all eight browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). The localized suite was rerun after the final wording changes. It checks all 12 rulebooks in each new language, regional selection, translated checkout/calculator/privacy/confirmation content, third-dart Bust/averages, unchanged saved names/state, offline manual/System switching, native-name choices, restored winner translations and fully visible phone result cards. Home/match layouts fit 320, 390, 412 and 1440px. Screenshots inspected: `1.0.20-languages.png`, `1.0.20-spanish.png`, `1.0.20-french-rules.png`, `1.0.20-portuguese.png` in `store/screenshots/`.

Native publication checks additionally switch the exact APK through German, Spanish, French and Portuguese Android locales, translated calculator/Back dialogs, manual Spanish over Portuguese, process-death persistence and return to System/English, with saved names/scores/averages unchanged. Emulator diagnostic queries have bounded retries for the previously observed IME timeouts and clear only the isolated emulator’s unrelated launcher ANR if it blocks app focus. CI uses the runner’s installed Chrome when available, with pinned Playwright Chromium installation as fallback, avoiding the repeated browser-setup stalls. Exact-APK Android 15/16 checks remain required for publication. The first main run exposed an existing reload race in the storage suite: it counted cards before the asynchronously imported app had rendered. Storage reload assertions and the equivalent fresh-session helper now wait for the first card before checking the full count; the exact release run had already passed those browser flows. The first tagged native run reached Portuguese and captured the correctly translated exit dialog, but ADB had dropped the debugger transport and removed its TCP forward. Readiness waits now reconnect once only when that forward is missing and the same app PID is still alive. A deliberate transport-drop check verifies recovery without restarting the app or changing the complete saved game. Alpha 3 reuses the exact same signed APK as alpha 2.

## Preview 1.0.19 ascending Cricket targets

Cricket and Cut-throat show 15, 16, 17, 18, 19, 20, Double, Triple and Bull in the scoreboard and hit buttons. First-open-target guidance and calculator defaults follow the same order. Classic/legacy variants use 15–20 then Bull. English/Danish rule text matches the displayed list. Marks remain keyed by target number/category, so reordering does not move saved hits to another row.

Local validation passed: 84 unit tests, all eight browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). Existing variant assertions verify the complete ascending table/hit-button lists and Classic table. Saved scores, x/xx/xxx marks, full-height page scrolling, eight-player horizontal scrolling, Undo, rematches, languages and full wins still pass. The English phone layout was inspected with all nine targets in order and Close 15 guidance; screenshot: `store/screenshots/1.0.19-cricket.png`.

The immutable snapshot verifies the preserved Preview signer and exact assets. Publication requires Android 15/16 checks, including verification of the ascending numbered rows in the exact APK.

## Preview 1.0.18 full-height Cricket scoreboard

Restores the full-height Cricket/Cut-throat target table requested by the user. All Classic/Extended rows are in the page flow, with no max-height or internal vertical scrolling. Only extra player columns scroll internally; vertical swipes over the table scroll the page directly. Target labels remain pinned horizontally and scoring/Undo preserve the horizontal position.

Local validation passed: 84 unit tests, all eight browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). Browser regression checks verify no vertical table overflow, upward/downward touch and wheel gestures moving the page from the middle of the table, all target rows, eight-player horizontal scrolling, pinned target labels and horizontal position preservation through scoring/Undo. Existing full-game, language, storage and session checks also pass.

The immutable snapshot verifies its existing Preview signer and exact source assets. Publication requires Android 15/16 checks using a real Android touchscreen swipe on the visible Bull row, a check that the touch lands inside the scoreboard, and verification that the full-height table has no vertical overflow while the page scrolls.

## Preview 1.0.17 Cricket scroll handoff

Reproduced a vertical scroll trap: both touch swipes and mouse-wheel input at the table’s bottom left the page fixed at scrollY 101. The Cricket/Cut-throat table now allows normal scroll chaining. Rows scroll first while the table has room; gestures at either edge continue scrolling the page. Horizontal columns, sticky headings and table-position preservation remain available.

Local checks passed: 84 unit tests, all eight browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). The variant suite exercises physical touch and wheel input at both table edges, table-first scrolling, sticky labels and position preservation. A pre-existing dialog reload assertion ran before app startup; both home-page reload checks now wait for the first game card before counting all twelve. The dialog and average suites passed after the wait fix.

The immutable snapshot verifies the preserved Preview signing certificate and exact assets. The first tag failed its new WebView CDP touch-injection check before publication. The second tag uses Android touchscreen input with a visible accessibility target, verifies the touch starts inside the table, and records gesture/scroll diagnostics. Its APK bytes are identical to the first snapshot. The second tag confirmed that the touch reached the scoreboard but did not move the page despite overscroll-behavior auto. Neither 1.0.17 tag was published. Preview 1.0.18 replaces this bounded table with the full-height layout requested by the user.

## Preview 1.0.16 Around skips and visible winners

Reproduced the reported announcement problem through a complete mobile Around game: progress reached 24 and winner was [0], but the result card began about 283px above the viewport while the page remained scrolled to score entry. Completed games now scroll to the top and focus a named, accessible winner panel. This also works after calculator Done and after restoring a saved win.

Extended Around advances through 1–20 → Double → Triple → Bull without capping numbered skips at Double. D18 → 20, T18 → Double, D19 → Double, T19 → Triple, D20 → Triple and T20 → Bull. Bull/Bullseye is still required, unskipped named stages retain their ring requirement, and Classic/legacy rules retain one-target advancement. English/Danish rules, examples and near-finish guidance describe the new skips.

Local validation passed: 84 unit tests, all eight browser suites, syntax checks, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). Tests cover all nine 18/19/20 multiplier combinations, immutable state, ring shortcuts, wrong-number hits, mandatory final bull, guidance examples, UI skip/Undo/reload, natural inline/calculator wins, result visibility/focus, restored wins, Rematch and Classic compatibility. English/Danish calculator-win screenshots confirmed the card is fully in the viewport at scrollY 0 and focused. English screenshots are `store/screenshots/1.0.16-around-skips.png` and `store/screenshots/1.0.16-around-winner.png`.

The immutable snapshot verifies the preserved Preview signing certificate and exact assets. Publication requires Android 15/16 checks including an actual T19 → Triple skip and a visible, focused Around winner in the WebView.

## Preview 1.0.15 Cricket x/xx/xxx hit markers

Cricket and Cut-throat now display one, two and three marks as x, xx and xxx, with a matching English/Danish legend. All Classic/Extended rows share the same display. Saved mark counts and scoring rules are unchanged.

Local checks passed: 82 unit tests, all eight browser suites, syntax, web export, Android debug/unsigned release APK/AAB builds and lint (0 errors, 2 existing warnings). Existing Cricket browser assertions now inspect the actual 20-row cell for xxx after scoring, calculator Done and offline reload. English/Danish visual checks confirmed x/xx/xxx in the table; the English mobile screenshot is `store/screenshots/1.0.15-cricket.png`. The immutable snapshot verifies its existing signing certificate and exact assets. Android 15/16 tests remain publication gates.

## Preview 1.0.14 scrollable Cricket and numberless closing marks

Cricket/Cut-throat use a bounded target table with vertical/horizontal scrolling, sticky player headings and target labels, keyboard focus, a scroll hint, and scroll positions preserved through selection, scoring and Undo. Double/Triple can be recorded without a number in both the main input and calculator. Each hit credits one closing mark to its selected row, capped at three. Extra category hits award no points or penalties; numbered targets and Bull retain normal scoring. English/Danish rules, examples and guidance describe the closing-only rows and avoid suggesting them as scoring targets.

Local validation passed: 82 unit tests and all eight browser suites; syntax, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). Unit coverage includes numberless validation, immutable states/serialized labels, exclusive row credit, closure caps, no extra category points, normal numeric scoring, required closures and correct guidance when no scoring target remains. Browser checks exercise real vertical/horizontal scrolling, sticky labels, numberless inline/calculator input, draft behavior, Undo/reload, full wins and eight-player scroll preservation without page overflow. English/Danish mobile screenshots were inspected; the English screenshots are `store/screenshots/1.0.14-cricket.png` and `store/screenshots/1.0.14-cricket-calculator.png`.

The immutable snapshot verifies the existing Preview signing certificate and exact assets. Tagged APK publication requires Android 15/16 checks, including bounded native Cricket scrolling and direct Double/Triple entry through the actual WebView.

## Preview 1.0.13 Cricket scoreboard placement

Cricket and Cut-throat Cricket now show their marks table directly beneath the player cards and above guidance and score entry. The table occupies the full content width on small and large screens. Existing target rows, marks, scoring and saved-game behavior are unchanged.

Visual layout checks passed at 320, 390, 412, 768 and 1440px, with the player cards before the table and the table before scoring controls. Classic/Extended Cricket and Cut-throat variants passed on phone/desktop; an eight-player Cut-throat layout with long names kept horizontal table scrolling inside its container without page overflow. The mobile screenshot is `store/screenshots/1.0.13-cricket.png`.

Local checks passed: 77 unit tests, all eight browser suites, syntax checks, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). The immutable snapshot verifies the preserved Preview certificate and exact bundled assets. Exact tagged-APK Android 15/16 checks remain publication gates.

## Preview 1.0.12 empty Done records zero

Done remains enabled without a typed total or recorded dart in the keypad, exact-hit X01 view and dartboard calculator. Empty/cleared input becomes three misses, with zero credited points and correct X01/Count Up averages. X01 saves and changes player once. Partial turns keep their existing hits; numeric Done can also finish those turns. Other modes can end an untouched turn while applying their own missed-turn rules, including Halve-it and Golf.

Local validation passed: 77 unit tests, all eight browser suites, syntax checks, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). Focused visit checks cover blank/cleared/backspaced totals, keyboard Enter, pending/unconfirmed hits, empty board/numeric calculators, last-dart Undo back to empty, partial X01/Count Up turns, failed-save retry, Undo/reload, all 12 mode calculators and all 12 empty turn finishes. The tagged APK must also pass Android 15/16 zero-entry checks on all four X01 entry paths before publication.

## Preview 1.0.11 live calculator total

The dartboard calculator displays a large live total and the per-dart addition above the board. The total remains with Done while scrolling, including on a 320px phone. Numeric entry, backspace, Clear, Miss and last-dart Undo update the total; switching input tabs shows the active draft’s total. Closing or editing a draft does not write a score until Done.

Local checks passed: 77 unit tests, all eight browser suites, JavaScript syntax, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). Calculator browser checks cover 0 → 60 → 100 → 125, Undo/Miss, the addition, draft-only saves, tab changes, numeric editing and narrow-screen scrolling/overflow. An English 390px screenshot is in `store/screenshots/1.0.11-calculator-total.png`; the full browser suite also exercises Danish. The immutable snapshot verifies the preserved Preview certificate and exact source assets. Exact tagged-APK Android 15/16 tests gate publication and check live board/numeric totals in the Android WebView. The initial 1.0.11 CI runs passed calculator totals, scoring and saved-game recovery but timed out awaiting native focus after the Danish locale relaunch. The harness now explicitly keeps the isolated emulator display awake and dismisses its keyguard before launch; physical Back still requires a resumed, focused app window. Failure annotations also include native focus and power state. The next tag reuses the same signed APK bytes.

## Preview 1.0.10 dark surfaces and averages

This revision changes the entire interface and Android/web shell to dark navy/slate surfaces. New X01/Count Up games track per-player three-dart averages with immutable scores: misses, Bust, numeric totals, partial visits, actual checkout dart counts, Undo, reload and Rematch. Older saves remain playable without fabricated historical averages.

Local validation passed: **77 unit tests** and all **eight browser suites**, JavaScript syntax, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). Tests cover independent player averages, live/exact/manual scoring, zero-point darts, natural/explicit/numeric Bust, failed saves, Undo, reload, short exact/manual checkouts, Count Up, Rematch and honest legacy-save handling. English/Danish average formatting and checkout count fields pass. Keyboard checks verify that Enter opens focused average help without submitting a typed score, while the scoring shortcut still works when focus is outside controls.

Visual checks covered home, setup, scoring, calculators, rules and confirmations in English/Danish at 320, 390, 412 and 1440px without overflow. Text/control contrast passed; body and Android/web shells use #101827. The immutable 1.0.10 snapshot verifies its preserved signing certificate and exact source assets. Exact tagged-APK Android 15/16 checks remain release gates. Historical results below describe earlier revisions.

## Preview 1.0.9 themed confirmations

End game, data deletion and normal Android app closing now use app-styled dialogs. Browser checks cover cancellation, Escape, focus containment/restoration, nested Back handling, failed writes with retry, English/Danish text, and absence of browser JavaScript prompts. Native checks exercise real Android Back, cancelling exit/end-game, confirming Activity close and restoring the saved match on relaunch.

Local validation passed: **67 unit tests**, all **seven browser suites**, JavaScript syntax, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). Confirmation layouts fit 320, 390 and 412px, with 48px buttons, keyboard focus containment, reduced-motion support and English/Danish labels. The immutable 1.0.9 snapshot verifies its preserved signing certificate and exact bundled source assets.

The exact tagged APK must pass Android 15 and 16 installation, scoring, themed-dialog, close/relaunch and persistence checks before release publication. Historical results below describe earlier revisions.

## Preview 1.0.8 turn entry and readability

This revision adds explicit Around Double/Triple buttons, larger scoring text and a darker Miss button. X01 Done commits the score and next player in one saved action; partial calculator visits, exact hits, numeric totals, Bust, undo and failed-save retries share the new flow. Checkout help is capped at three distinct legal routes.

Local validation passed: **67 unit tests**, all **six browser suites**, JavaScript syntax, web export, Android debug/unsigned release APK/AAB builds, and lint (0 errors, 2 existing warnings). Browser fault tests verify that calculator Done keeps the draft on failed save, retries once, persists the next player, and restores score/player with one Undo. Exact-hit Done, numeric totals, Bust, winning checkouts, Around shortcuts and three-route limits pass. English/Danish layouts fit at 320, 390, 412 and 1440px, including 24-character names; Miss text contrast is 8.02:1. The immutable 1.0.8 snapshot verifies its preserved signing certificate and exact bundled source assets.

The exact tagged APK must pass Android 15 and 16 before release publication. Native exit-dialog checks wait for the resumed app window, keyboard dismissal and accessibility readiness before sending Back, and capture window/input evidence on failure. Historical checks below describe earlier versions.

## Preview 1.0.7 scores, guidance and rule variants

This source revision puts every player's score above entry, uses darker slate/gray surfaces, and adds live target/action guidance for all 12 modes. Fresh Around the World games use multiplier skips followed by numbered Double, numbered Triple and Bull. Fresh Cricket/Cut-throat games add separate Double/Triple rows with one-row-per-dart credit. Classic variants remain selectable, and older saved games retain Classic behavior through undo and rematch. Available X01 checkout alternatives now appear beside entry instead of being reduced to a two-route preview.

Local validation passed: **62 unit tests**, all five browser suites, JavaScript syntax, web export and Android debug/unsigned release APK/AAB builds. Lint reports 0 errors and 2 warnings. Tests cover the new progression, nine-row closures/points, exclusive category credit, legacy rules/rematches, top scores and dynamic guidance. Visual checks found no horizontal overflow at 320, 390, 412 and 1440px. The exact snapshot and tagged Android 15/16 checks remain publication gates. Do not treat historical results below as validation of this new source revision.

## Preview 1.0.6 redesign checks

The redesigned interface adds a visible standard keypad to X01/Count Up, a real dartboard calculator launcher and repeated-tap exact-field selection. New browser/native checks cover a pending single/double/triple selection before Add dart, Bull/Bullseye cycling, scoring after confirmation, failed-save retries and an empty selection after rematch. The existing full-game, rulebook, checkout, storage, language and session suites remain required. Native versionCode 7 checks exercise the regular keypad and repeated-tap entry in the real Android WebView.

Local checks passed: 43 unit tests and all four browser suites; debug APK, unsigned release APK/AAB and lint (0 errors, 2 warnings). Browser checks cover inline keypad clearing/backspace, invalid totals, required final-double confirmation, repeated-tap exact darts, failed-save retries, system/manual language choices and preserved games. Layout checks found no horizontal overflow at 320, 390, 412, 915 and 1440px. Android 15 and 16 passed in [tag run 39826917350](https://github.com/Pigeonhunt3r/Dart-app/actions/runs/39826917350) and [main run 39826906805](https://github.com/Pigeonhunt3r/Dart-app/actions/runs/39826906805). All four published [1.0.6 assets](https://github.com/Pigeonhunt3r/Dart-app/releases/tag/v1.0.6-alpha.2) matched the committed snapshot byte-for-byte.

## Confirmed local baseline: Preview 1.0.5

- Frozen-lockfile npm installation, JavaScript syntax and **42 unit tests: 42 passed, 0 failed, 0 skipped**. Covers all game modes, checkout routes, totals, Bust, storage migration/failure/deletion and language selection.
- Danish browser regression: all 12 games and rulebooks, checkout victory, calculator, numeric totals, undo, privacy deletion, mobile layout and offline play.
- English browser regression: all 12 rulebooks, goals/examples, numeric Done, checkout victory, saved names, privacy deletion and offline reload. Also checks Danish device locale, English fallback for German and Android app-locale priority over browser locale.
- Session browser checks: all 12 fresh name prompts; blank/whitespace rejection; trimmed one-character names; escaped carried names; rematch options, scores, undo and multiplier reset; a different mode with the same roster; Back/reload recovery; ending/deleting names; a solo roster adding a second player for Killer.
- Storage UI fault checks: failed game start, score, undo and privacy deletion retain the previous state, retries succeed, deletion survives reload, and a 120-turn game retains 200 undo actions and can still undo.
- The classic compatibility bootstrap parses as ES5; English and Danish update messages appear when modern WebView features are unavailable.
- Android debug APK, unsigned release APK and unsigned release AAB build with SDK/target 36, JDK 21 and checksum-pinned Gradle 8.13. Android lint: **0 errors, 2 warnings** (newer AndroidX Activity available, JavaScript required for packaged assets). No lint baseline or disabled errors.
- APK signatures, ZIP integrity, alignment, identity, preserved Preview certificate and exact bundled web assets are verified during snapshot creation. No native `.so` libraries or ABI restriction, Internet permission or billing permission.
- PWA export contains only public app assets. No public web deployment or native IPA is included.

## Confirmed native baseline: Preview 1.0.2

GitHub Actions [39765506469](https://github.com/Pigeonhunt3r/Dart-app/actions/runs/39765506469) and [39765506572](https://github.com/Pigeonhunt3r/Dart-app/actions/runs/39765506572) passed installation and scoring on accelerated API 35 and 36 emulators. The exact immutable APK installs, reinstalls, opens all 12 game cards, records dartboard hits and numeric totals, supports undo and retains score 401 after immediate force-stop/relaunch. [Preview 1.0.2](https://github.com/Pigeonhunt3r/Dart-app/releases/tag/v1.0.2-alpha.1) was published after its tagged checks passed.

The preceding Preview 1.0.1 diagnosis failed specifically at **process-death persistence**: score 401 was displayed before the stop, then reopened at 501. Private SharedPreferences commits in 1.0.2 fixed that independently confirmed defect. Storage is exposed only through fixed-purpose load/save methods; 1.0.3 adds a read-only locale method. Navigation and requests remain restricted to packaged assets.

## Preview 1.0.5 native session checks

The native smoke enters required names, checks post-game rematch, carrying players into another mode and ending the session. It also changes the Android app language to Danish, checks score 401 and translated controls, opens the real Danish exit dialog, then switches to English and rechecks the score. Both API 35 and 36 must pass on the exact tagged APK before release. Both passed in [tag run 39797831263](https://github.com/Pigeonhunt3r/Dart-app/actions/runs/39797831263) and [main run 39797828746](https://github.com/Pigeonhunt3r/Dart-app/actions/runs/39797828746). All four published 1.0.5 assets were downloaded and matched the committed snapshot byte-for-byte.

## Samsung device report

The user has a Galaxy S24+ on the latest software Samsung offered them, with no previous installation and Auto Blocker off. Their generic “App not installed” message has not been reproduced on that phone. A signing conflict between original alpha distributions was real, but does not explain their confirmed fresh install. Emulator/static checks do not validate Samsung’s file-installer behavior.

## Remaining publication work

- Full matches and accessibility, rotation, large fonts, airplane mode and upgrade testing on real phones.
- Final UI artwork and logo, publisher-owned commercial signing, account/merchant setup, support identity, price, hosted privacy policy, store screenshots and Play declarations/review.
- Later native iOS project, macOS/Xcode, Apple provisioning, signing and iPhone testing. Current iPhone support is the PWA after HTTPS hosting.
- Direct web sales/payment, public web hosting, IPA distribution and store submission have not been performed.

The cloud machine has no KVM. Its original software-emulator attempt did not complete boot and was stopped. Successful native results above come from GitHub’s accelerated emulators. Runtime processes do not survive environment snapshots.


The alpha 3 tagged run (`41159018837`) again passed Android 15 and removed the first AVD/system image, increasing Android 16's available disk from 3506.86 MB to 7083.88 MB. Its system image still required 7372.80 MB even with `disk.dataPartition.size=2048M`; that request cannot shrink this image's initial userdata partition. The ineffective override was removed. After all builds, CI now removes unused NDK/CMake toolchains (this project contains no native C/C++ build), reports disk availability and retains the first-device cleanup. The alpha 4 APK is byte-identical to the earlier 1.0.21 snapshots. Both actual Android test gates remain required.


Alpha 4 (`41160865283`) stopped during SDK installation, before the Android 15 emulator started: `Error on ZipFile unknown archive` while preparing Google's system image. CI now preinstalls each image with SDK-manager verification and at most three attempts, removing partial package/download data between failed attempts. It preserves TLS/archive verification and fails if a verified image cannot be installed. The failure note includes logs for SDK preparation and other emulator-step failures as well as boot timeouts. The helper refuses cleanup outside GitHub Actions. Alpha 5 retains the same APK bytes; only test setup and diagnostics changed. The temporary diagnostic workflow was removed again.


Alpha 5 (`41161928749`) passed Android 15 and successfully booted/installed/exercised the APK on Android 16. During its Danish locale check, Android's own `com.android.systemui` ANR dialog stole native focus while the Oche Club page remained loaded with the correct saved score/language. The Back precondition now selects the real framework Wait button only for this named System UI dialog, at most once per focus wait, and verifies the Oche Club PID and entire stored game remain unchanged. Our own ANRs are never dismissed; native focus, Back behavior and all original app/persistence assertions remain required. Alpha 6 reuses the same APK bytes.

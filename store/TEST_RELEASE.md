Oche Club Preview 1.0.20 — Six offline languages.

- **OcheClub-1.0.20-preview.apk**: signed Android Preview for Android 8.0+ with an updated Android System WebView.
- **OcheClub-web.zip**: installable web app after HTTPS hosting, including iPhone Add to Home Screen. No native iPhone IPA is included.
- **BUILD_INFO.json / SHA256SUMS.txt**: public build identity, signing-certificate fingerprint and checksums.

Adds **German, Spanish, French and Brazilian Portuguese** alongside English and Danish. The six languages include all 12 rulebooks, live guidance, calculators, checkout help, validation, results, confirmations and privacy text. All translations ship in the app and offline web cache.

The language follows the primary device language or Android per-app language. Use the language badge to choose a saved override or return to System language. Regional German/Spanish/French variants select their matching translation; Portuguese variants use Brazilian Portuguese. Language changes retain player names, the complete saved game, Undo and averages. Bust state is independent of translated wording, including a bust on the third dart.

Cricket and Cut-throat show all target rows in the page again. There is no internal vertical scrollbar or fixed-height table window. Swiping up or down over the scoreboard scrolls the whole page directly. Extra player columns still scroll sideways, with pinned target labels and the horizontal position preserved through scoring and Undo. Classic and Extended variants share this behavior.

Around skips through Double/Triple, required final Bull, visible winner announcements, Cricket x/xx/xxx hit markers and numberless closing marks remain available.

Dark navy/slate surfaces and per-player three-dart averages for X01/Count Up remain available. Existing saved games retain their scores and names.

Six-language support, all 12 modes/rulebooks, top player scores, Around Double/Triple buttons, one-step X01 Done, up to three legal checkout routes and themed confirmations remain available offline.

The Preview ID is `dk.pigeonarmy.ocheclub.preview` (versionCode **22**). Earlier Preview versions update in place with the preserved Preview signing key. The original alpha app uses a separate ID. Names and saved games stay on the device; there are no ads, accounts, subscriptions or network permission. Signing keys are never included in Git.

Publication requires the exact immutable APK to pass Android 15 and 16 installation, direct page scrolling from a touch swipe over the full-height Cricket table, scoring, averages, all four new Android locales, persistent manual language overrides, translated confirmations, close/relaunch and persistence checks. The workflow publishes the tested bytes without rebuilding or re-signing them.

This is a development preview. Commercial signing, store submission, broader real-device testing and the later native iPhone app remain separate milestones.

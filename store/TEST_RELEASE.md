# Oche Club Preview 2 · 1.0.34

Simulations covered all 12 games and 25 rulesets. This release fixes four issues found during the audit.

- Repeated taps on Bull in Halve-it select 25 points. Use the separate Bullseye button for 50.
- A busted X01 visit shows zero as its turn total.
- Confirming already recorded darts in the calculator preserves the Undo step for the last real action.
- Eliminated Killer players are marked as out.

This version updates **Oche Club Preview 2** version 1.0.33 in place and keeps its saved games and match history. The original Oche Club Preview can stay installed alongside it.

- **OcheClub-1.0.34-preview.apk** is the signed Android Preview for Android 8.0+ with an updated Android System WebView. The package ID is `dk.pigeonarmy.ocheclub.preview2` and the version code is **36**.
- **OcheClub-web.zip** is the installable web app. Host it over HTTPS for installation through an Android browser or Safari’s Add to Home Screen on iPhone.
- **BUILD_INFO.json and SHA256SUMS.txt** identify the source, public signing certificate, and checksums.

GitHub Actions verifies the exact signed APK on Android 15 and 16 before publishing the development prerelease.

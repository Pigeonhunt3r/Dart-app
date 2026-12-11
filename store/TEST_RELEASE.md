# Oche Club Preview 2 · 1.0.35

This release improves match history after a second audit of all 12 games and 25 rulesets.

- Undoing a win restores the oldest result it displaced when history was full, even after reopening the app.
- A valid finished game from an older save still appears in history if part of its Undo stack is damaged.
- If saving an older result temporarily fails, the app retries when you switch modes or end the session.
- Clear match history keeps the current scoreboard and removes completed results, including any result pending after a failed save.

This version updates **Oche Club Preview 2** version 1.0.34 in place and keeps its saved games and match history. The original Oche Club Preview can stay installed alongside it.

- **OcheClub-1.0.35-preview.apk** is the signed Android Preview for Android 8.0+ with an updated Android System WebView. The package ID is `dk.pigeonarmy.ocheclub.preview2` and the version code is **37**.
- **OcheClub-web.zip** is the installable web app. Host it over HTTPS for installation through an Android browser or Safari’s Add to Home Screen on iPhone.
- **BUILD_INFO.json and SHA256SUMS.txt** identify the source, public signing certificate, and checksums.

GitHub Actions verifies the exact signed APK on Android 15 and 16 before publishing the development prerelease.

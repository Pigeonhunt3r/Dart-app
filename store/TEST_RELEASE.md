# Oche Club Preview 2 · 1.0.28

**Install alongside your original Preview.** On Android this build appears as **Oche Club Preview 2**. Keep the original app installed to access its saved games and match history. Preview 2 starts with empty local storage.

- **OcheClub-1.0.28-preview.apk** is the signed Android Preview for Android 8.0+ with an updated Android System WebView. The package ID is `dk.pigeonarmy.ocheclub.preview2` and the version code is **30**.
- **OcheClub-web.zip** is the installable web app. Host it over HTTPS to install through an Android browser or Safari’s Add to Home Screen on iPhone.
- **BUILD_INFO.json and SHA256SUMS.txt** identify the source, public signing certificate, and checksums.

Match history shows the winning throws when recorded, including an exact finishing double. A result decided at the end of the final round is marked as such. For multiplayer rematches and another mode with the same players, select who threw closest to Bull to start.

This build also improves recovery from damaged saves, keeps keyboard focus during repeated hit selection, and isolates the offline cache for each web app scope.

GitHub Actions verifies the exact signed APK on Android 15 and 16 before publishing the development prerelease.

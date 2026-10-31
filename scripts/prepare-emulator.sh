#!/usr/bin/env bash
set -euo pipefail

# The hosted runner owns these disposable SDK downloads. Never clear a personal
# Android SDK's temporary files when this helper is called outside CI.
[[ "${GITHUB_ACTIONS:-}" == true ]] || { echo 'Run this helper only in GitHub Actions.' >&2; exit 1; }
case "${1:-}" in 35|36) oche_api="$1";; *) echo 'Expected Android API 35 or 36.' >&2; exit 1;; esac
oche_sdkmanager="${ANDROID_HOME:?}/cmdline-tools/latest/bin/sdkmanager"
oche_image="system-images;android-${oche_api};google_apis;x86_64"
"$oche_sdkmanager" --licenses < <(yes) > /dev/null

for oche_attempt in 1 2 3; do
  if "$oche_sdkmanager" --install "$oche_image"; then
    exit 0
  fi
  if [[ "$oche_attempt" == 3 ]]; then
    echo "Could not install a verified Android ${oche_api} image after three attempts." >&2
    exit 1
  fi
  echo "Retrying Android ${oche_api} with a fresh SDK download after attempt ${oche_attempt}."
  "$oche_sdkmanager" --uninstall "$oche_image" || true
  rm -rf -- "${ANDROID_HOME:?}/.temp"
  sleep 2
done

#!/usr/bin/env bash
set +x
set -euo pipefail

for variable in ARTIFACT_DIR RUNNER_TEMP ANDROID_HOME JAVA_HOME ANDROID_KEYSTORE_BASE64 ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_ALIAS ANDROID_KEY_PASSWORD; do
  if [[ -z "${!variable:-}" ]]; then
    echo "Missing environment variable: $variable" >&2
    exit 1
  fi
done

run_signer() {
  local operation=$1
  shift
  if ! "$@" >/dev/null 2>&1; then
    echo "$operation failed" >&2
    exit 1
  fi
}

umask 077
OUTPUT_DIR="$PWD/dist/android"
SIGNING_DIR=$(mktemp -d "$RUNNER_TEMP/pear-android.XXXXXX")
trap 'rm -rf "$SIGNING_DIR"' EXIT
BUILD_TOOLS="$ANDROID_HOME/build-tools/36.0.0"
KEYSTORE="$SIGNING_DIR/upload.keystore"
printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$KEYSTORE"

"$BUILD_TOOLS/zipalign" -f -P 16 4 "$ARTIFACT_DIR/App.apk" "$SIGNING_DIR/aligned.apk"
run_signer "APK signing" "$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" --ks-key-alias "$ANDROID_KEY_ALIAS" \
  --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD \
  --out "$SIGNING_DIR/App.apk" "$SIGNING_DIR/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose "$SIGNING_DIR/App.apk"
"$BUILD_TOOLS/zipalign" -c -P 16 4 "$SIGNING_DIR/App.apk"

run_signer "App bundle signing" "$JAVA_HOME/bin/jarsigner" \
  -keystore "$KEYSTORE" -storepass:env ANDROID_KEYSTORE_PASSWORD -keypass:env ANDROID_KEY_PASSWORD \
  -digestalg SHA-256 -signedjar "$SIGNING_DIR/App.aab" "$ARTIFACT_DIR/App.aab" "$ANDROID_KEY_ALIAS"
run_signer "App bundle verification" "$JAVA_HOME/bin/jarsigner" -verify -strict \
  -keystore "$KEYSTORE" -storepass:env ANDROID_KEYSTORE_PASSWORD "$SIGNING_DIR/App.aab"
cp "$ARTIFACT_DIR/build-metadata.json" "$SIGNING_DIR/build-metadata.json"
mkdir -p "$OUTPUT_DIR"
mv "$SIGNING_DIR/App.apk" "$SIGNING_DIR/App.aab" "$SIGNING_DIR/build-metadata.json" "$OUTPUT_DIR/"

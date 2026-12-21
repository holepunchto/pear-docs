# Mobile test tracks

Run **Build Mobile** in the builder or **Build** in the React Native app. Use the same repository and workflow for successive releases. Each workflow has its own build counter and artifacts.

| Selection                     | Result                                                                                                          |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Defaults                      | Build the OTA archive only.                                                                                     |
| `native`                      | Also build an unsigned iOS archive and Android arm64 APK and AAB.                                               |
| `sign`                        | Build and sign native apps. Download `<name>-ios` (IPA) and `<name>-android` (APK and AAB) from the run.        |
| `publish`                     | Build, sign and submit the IPA to App Store Connect for TestFlight and the AAB to Google Play internal testing. |
| `publish` with `build_run_id` | Submit existing signed artifacts without checking out or rebuilding the app.                                    |

`<name>` is the app repository name without the owner. Select one or both platforms with `build_ios` and `build_android`. Signing and publishing each imply a native build. A fresh submission waits for all selected builds and signatures to succeed. Neither store receives a public release.

To review a build first, run with `sign` enabled and `publish` off. Inspect the signed artifacts and their `build-metadata.json`. Within 14 days, enable `publish` and enter the numeric ID from that successful run’s `actions/runs/<id>` URL in `build_run_id`. Choose only platforms signed in that run. The original source, update link and build numbers are preserved.

## App setup

1. Register the app in App Store Connect and Play Console. In `app.json`, replace the selected platforms’ `com.anonymous.*` defaults in `expo.ios.bundleIdentifier` and `expo.android.package`. Finish any required initial Play Console upload.
2. Set `package.json` version to `major.minor.patch` with components from 0 to 999. The template’s prerelease suffix is rejected for signing. Configure the [public upgrade link](README.md#run-a-build).
3. Check that the next build number exceeds the previous store upload. The workflow sets the iOS build number and Android version code to `github.run_number * 100 + github.run_attempt` in the temporary Expo config. Run 42, attempt 2 produces 4202. Start a new run for a new build.

## Release credentials

Create a protected GitHub environment named `release` in the repository **where you start the workflow**. Restrict its deployment branches and review the selected source before approval. The app build runs without release credentials. Separate signing jobs check out the builder’s own revision. Submission jobs download signed artifacts only.

Add environment secrets for the selected platforms. Unsigned builds need none of these.

| Step            | Secret                            | Value                                                                                                             |
| --------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| iOS signing     | `IOS_CERTIFICATE_BASE64`          | Base64 Apple Distribution certificate and private key exported as a .p12                                          |
|                 | `IOS_P12_PASSWORD`                | Certificate export password                                                                                       |
|                 | `APPLE_TEAM_ID`                   | Apple Developer team ID                                                                                           |
|                 | `IOS_PROVISIONING_PROFILE_BASE64` | Base64 App Store provisioning profile matching the bundle ID, team and certificate                                |
| TestFlight      | `APPLE_API_KEY_ID`                | App Store Connect API key ID with upload access                                                                   |
|                 | `APPLE_API_ISSUER_ID`             | API issuer ID                                                                                                     |
|                 | `APPLE_API_PRIVATE_KEY_BASE64`    | Base64 .p8 private key                                                                                            |
| Android signing | `ANDROID_KEYSTORE_BASE64`         | Base64 Play upload keystore                                                                                       |
|                 | `ANDROID_KEYSTORE_PASSWORD`       | Keystore password                                                                                                 |
|                 | `ANDROID_KEY_ALIAS`               | Upload key alias                                                                                                  |
|                 | `ANDROID_KEY_PASSWORD`            | Upload key password                                                                                               |
| Google Play     | `GOOGLE_SERVICE_ACCOUNT_JSON`     | Raw service account JSON with Android Developer API access and permission to release this app to internal testing |

The iOS helper supports a single application with one distribution profile. Apps with extensions need additional signing configuration. Play receives the AAB on the `internal` track. Manage TestFlight tester groups and invitations in App Store Connect.

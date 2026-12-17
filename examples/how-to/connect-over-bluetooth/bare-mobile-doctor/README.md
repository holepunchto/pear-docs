# bare-mobile-doctor (documentation snapshot)

Vendored from [holepunchto/bare-mobile-doctor](https://github.com/holepunchto/bare-mobile-doctor),
branch **`main`**, at commit `b213b80`
([tree](https://github.com/holepunchto/bare-mobile-doctor/tree/b213b80cb072e379c13e268b7ec7dd8a587098c0)).
Apache-2.0, Copyright 2025 Holepunch Inc (see upstream `LICENSE` and `NOTICE`).

Upstream has since renamed the repository to `holepunchto/bare-native-doctor` (its `package.json` name changed to match). This snapshot keeps the old directory name, but `package.json` is copied as-is, so its package name is `bare-native-doctor`. The guide links rely on GitHub redirecting the old repository URL.

Only the files behind the Bluetooth chat screen are vendored. They back code imports in the guides under
`content/bare/how-to/connect-over-bluetooth/` (via
`file=<rootDir>/examples/how-to/connect-over-bluetooth/bare-mobile-doctor/…#L…`):

- `bare/bluetooth.js`: the Bare worklet. Advertises and scans, hands out its L2CAP PSM through
  a readable characteristic, and runs the chat over the L2CAP channel.
- `app/views/bluetooth/BluetoothTests.tsx`: the React Native screen that requests the Android
  permissions, starts the worklet and talks to it over IPC.
- `app.json`: the iOS usage description and the Android permissions.
- `package.json`: the `gen:bluetooth` bundling script and the dependency versions.
- `scripts/link.mjs`: links the worklets' native addons with `bare-link`.

Two deviations from upstream, both for `bare-link` 5.0.0, which removed presets and requires
`xcframework: true` to link the iOS device and simulators together. Preserve them when refreshing,
until upstream moves to `bare-link` 5:

- `scripts/link.mjs` passes `hosts` and `xcframework` where upstream passes `preset`. The iOS hosts
  are `ios-arm64`, `ios-arm64-simulator` and `ios-x64-simulator`, the Android hosts `android-arm`,
  `android-arm64`, `android-ia32` and `android-x64`, which are the hosts of the old `ios` and
  `android` presets.
- `package.json` depends on `bare-link` `^5.0.0` instead of `^4.0.1`. Its `dev:*`, `build:*` and
  `native:*` scripts are upstream's: they call `bark` for the native app under `native/`, which
  this snapshot does not vendor, so they were not tried here. Its `imports` map (`#modules`) is also
  upstream's and points into `native/`.

This is a partial, documentation-only snapshot, so it is not runnable on its own: the rest of the
app (other screens, assets, native projects) stays upstream. It needs two physical phones and a
radio, so it is not in `scripts/test-examples.ts`.

## Refreshing

Drift is polled weekly by `.github/workflows/watch-boilerplates.yml`, which opens a tracking issue
when `main` moves past the pinned commit. This is a partial snapshot of a repository that changes
often, so most of that drift won't touch the files the guides import. Copy the imported files from the
new commit, re-check every `#L…` range in the guides (`npm run check:code-imports` catches ranges that
fall out of bounds, not ones that drift onto different code), then bump both the `pinned` SHA for
`bare-mobile-doctor` in that workflow and the commit recorded here.

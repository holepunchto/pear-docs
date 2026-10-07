// scripts/bare-refgen/layouts/bare-apk.ts
// Editorial layout for bare-apk. The `.d.ts` carries the descriptions and the
// option shapes; this adds what only running the package shows (bare-apk 0.2.0
// on Bare 1.34 and Node.js, against Android SDK build tools 36.1 and platforms
// 34 and 36): the argument meanings, what `include` can name in a bundle, what
// `readManifest()` returns for an attribute the manifest leaves out, and the
// failures. It also fixes the README's Usage block, which passes `createAPK()`
// an `.aab` where it takes a manifest.

import type { Layout } from '../layout';

const layout: Layout = {
  description: 'Reference for bare-apk: Android APK and app-bundle packaging tools for Bare.',
  intro:
    "[`bare-apk`](https://github.com/holepunchto/bare-apk) provides Android packaging tools for [Bare](/bare/reference/bare/runtime): build an Android App Bundle (`.aab`) from a manifest for Google Play, derive an APK set from a bundle, and produce an installable `.apk` straight from a manifest. It's pure JavaScript, shelling out to the Android build tools, and an optional dependency of [`bare-build`](https://github.com/holepunchto/bare-build), which uses it to package Android apps.",
  patch: [
    {
      in: 'usage',
      from: "await createAppBundle('./path/to/AndroidManifest.xml', './app.aab')",
      to: "// For distribution through Google Play\nawait createAppBundle('./path/to/AndroidManifest.xml', './app.aab')",
    },
    {
      in: 'usage',
      from: "await createAPK('./app.aab', './app.apk')",
      to: "// For installing directly, such as during development\nawait createAPK('./path/to/AndroidManifest.xml', './app.apk')",
    },
  ],
  seeAlso: [
    '[Bundle a Bare app](/bare/how-to/run-on-native/bundle-a-bare-app) — where app packaging fits in the build flow.',
  ],
  describe: {
    constants:
      '`DEFAULT_MINIMUM_SDK` is `31` and `DEFAULT_TARGET_SDK` is `36`. The functions here take the minimum SDK from the manifest; [`bare-build`](https://github.com/holepunchto/bare-build) uses `DEFAULT_MINIMUM_SDK` as the default for the manifest it generates.',
  },
  params: {
    createAppBundle: {
      manifest: 'The path of the `AndroidManifest.xml` to package.',
      out: 'The path to write the `.aab` to. Missing parent directories are created.',
      opts:
        "Options; see [`PackageOptions`](#packageoptions). An app bundle only accepts files under the module's pre-defined directories, such as `assets`, `lib` and `dex`, so an `include` entry that is a file at the root fails with `Module files can be only in pre-defined directories`.",
    },
    createAPKSet: {
      bundle: 'The path of the `.aab` to build the APKs from.',
      out: 'The path to write to: an `.apks` archive, or with `archive: false` a directory. Missing parent directories are created.',
      opts: 'Options: the [`SigningOptions`](#signingoptions), `universal` and `archive`.',
    },
    createAPK: {
      manifest: 'The path of the `AndroidManifest.xml` to package.',
      out: 'The path to write the `.apk` to. Missing parent directories are created.',
      opts: 'Options: the [`PackageOptions`](#packageoptions) and [`SigningOptions`](#signingoptions).',
    },
    readManifest: {
      apk: 'The path of the `.apk` to read.',
    },
  },
  returns: {
    readManifest:
      'The manifest of the `.apk`. `launchableActivity` is `null` when the app has none. `versionCode` and `versionName` are empty strings, not `null`, when the manifest sets none.',
  },
};

export default layout;

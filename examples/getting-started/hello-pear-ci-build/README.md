# hello-pear-ci-build

GitHub Actions builders for apps based on the Hello Pear templates. Each workflow checks out the selected app repository, resolves the requested ref to one commit, and builds every platform from that commit.

| Workflow | Platforms | Downloadable artifacts |
| --- | --- | --- |
| [Build Electron](.github/workflows/build-electron.yml) | Linux and macOS x64/arm64, Windows x64 | Linux AppImage, Snap and Flatpak tarball, macOS DMG, Windows portable ZIP |
| [Build Bare](.github/workflows/build-bare.yml) | Linux, macOS and Windows x64/arm64 | Standalone binaries and a combined `<name>-by-arch` deployment archive |
| [Build Mobile](.github/workflows/build-react-native.yml) | iOS and Android | `<name>-stage` OTA payload and `<name>-source-metadata`. Optional native builds, signing and [test track submissions](RELEASING.md) |

Artifact names start with the app repository name. For example, `acme/my-app` produces `my-app-linux-x64` and `my-app-by-arch` in **Build Bare**.

## Run a build

Open **Actions**, select a builder, then choose **Run workflow**. The form prefills `repository` with the matching `holepunchto/hello-pear-*` app and `ref` with `main`. Edit either field to build a different source.

**Build Bare** defaults to `holepunchto/hello-pear-bare`. Set `repository` to `holepunchto/hello-pear-daemon` for Daemon or to the repository of a Bare Native GUI app with the same `make:<host>` scripts.

Leave `upgrade-key` blank to use `upgrade` or `upgrade.dev` from the app’s `package.json`. For a stock template with a placeholder, enter the public `pear://` link from `pear touch`.

Download the results from **Artifacts** on the workflow run. The Bare and Daemon deployment archives preserve executable permissions. For a raw Linux or macOS binary or a Linux AppImage downloaded individually, run `chmod +x` before launching it. Builds use read-only repository access.

In **Build Mobile**, enable `native` for unsigned builds, `sign` for signed downloads or `publish` to submit to TestFlight and Google Play internal testing. Each option includes the preceding steps. [Set up mobile releases](RELEASING.md) before signing or publishing.

## Private Electron and Mobile repositories

Enter the app’s `owner/name` in `repository`. The app and builder can have different owners. Use a private builder for private source because these workflows upload a source archive as a run artifact.

If the workflow token cannot read the app, add a read-only deploy key to the app repository and store its private key in the builder’s Actions secrets as `PEAR_ELECTRON_SOURCE_SSH_KEY` or `PEAR_REACT_NATIVE_SOURCE_SSH_KEY`. For a reusable workflow, pass the matching secret from the caller. Checkout fails if neither credential grants access.

## Call a builder from an app

This example builds a tagged commit using the app’s repository token and the upgrade link in `package.json`. If you copy the builder template, use your copy's owner and repository in `uses`.

```yaml
name: Build tagged app

on:
  push:
    tags: ['v*']

permissions:
  contents: read

jobs:
  build:
    uses: holepunchto/hello-pear-ci-build/.github/workflows/build-bare.yml@main
    with:
      repository: ${{ github.repository }}
      ref: ${{ github.sha }}
```

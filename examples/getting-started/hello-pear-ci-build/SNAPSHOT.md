# hello-pear-ci-build (documentation snapshot)

Vendored from [`holepunchto/hello-pear-ci-build`](https://github.com/holepunchto/hello-pear-ci-build),
branch **`main`**, at commit `1986cb5`
([tree](https://github.com/holepunchto/hello-pear-ci-build/tree/1986cb535ad4617d756b509dbcc2f75e1a11ba4b)).

Upstream holds the GitHub Actions builders for apps based on the hello-pear-\* templates: Build Bare,
Build Electron and Build Mobile. Each workflow accepts `workflow_dispatch` and `workflow_call`, checks
out the selected app repository, resolves the requested ref to one commit and builds every platform
from that commit. No page imports from this directory yet.

## What this snapshot holds

Every file tracked on `main` at the commit above, byte-identical, with upstream's file modes:

- `.github/workflows/build-bare.yml`, `build-electron.yml` and `build-react-native.yml`, the three
  builders.
- `.github/actions/resolve-source/action.yml`, the composite action the builders share to check out one
  commit and resolve its public `pear://` update link.
- `scripts/safe-extract.js` and the mobile helpers under `scripts/mobile/`
  (`prepare-build.js`, `prepare-ios-signing.js`, `sign-android.sh`, `sign-ios.sh`).
- `README.md`, `RELEASING.md`, `package.json`, `package-lock.json`, `.gitignore` and
  `.prettierrc.json`. The nested `.gitignore` and `.prettierrc.json` are upstream's own and only apply
  inside this directory.

GitHub runs workflows only from `.github/workflows/` at the repository root, so the copies under this
directory never run in this repository. They are here to be read and quoted.

## Deliberate deviations from upstream

None. Every file matches upstream at the commit above.

## Refreshing

Drift is polled weekly by `.github/workflows/watch-boilerplates.yml`, which opens a tracking issue
when `main` moves past the pinned commit. Then copy every tracked file from the new commit, record any
deviation here, and bump both the `pinned` SHA in that workflow and the commit recorded above.

If a page starts to quote the workflows or scripts, import them with
`file=<rootDir>/examples/getting-started/hello-pear-ci-build/…#L…` and re-check the ranges on every
refresh, because a shifted range fails silently.

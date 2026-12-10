# hello-pear-ci-build (documentation snapshot)

Vendored from [`holepunchto/hello-pear-ci-build`](https://github.com/holepunchto/hello-pear-ci-build),
branch **`main`**, at commit `edde2bc`
([tree](https://github.com/holepunchto/hello-pear-ci-build/tree/edde2bcd735d1425814bc34713575cada6893c16)).

Upstream describes it as "CI build workflows for the hello-pear-\* templates". No page imports from
this directory yet.

## What this snapshot holds

Only upstream's `README.md`, byte-identical. At this commit `main` is the initial commit and holds
nothing else. The workflows (`resolve-source.yml` and `build-bare.yml`, `build-daemon.yml`,
`build-electron.yml`, `build-react-native.yml` and `build-standalone.yml`) are on the open pull request
[holepunchto/hello-pear-ci-build#1](https://github.com/holepunchto/hello-pear-ci-build/pull/1), which
is not merged. Don't vendor that branch: it can change or be rebased before it lands.

## Refreshing

Drift is polled weekly by `.github/workflows/watch-boilerplates.yml`, which opens a tracking issue
when `main` moves past the pinned commit. Expect one when pull request 1 merges. Then copy the files
from the new commit, record any deviation here, and bump both the `pinned` SHA in that workflow and the
commit recorded above. If a page starts to quote the workflows, import them with
`file=<rootDir>/examples/getting-started/hello-pear-ci-build/…#L…` and re-check the ranges on every
refresh, because a shifted range fails silently.

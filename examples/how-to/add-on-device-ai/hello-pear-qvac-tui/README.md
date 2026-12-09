# hello-pear-qvac-tui (documentation snapshot)

Vendored from [holepunchto/hello-pear-qvac-tui](https://github.com/holepunchto/hello-pear-qvac-tui)
(package name `hello-pear-qvac`), branch **`main`**, at commit `cf7515c`
([tree](https://github.com/holepunchto/hello-pear-qvac-tui/tree/cf7515cad71ae7022414a3bb8f511bc6ffb25ca8)).

`bin.mjs`, `app.js`, `lib/inference.js`, and `workers/qvac.js` back the code imports in
`content/bare/how-to/add-on-device-ai/build-a-local-ai-chat-tui-with-qvac.mdx`, and `bin.mjs`,
`lib/inference.js`, and `package.json` back the ones in
`content/p2p/getting-started/from-a-template/start-from-hello-pear-qvac-tui.mdx` (via
`file=<rootDir>/examples/how-to/add-on-device-ai/hello-pear-qvac-tui/…#L…`). A refresh has to
re-check the `#L…` ranges in both pages.

This is a **complete, runnable app**, and unlike the other vendored snapshots under
`examples/how-to/`, it is booted by its own test suite rather than a live `bin.mjs` process — see
"Why it isn't wired into CI" below. The scenario lives in `scripts/test-examples.ts` as
`hello-pear-qvac-tui`, for local/manual use:

```sh
npm run test:examples -- --filter=hello-pear-qvac-tui
```

## Deliberate deviations from upstream

Preserve these when refreshing; they are intentional, not drift:

- **`workers/main.js` is an inlined copy of the `hello-pear-worker` package**, not upstream's
  two-line `require('hello-pear-worker')`. The docs show readers the actual worker source, and
  this repo already carries that inlined copy for the other `hello-pear-*` templates — the real
  upstream for this file is [holepunchto/hello-pear-worker](https://github.com/holepunchto/hello-pear-worker),
  not `hello-pear-qvac-tui`. Do **not** overwrite it from this repo's `main`.
  `scripts/check-workers-in-sync.ts` enforces that every `examples/**/workers/main.js` stays
  byte-identical to the canonical copy in `../../../getting-started/hello-pear-electron/workers/main.js`
  — it walks the tree recursively, so this copy is checked automatically.

- **`package.json` needed no placeholder-`upgrade` deviation**, unlike `hello-pear-bare`'s
  snapshot (`hello-pear-electron`'s snapshot vendors no `package.json` at all — see that
  directory's own README). There, constructing `pear-runtime` with the unreplaced
  `pear://<YOUR_KEY_HERE>` throws `INVALID_URL` and would break the scenario. Here, `bin.mjs`
  checks `!pkg.upgrade.includes('<')` itself and skips constructing `App` (the updater) entirely
  when the key is still the placeholder, logging a notice instead of throwing — so no placeholder
  is needed. The `bare-build` change below is the only deviation in `package.json`.

- **`bare-build` is on 2.x.** Upstream still depends on `bare-build` `^1.0.2` and passes
  `--standalone`. In this copy `package.json` depends on `^2.2.0` and its six `make:*` scripts pass
  `--format executable`; and `package-lock.json` was regenerated with
  `npm install --package-lock-only`. Besides `bare-build` and its own dependencies, that moved
  runtime packages: `bare-crypto` 1.15.4 to 1.17.0, which `@qvac/inference` and `@qvac/rag` load,
  `bare-addon-resolve` 1.11.0 to 1.12.0, `bare-bundle` 1.11.0 to 1.12.0, `bare-module-lexer`
  1.7.0 to 1.9.0, and the new `bare-host-parser` 1.0.0. The executable also embeds Bare 1.40.0
  instead of 1.35.0. The built binary starts, but inference in it has not been tested with these
  versions. Upstream's `scripts/make.js` is also vendored here, which the
  earlier snapshot left out. It differs from upstream in the same way as the `hello-pear-bare`
  snapshot: `--format executable`, the bare-build 2 signing flags (`--win32-thumbprint`,
  `--darwin-hardened-runtime`, `--darwin-application-identity`), and the path of the executable it
  notarizes, which bare-build 2 writes into a folder of its own (`out/make/darwin/` on macOS,
  `out/make/<host>/` elsewhere). Keep these when refreshing until upstream moves to bare-build 2,
  then take upstream's files and drop them.

Everything else (`bin.mjs`, `app.js`, `lib/inference.js`, `ui/app.js`, `ui/transcript.js`,
`test/index.js`) is vendored unmodified, and so is `workers/qvac.js` apart from that one comment.

## Why it isn't wired into CI

Unlike every other terminal-app scenario, this one runs `bare test/index.js` (upstream's own
headless, fake-inference test suite) instead of booting `bin.mjs` live — a live boot needs a ~1GB
model download and, for a real answer, a GPU. But even that lighter check isn't in
`.github/workflows/examples.yml`'s automated matrix: upstream's own CI already runs this exact,
unmodified test file on every push to `hello-pear-qvac-tui`'s `main`, across five platforms, so
running it again here would duplicate that coverage without catching anything upstream doesn't
already. It also wouldn't catch a mistake in *our* one deviation — `workers/main.js` is outside
this test's require graph (`ui/app.js` and `ui/transcript.js` only) — that's what
`scripts/check-workers-in-sync.ts` and `.github/workflows/watch-boilerplates.yml` are for instead.
The `ciSkipReason` on the `hello-pear-qvac-tui` entry in `scripts/test-examples.ts` is the
canonical record of this; run it locally with the command above whenever you touch this snapshot.

## Refreshing

Drift is polled weekly by `.github/workflows/watch-boilerplates.yml`, which opens a tracking issue
when `main` moves past the pinned commit. Copy the upstream files for the new commit, keeping the
deviation above, re-check the `#L…` ranges in the MDX (a shifted range fails silently), re-run
`npm run test:examples -- --filter=hello-pear-qvac-tui` to confirm the test file's pass-summary
marker hasn't changed, then bump both the `pinned` SHA in that workflow and the commit recorded
here.

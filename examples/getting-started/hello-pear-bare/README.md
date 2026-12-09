# hello-pear-bare (documentation snapshot)

Vendored from [holepunchto/hello-pear-bare](https://github.com/holepunchto/hello-pear-bare),
branch **`main`**, at commit `5f28cc1`
([tree](https://github.com/holepunchto/hello-pear-bare/tree/5f28cc15c370c86ed64ae65e542a1b28be902211)).

`bin.mjs` and `app.js` back the code imports in
`content/p2p/getting-started/from-a-template/start-from-hello-pear-bare.mdx` (via
`file=<rootDir>/examples/getting-started/hello-pear-bare/…#L…`).

Unlike the `hello-pear-electron` snapshot, this is a **complete, runnable app**. It is booted by the
`hello-pear-bare` scenario in `scripts/test-examples.ts`:

```sh
npm run test:examples -- --filter=hello-pear-bare
```

See also `../hello-pear-daemon`, the sibling boilerplate for short-lived CLIs. It lives in its own
upstream repository and records its own provenance in `SNAPSHOT.md`.

## Deliberate deviations from upstream

Preserve these when refreshing; they are intentional, not drift:

- **`package.json` → `upgrade`** is a syntactically valid placeholder key
  (`pear://bwkbsetjgy5uhtkckppgn4dxq36ajnh1ugokxmiizubhiwqa59uy`) instead of upstream's
  `pear://<YOUR_KEY_HERE>`, which fails URL validation at startup with `INVALID_URL` and would break
  the scenario. The link is inert — nothing seeds it.
- **`bare-build` is on 2.x** in `package.json`, `scripts/make.js` and `package-lock.json`. Upstream
  still depends on `bare-build` `^1.7.0` and passes `--standalone`. This copy depends on `^2.2.0`,
  passes `--format executable`, signs with `--darwin-application-identity`,
  `--darwin-hardened-runtime` and `--win32-thumbprint`, and reads the executable from the folder
  that bare-build 2 writes it into (`out/make/darwin/` on macOS, `out/make/<host>/` elsewhere)
  instead of straight from `out/make`. The lockfile was regenerated with
  `npm install --package-lock-only`. Besides `bare-build` and its own dependencies, that moved
  runtime packages it shares with the app: `bare-addon-resolve` 1.11.0 to 1.12.0,
  `bare-module-lexer` 1.7.0 to 1.9.0, and the new `bare-host-parser` 1.0.0. The executable also
  embeds Bare 1.40.0 instead of 1.37.1. Keep this when refreshing until upstream moves to
  bare-build 2, then take upstream's files and drop it.
- **`workers/main.js` omits upstream's two-line source header.** Upstream inlines the worker (its
  `npm run inline-worker` script runs `inline-worker-module` over the `hello-pear-worker` package),
  so its file starts with `// https://github.com/holepunchto/hello-pear-worker v1.2.0` and a blank
  line. This copy drops those two lines and is otherwise upstream's, so it stays byte-identical to
  the canonical copy in `../hello-pear-electron/workers/main.js`.
  `scripts/check-workers-in-sync.ts` enforces that for every `examples/**/workers/main.js`, so this
  file can only change in lockstep with every other vendored copy. The `hello-pear-worker` entry in
  `watch-boilerplates.yml` flags a new worker release; when it does, update the canonical copy and
  every other copy together, and do **not** overwrite this file from this repo's `main`.
- **`test/index.js` is a docs-authored test** asserting the `App` constructor's config handling.
  Upstream ships a `test('REMOVE ME')` placeholder; this replaces it with something meaningful.

## Refreshing

Drift is polled weekly by `.github/workflows/watch-boilerplates.yml`, which opens a tracking issue
when `main` moves past the pinned commit. Copy the upstream files for the new commit, keeping the
deviations above, re-check the `#L…` ranges in the MDX (a shifted range fails silently), then bump
both the `pinned` SHA in that workflow and the commit recorded here.

# Pear 3.9.0 docs update

## Context

Pear 3.8.1 is documented on `published` (#490, squash 9866fd0d, 2026-12-17). This branch (`docs/pear-3.9.0`) was first stacked on #490's branch and was rebased onto `published` (ed9c4951) the same day, so it targets `published` directly.

On 2026-12-17 upstream `holepunchto/pear` `main` was at `3.9.0-rc.0` (`f68bc7a`, 2026-12-16), 11 commits over `v3.8.1`. There was no `v3.9.0` tag, no CHANGELOG section, and no GitHub release. Both channels served pear@3.8.1:

```
pear info pear://smw4thqaqed9iq6bae7a9cxd4fesruixgkafe38jny33ahs33igy   # production: pear@3.8.1
pear info pear://ixhpogtfu9fd3drcbwqf7rebab8wsr1idwmmqchaxuoby4math9o   # stage: pear@3.8.1 (verlink 0.189)
```

**2026-12-22: tagged.** `v3.9.0` (annotated, 02127a6, 2026-12-22) is 3 commits over `dc7c1ed`: the CHANGELOG entry (60d8761), "restore pear-make prod key" (0f39b5c), which sets `PLUGINS.MAKE.link` back to `pear://u3d888539k964t6omfzxdmf1a9c4jx4iiprm8jyt56x91izm78sy`, and the version bump. No GitHub release. Stage served pear@3.9.0 and production 3.8.1. u3d888 still served pear-make 1.1.0 (m897 served 2.0.0), so on the tag `pear make` force-reinstalls 1.1.0 and fails `pear-make 1.1.0 is below the required 2.0.0` (lib/plugin.js `#ensure`). The pages now name u3d888 and give `pear install --force <m897>` as the workaround until pear-make 2.0.0 is on its production link. The CHANGELOG matches the pages; it lists `--path` and `--name` among flags passed through, but pear-make 2.0.0 has neither.

On 2026-12-21 `main` was at `dc7c1ed` (2026-12-18, #1292 "bump deps", lockfile only), 12 commits over `v3.8.1`, still `3.9.0-rc.0` with no tag. The stage channel served pear@3.9.0-rc.0 (length 205); production served 3.8.1 (length 108). A background poll on `git/ref/tags/v3.9.0` watches for the tag.

Everything on this branch is read from source, not run. Do not merge until the production channel serves pear@3.9.0 (see the `pear-released-means-production-channel` rule: a tag is not a release).

## 1. Upstream delta (`v3.8.1...main`)

`v3.8.1` branches from `v3.8.0`, so diff trees against `v3.8.0` and the tag, not logs.

| PR | Change | Docs |
| --- | --- | --- |
| #1288 | `pear make` becomes a plugin. `cmd/make.js` spawns `pear-make` from `PATH` with inherited stdio and `cmd.argv.slice(1)`, `sloppy` flags and args. `lib/plugin.js` reads the installed binary's `package.json` (via `bare-standalone-bundle-extract`), requires `minver` 2.0.0, installs from `PLUGINS.MAKE.link` with `force: true` after a `Confirm [y/N]` prompt (stderr), or fails under `--json`/non-TTY without `-y`. Help is declared from the plugin's `package.json#command`, locally or by `ipc.dump` of `<link>/package.json`. `sidecar/ops/make.js` deleted. | cli.mdx `pear make`, pear-make.mdx 2.0.0 section, how-to "On Pear 3.9.0", script-changes rows, RO, SKILL.md |
| #1277, #1278 | Manifest copy into `--path` | Not 3.9 changes: both shipped in 3.8.0 as cherry-picks (ec711e2, 69d0921), and #1288 removed them with `sidecar/ops/make.js` |
| #1289 | `pear install` `--yes`/`--force` (flags come from `pear-install/package.json#command`), notice + disclaimer confirm, re-install pinned to the shown verlink | cli.mdx `pear install`, configuration.mdx `pear.disclaimer`/`pear.terms`, RO, SKILL.md |
| #1272 | `pear seed` exits 1, `Swarm announcement stopped for <link>` (`ERR_OPERATION_FAILED`), 500 ms monitor; `announced` only once announcing | cli.mdx `pear seed`, RO, script-changes row |
| #1273 | Replicator holds its own discovery session; provision uses it. Fixes info/install/dump/provision on the seeding machine stopping the seed's announcement | cli.mdx `pear seed` callout, RO, publish-with-github-actions caveat |
| #1284 | `pear seed --tail` | Already on `published` (#482) |
| #1286 | `pear provision` mirrors with `dedup: true` (issue #1285: 982 MiB vs 95 MiB per release) | cli.mdx `pear provision`, RO |
| #1287 | `Appended (<size>)` line after stage/provision diffs; `byteLengthDiff` in stage `summary` and provision `staged` | cli.mdx stage/provision, RO, script-changes row |
| #1280, #1283, #1292 | Version bump, deps | See dependencies |

Dependencies (`v3.8.1` → `main` lockfile): `pear-install` 2.1.0 → 2.3.2, `bare-runtime` 1.39.0 → 1.40.0, `bare-standalone-bundle-extract` 0.1.0 new (`bare-bundle` and `bare-semver` were already in 3.8.1's tree and are now direct dependencies). `hypercore` 11.42.0 → 11.42.3 after #1292 (package.json range `^11.33.5`, so only the lockfile keeps it at or above 11.42.0); the RO and the script table say 11.42.3, re-check on the tag. #1292 also moved `pear-runtime-updater` 3.4.0 → 3.5.0, `hypercore-storage` 3.4.0 → 3.5.0, `blind-peer` 3.21.0 → 3.22.0, `blind-peering` 2.15.0 → 2.16.0, `paparam` 1.15.0 → 1.16.0. `hyper-multisig` 2.5.0 → 2.5.1 adds a 5 s peer timeout only in `verifyCore`/`verifyDrive`, which Pear doesn't call (it uses `requestDrive` and `commitDrive`), so Pear's multisig behavior doesn't change; the `TARGET_CORE_INSUFFICIENT_PEERS` item in the multisig follow-up list is wrong. `pear versions` on the tag gives the embedded Bare.

### Open upstream PRs to re-check

| PR | If it lands |
| --- | --- |
| #1291 migrate to new bare-rpc in pear-ipc | Internal, probably no docs |
| #1214 Pear tip | Draft since 2026-09-11, ignore unless it moves |

## 2. pear-make 2.0.0

`PLUGINS.MAKE.link` on main is `pear://m897mcrjujjk9hbcs18qf8yz993wkyhguttoxu8fre1qtd9dy3uo`, pear-make's **stage** link (served pear-make@2.0.0, verlink 0.64, on 2026-12-17). Its production link, `pear://u3d888539k964t6omfzxdmf1a9c4jx4iiprm8jyt56x91izm78sy`, served 1.1.0, and pear-make `main` (#20, after `v2.0.0`) restored u3d888 as `upgrade.production` (at the `v2.0.0` tag it was `pear://khhsziry…`). So either Pear 3.9.0 ships pointing at the stage link, or the link changes before the tag, or pear-make 2.x is released onto u3d888. The last case would also change what Pear 3.8's `pear make` runs (it passes `--host/--path/--name/<entry>`, which 2.0.0 rejects): document that in the 3.8 section if it happens.

Resolved on the tag: it uses u3d888. The pages say so, with the m897 workaround while u3d888 serves 1.1.0.

## 3. Done on this branch

- `content/pear/release-overview/index.mdx`: Unreleased 3.9.0 entry rewritten with every change above; TODO comment lists the release-day checks.
- `content/pear/reference/pear/cli.mdx`: 3.9.0 rows in "Changes that affect scripts"; `pear make` 3.9.0 gate with the 3.7–3.8 body under `until="3.9.0"`; `pear stage` Appended line; `pear provision` dedup callout; `pear seed` exit callout; `pear install` `--force`/`--yes` rows, notice and disclaimer callout, `--to` creates the folder.
- `content/pear/reference/pear/pear-make.mdx`: callout points at the new `## pear-make 2.0.0` section (`VersionSection since="3.9.0"`): commands, flags, `pear.json#make`, output layout, release folder, resolve, JSON.
- `content/pear/reference/pear/configuration.mdx`: `pear.disclaimer` and `pear.terms` (gated 3.9.0).
- `content/pear/how-to/operate-an-app/build-and-package/build-a-cli-executable.mdx`: callout plus "On Pear 3.9.0" section.
- `content/pear/how-to/operate-an-app/github-actions/publish-with-github-actions.mdx`: the seeder-stops-announcing caveat says 3.9.0 fixes it.
- `public/.well-known/agent-skills/pear-cli/SKILL.md`: `pear make`, `pear seed`, `pear install` 3.9.0 lines.

## 4. Live captures needed before 3.9 becomes stable

Recipe: `project-verify-cli-output-with-throwaway-links` memory. Run the tag from a short worktree path (`/private/tmp/claude-501/pear39`, `npm ci` needs the sandbox off), or the installed CLI once production serves 3.9.0.

1. `pear make` with no `pear-make`: the dialog text, the `Confirm [y/N]` prompt, `-y`, and the non-TTY and `--json` failures.
2. `pear make` over an installed pear-make 1.1.0: the forced replacement, and the `~/.local/bin`-not-on-PATH failure. Check that `bare-standalone-bundle-extract` can read 1.1.0's bundle at all: if it can't, 1.1.0 counts as missing, so users get the prompt (or the not-found failure without a terminal) instead of a silent replacement, and the pages say otherwise.
3. `pear make` and `pear make release` on `examples/how-to/operate-an-app/build-a-cli-executable/`: text and `--json` output (the shape of the `final` object comes from pear-repo and is not documented yet), `out/make/<host>/hello-cli`, the `out/release` tree (pear-make's tests say there is no `pear.json` when the project has none), then `pear stage --dry-run <link> out/release`. Use `--no-updates` on every pear-make run so no updater daemon starts.
4. `pear make --help` with pear-make installed, missing, and offline (`Remote extension…`).
5. `pear stage` and `pear provision`: the `Appended (…)` line, its value on a dry run, `byteLengthDiff` in `--json`.
6. `pear install` of an app with and without `pear.disclaimer`: the notice block, `Continue to install? (y/N)`, `--yes`, `--json` failure, `--force`, `Installed.`.
7. `pear seed` announcement loss: does `Swarm announcement stopped` appear, and how under `--no-tty` and `--json`.
8. `pear info` / `pear install` of a seeded link on the seeding machine no longer stops the seed (rerun the 3.8 repro).
9. `pear -v` and `pear versions` sample output.
10. A forced reinstall: `pear install --force` over an installed binary, a Linux AppImage, and a macOS `.app`. From pear-install `index.js` (`_place` renames the new bundle onto the old one, and only Windows moves the old copy aside), the macOS `.app` case should fail with `ENOTEMPTY`; the docs say so in four places with a TODO. Confirm, and report it upstream if the user wants.
11. `pear make` through the interactive menu (`pear` with no command): `make` is `sloppy` with no declared fields, so the menu probably runs a bare `pear make`.
12. The size of the installed pear-make 2.0.0 binary (a "200 MB" claim was dropped as unsourced) and whether the m897 install also writes an app target.
13. A fresh Windows runner: `pear make -y` after a first install, with and without `%LOCALAPPDATA%\Programs\pear-make` on the job's `PATH` (`pear-make was not installed from <link>` expected without it).
14. `pear make --json` on a project that needs `npm install`: one `final` for the resolve and one for the build; a configuration error (no `package.json`) prints only `error`.
15. `pear make release` with a build whose name isn't `productName`/`name`/a `bin` key: `expected … but got … for <host>`.

## 5. Release day

**2026-12-21: marked released at the user's request** before production served pear@3.9.0 (heading moved to the tag date, 2026-12-22): steps 2 (wording; the date may need correcting) and 3 (3.9 stable) and the "tracks" line of step 4 are done. A background check reads the production channel's `package.json` every 30 minutes. When it reports 3.9.x, run §4 and the examples, fix what they contradict, then do the rest of §5 (the `pear -v` sample, steps 5 to 7).

1. Re-diff `v3.8.1..v3.9.0` and read the CHANGELOG. Grep `m897`, check `PLUGINS.MAKE`, the Hypercore version, and the pear-install version.
2. Confirm production serves pear@3.9.0 (`pear info` on the production link). Date the RO heading with that day, drop "Unreleased" and "not released yet" from every page touched here (`grep -rn "not released yet" content public`), including the multisig pages, where "Through Pear 3.9.0, which is not released yet," becomes "Through Pear 3.9.0" (first-commit detection and the provision length are unchanged in 3.9.0's source).
3. `src/lib/docs-versions.ts`: 3.9 `stable`, drop `prerelease`; 3.8 loses `stable`.
4. `cli.mdx`: "This page tracks **Pear 3.9.0**"; rename the `pear make` heading to the 3.9 usage if wanted (the `<a name="pear-make">` anchor keeps old links working); update the `pear -v` sample.
5. `pear-make.mdx`: make 2.x the body, move 1.1.0 to a frozen section or `pear-make/v1` (see the per-major pages pattern).
6. How-to: make the 3.9 flow the main path, move the 3.8 steps under "On Pear 3.8", update the harness steps.
7. Bookkeeping: `scripts/upstream-releases-state.json` `holepunchto/pear` → `v3.9.0` only once the GitHub release exists; `scripts/upstream-commits-state.json` `pear-cli` → last `cmd/index.js` commit on the tag.
8. Run `npm run check:docs-versions`, `check:doctypes`, `check:internal-links`, `check:cross-links`, `check:includes`, `check:examples:lint`, `types:check`, and a full build.

## 6. Fact-check

An independent source review (2026-12-17) found 13 issues in the first draft, all fixed before the commit: `pear-make` 2.0.0 does end `--json` with a `final` object; the `pear install` notice comes after `Installing...`; a declared build without `format` is an app; `release` copies `pear.json` only if the project has one; `pear.terms.inApp` needs `url`; the exact `+ Appended (+1.2MB)` / `~ Appended (0B)` lines; a provision dry run prints no Appended line; dedup appends changed chunks (unchanged files were always skipped); a declined disclaimer prompt exits 1.

## 7. Not in this branch

- A Release Overview entry for `pear-install` v2.3.0–v2.3.2: merged separately as #493 (anchor `#pear-install--v232-v231-v230`, which the 3.9.0 entry links). Its live run found that `npx pear-install --force` does nothing (the CLI runner never passes `force`), and a confirmed prompt still exits 1 there. Pear 3.9.0 is unaffected: `cmd/install.js` passes `force` and `yes`, `sidecar/ops/install.js` spreads them into `Installer`, and a confirmed install resets the exit code to 0. Don't describe `npx pear-install --force` as working on any page.
- The interactive menu: `make` now has no fields of its own in the menu (sloppy command). Check on the tag what the menu shows for it.

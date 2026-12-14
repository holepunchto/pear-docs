# Phase 2 results: harness for L0 to L2, 2026-12-03

First run of `npm run verify:refs` over all 129 reference pages on `published` at `61513317`. The full matrix and every finding are in [REPORT.md](REPORT.md).

## Verdicts

| Level | pass | fail | review | skip | pending |
| --- | --- | --- | --- | --- | --- |
| L0 published | 129 | 0 | 0 | 0 | 0 |
| L1 pinned | 78 | 29 | 9 | 8 | 0 |
| L2 static surface | 78 | 13 | 6 | 6 | 26 |

L3 (runtime), L4 (snippets) and L5 (behaviour) are not built yet.

## What holds up

- Every reference page is live and its headings match a build of the same commit.
- 71 of the 75 generated bare module pages are identical to a regeneration at their pinned version.
- On the 18 P2P pages, none of the 496 documented members, 44 events or 122 option names is absent from the source at the pinned version without at least a textual trace. 175 literal default claims could be compared with the source; none is a confirmed mismatch.

L2 is static. It cannot show that a member is exposed at runtime or that a described behaviour happens.

## What needs action

| Priority | Finding |
| --- | --- |
| P1 | `hyperdb` page is a major release behind (6.11.2, npm 7.0.0) |
| P1 | `hyperbeam` page cites 3.1.0, npm 4.0.1 |
| P2 | 13 pages a minor release behind |
| P2 | 14 pages with no pin and no recorded reason |
| P2 | 69 public-looking members and 4 events that 9 P2P pages never name; each needs a decision, since some are likely internal |
| P2 | `bare-file-logger`, `bare-https`, `bare-pack` and `bare-stow` cannot be reproduced at their pin |

## Checked by hand

- Pilot pages `bare-os`, `hyperswarm` and `bare-bluetooth-apple`. The one pilot finding, `Hyperswarm.clear()` missing from the page, is a public method in `index.js`.
- Dependency drift: the four pages match their committed models. The new lines come from newer releases of `bare-*` dependencies, which `bare-refgen` always resolves at npm `latest`.
- Default mismatches: an early rule that matched option names across a whole package reported 11. Those checked against source were name collisions (for example `autobee` `optimistic`, `hyperdht` `connectionKeepAlive`, `hypercore` `length` and `fork`), so a mismatch is now P1 only when the source reads the option in exactly one place. The 6 that remain are P3 and were not all confirmed.
- An early rule reported 26 `blind-peer` events as undocumented. The page lists them in a table; the rule now accepts that.
- `corestore` `since` is passed through to a dependency and appears only in the upstream README.

## Found along the way, not fixed

`scripts/refgen/rate.ts` looks for P2P pages under `content/bare/reference`, but they live under `content/p2p/reference`. `rateAgainstMdx` returns `null` for them, so `refs:gen` skips both the parity report and the source-link sync for every P2P page.

## Differences from the plan

- L0 lives in `scripts/ref-verify/l0.ts`; `check-live-site.ts` is unchanged.
- L2 builds P2P surfaces from a pinned checkout inside the harness. `generate-refs.ts` has no `--pinned` flag, and `refgen/repos.ts` is unchanged; repositories come from `pages.json`.
- GitHub line links are not checked yet.
- Moving `parseFences` out of `check-examples.ts` is left to the L4 work.

## Still pending at L2

26 pages: Bare runtime, CLI, Bare Kit, embedder context and prebuild pages; native hosts; Pear CLI, runtime, configuration, mobile, removed API and CI pages; P2P tools; four index pages.

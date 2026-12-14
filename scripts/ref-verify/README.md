# ref-verify

Checks every reference page against what it documents, and reports a verdict for each page and level.

```sh
npm run verify:refs                                  # every page, L0–L2
npm run verify:refs -- --only bare-os,hyperswarm     # by slug or path
npm run verify:refs -- --level L2                    # one level
npm run verify:refs -- --changed origin/published    # pages a branch touches
npm run test:ref-verify                              # harness tests
```

L0 compares the live site with `out/`, so run `npm run build` first.

## Levels

| Level | Checks | Status |
| --- | --- | --- |
| L0 | The page is served, and its live Markdown headings match this checkout's build | implemented |
| L1 | The page is pinned to an upstream version, and how far behind it is | implemented |
| L2 | Generated bare pages: equal to a pinned regeneration. P2P and hand-written bare pages: members, events, options and literal defaults against upstream source. Module index: every module page is linked | implemented; CLI, native host, Pear and index pages are pending |
| L3 | The installed package exposes what is documented | not yet |
| L4 | Code blocks parse, type-check and run | not yet |
| L5 | Behaviour claims, for tier 1 pages | not yet |

Nothing upstream is executed at L0–L2. Packages are unpacked with `npm pack` and repositories are cloned into `.ref-verify-tmp/`, then only read.

## Reading findings

| Severity | Meaning |
| --- | --- |
| P0 | Something documented does not exist |
| P1 | Something documented is wrong, or a major version behind |
| P2 | Undocumented, unpinned or drifting |
| P3 | The static check could not decide; a person has to look |

L2 is static, so some rules need judgement:

- `unresolved-member`, `unresolved-event`: the name occurs in the source, but no declaration or literal `emit` was found. Members emitted by code generators and inherited from dependencies land here.
- `unresolved-option`: the option is in the upstream README but not in the code, as happens when an options object is passed to a dependency.
- `undocumented-member`, `undocumented-event`: public by naming (no leading underscore). It may still be internal.
- `default-mismatch`: a literal default differs, and the source reads that option in exactly one place with a single default. Only literal defaults are compared.
- `default-unconfirmed`: a literal default differs, but the option name is read in several places, so the values may belong to different functions.
- `dependency-drift`: the page matches its committed model, but a pinned regeneration differs, because `bare-refgen` resolves dependencies at their latest release.

## Files

- `pages.json`: one entry per reference page (class, package, repository, tier, skipped levels). `npm run verify:refs:inventory` fails on an unlisted or stale page; add entries with `tsx scripts/ref-verify/inventory.ts --init`.
- `baseline.json`: known P0–P2 findings. `--update-baseline` rewrites it, `--fail-on-new` fails on anything else.
- Reports go to `.ref-verify-tmp/report/`; `--write` also writes `docs/ref-verify/`.

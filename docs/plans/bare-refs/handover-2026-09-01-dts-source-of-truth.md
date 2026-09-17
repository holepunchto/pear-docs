# Handover — prioritize upstream `.d.ts`, regenerate, report regressions

**Branch:** `feat/dts-source-of-truth` (off `origin/published`, in
`/Users/lucas/Documents/tether/pear-docs-2`)
**Plan file:** `/Users/lucas/.claude/plans/a-lot-of-bare-cheeky-valley.md` (the
approved plan — read it first for full rationale/context; this doc is status +
what's left)
**Status:** All code complete, typechecked, unit-tested, regenerated, and the
**full validation sweep (plan step 7) now passes clean**. The 4
removed-symbol cases the regen surfaced are all root-caused (2 genuine
upstream removals, 2 instances of one pre-existing `extract.ts` bug — none
caused by this branch). **This work is functionally done; what's left is a
judgment call on whether to fix the pre-existing extractor bug in this
branch or file it separately, then commit.**

## TL;DR for the next agent

1. Everything in plan steps 1–7 is implemented, run, and passing. `git
   status --short` in the repo shows exactly what changed (see below).
   Nothing is committed yet.
2. `npm run bare-refs:changelog` found **4 modules with removed symbols** —
   all 4 now root-caused, see the dedicated section below:
   - `bare-timers` (`Task`+3 methods) and `bare-stream`
     (`ReadableOptions.highWaterMark`) — **same pre-existing `extract.ts`
     bug**: a non-`export`ed base `interface X extends Y` doesn't flatten
     `Y`'s members into the exported subtype. Unrelated to this branch
     (verified by running current, unmodified `extract.ts` in isolation).
   - `bare-type` (3 namespace functions) and `bare-ws`
     (`WebSocketError.INCOMPLETE_FRAME`) — **genuine upstream removals**,
     confirmed by diffing old vs. new `.d.ts` directly. Real, correct
     regressions to flag to a human, not a tooling bug.
3. Plan step 7 (full validation sweep) — **done, all green**: `types:check`,
   `check:internal-links`, `check:cross-links`, `check:doctypes`,
   `check:examples` (8/8 executable scenarios still pass), `check:upstream-pins`
   (exit 0 — drift-only, not a gate).
4. `npm run refs:gen -- --all --no-sync --no-score` — **done**. Only the 3
   hyper-* modules with a moved npm version regenerated (`hypercore`,
   `hyperdht`, `corestore`); the other 8 (9 incl. `compact-encoding`, already
   current from the earlier verification run) correctly skipped as
   up-to-date. `refs:curated:check` also passes clean.
5. Nothing has touched `content/` — verified clean after every single step.
6. `service/` is untracked and pre-existing (not from this branch) — per the
   plan, leave it alone.

### Decision point for the next agent

The `extract.ts` bug (non-exported base interface members not flattening)
is real and reproducible, but **fixing it was out of scope for this branch's
plan** (which only touched `fetch.ts`/`render.ts`/`layout.ts`/`check.ts` in
bare-refgen, plus the new refgen `.d.ts` tier — never `extract.ts`'s core
walk). Options:
- Fix it here (small, well-isolated addition to `extract.ts`'s
  inheritance-flattening logic — see the root-cause section for exactly
  where to look) since it's now blocking a clean regen for 2 modules
- File it as a separate follow-up and accept the current
  `Task`/`ReadableOptions.highWaterMark` gap for now (nothing published to
  `content/` yet, so there's no live regression to ship)
- Ask the user which they'd prefer

I'd lean toward fixing it now since it's small and directly encountered
mid-verification, but didn't want to expand this branch's diff without
checking in first.

## What's implemented (plan steps 1–6)

### 1. `scripts/bare-refgen/tsdoc-prs.json` + `poll-tsdoc.ts` (new)
State of every `chore/ts-doc` declaration PR against `holepunchto/bare-*`.
Seeded 2026-09-01 from live `gh pr list` data (23 merged, 1 closed
(`bare-tui`), 47 open). `npm run bare-refs:poll-tsdoc -- --check` reproduced
this exact state with zero drift when I ran it — confirms the seed is
accurate as of this handover.

### 2. `scripts/bare-refgen/fetch.ts` — retiered declaration overlay
`preferTsDocBranch` → `overlayDeclaration` (+ `summarizeProseSource`). New
precedence:
- **merged** module → overlay from `holepunchto/<repo>@<default branch>`
  (resolved live via GitHub API, memoized per run — never assumes `main`)
- **open/closed/unknown** → today's `lucas-tortora/<repo>@chore/ts-doc`
  fork-branch behavior, unchanged
- neither exists / fails `coversBaseline` → the npm tarball's own `.d.ts`

Both `resolveEntryDts` and `Pkg` are now exported (needed by the new refgen
tier, item 5 below). `BareModel`/`FetchedPackage` carry a new `proseSource:
'upstream' | 'fork' | 'npm'` field; the driver log
(`scripts/bare-refgen/index.ts`) prints it per module (`· prose:upstream`
etc.).

**Verified:** ran `npm run gen:bare-refs -- --top 999`. Driver log showed
`prose:upstream` for **exactly the 23 merged modules**, byte-for-byte matching
the seeded list — nothing more, nothing less. `bare-buffer` and `bare-type`
(the two modules the plan flagged as having a diverged/behind fork branch)
both correctly resolved to `prose:upstream`.

### 3. `scripts/bare-refgen/render.ts` + `layout.ts` — param precedence flip
`paramTable` now prefers `.d.ts` `@param` text over the layout manifest's
`params` map (matching `describe`/`returnsFor`/`throwsFor`, which already
worked this way). New `layout.paramsOverride` field is the explicit escape
hatch that still wins unconditionally — added but **left empty in every
manifest**; I judged (per the plan's own note that `cell()` already
neutralizes the pipe/newline hazards that motivated the old inversion) that
pre-emptively auditing all 65 manifests by hand wasn't the right use of time.
`check.ts`'s new shadowed-entry report (below) is the actual tool for finding
candidates — nothing has been moved into `paramsOverride` yet.

### 4. `scripts/bare-refgen/check.ts` — new non-fatal `shadowed` report
Lists every manifest `describe`/`params`/`returns`/`throws` entry that's now
redundant because its symbol carries the same field straight from `.d.ts`
JSDoc. **Verified:** ran `npm run check:bare-refs` — reported **2441 shadowed
entries across 65 modules** (expected: this fires for both `upstream`- and
`fork`-tier modules, since both overlay real JSDoc text; it's not limited to
the 23 merged ones). This is the delete-list for retiring the interim
manifests over time — informational only, does not fail the check.

The **real** (pre-existing) failures `check:bare-refs` surfaced:
```
❌ 5 problem(s):
  [layout] bare-timers: manifest ref matches no symbol: Task
  [layout] bare-timers: manifest ref matches no symbol: Task.ref
  [layout] bare-timers: manifest ref matches no symbol: Task.unref
  [layout] bare-timers: manifest ref matches no symbol: Task.hasRef
  [layout] bare-ws: manifest ref matches no symbol: WebSocketError.INCOMPLETE_FRAME
```

### 5. `scripts/refgen/extract-dts.ts` (new) — declaration tier for hyper-*
Resolves a repo's `.d.ts` the same way `bare-refgen/fetch.ts` does (imports
`resolveEntryDts`/`Pkg` from there rather than re-implementing), runs
`extractModule()` on it, and maps the result into:
- `members: Map<string, DtsMember>` keyed `${static?'S':'I'}:${name}` — the
  same scheme `build.ts`'s internal `mapKey` already uses for the no-event
  case, so lookups from either side line up with no translation.
- `typedefs: RefTypedef[]` from `.d.ts` interfaces/type-aliases.

`scripts/refgen/build.ts` overlays it in `buildClassMethods`:
- **types are authoritative** — `overlayDtsParams` sets param types from the
  `.d.ts` even when JSDoc already had one (dts > jsdoc > ast, whereas before
  it was jsdoc > ast with no dts axis at all)
- **symbol existence is authoritative** — new "step 3" adds any `.d.ts`
  member neither the AST walk nor the README found (deliberately scoped to
  the **main class only**, via `i === mainIdx`, to avoid a class-agnostic
  `dts.members` map duplicating a symbol across sub-object classes on a
  future multi-class `.d.ts` module — compact-encoding has only one class so
  this never bites today, but a reviewer should know it was a deliberate
  choice, not an oversight)
- typedefs merge with `ast.typedefs`, dts wins on a name collision

`'dts'` added to `SymbolSource` (type + `MODEL_SCHEMA` enum) in
`scripts/refgen/model.ts`. `scripts/generate-refs.ts` wired to call
`extractDtsModel(repoDir)` and pass it into `buildModel`.

`scripts/refgen/score.ts`'s drift detection (`driftUndocumented`) extended to
also flag a `dts`-only member with no README as "found in source, no docs" —
same treatment as an ast-only member. `jsdoc-gap.ts`/`report-all.ts` needed
**no changes** — `gapsFor`'s existing `!p.type` check already stops flagging
a param whose type came from `.d.ts` overlay, since it's just checking
`p.type` truthiness regardless of provenance.

**Verified end-to-end** (`UPSTREAM_ROOT=/tmp/pear-upstream npx tsx
scripts/generate-refs.ts -- --repo compact-encoding --no-sync --no-score`):
- `.d.ts: 73 typed member(s), 6 typedef(s)` logged
- `state()`'s params now carry real types (`number`, `number`, `T | null`)
  and `returnType: "State<T>"`, `source: [ast, readme, dts]`
- `array()` similarly typed with generics (`Encoder<I, O>` →
  `Encoder<I[], O[]>`), `source: [ast, dts]`
- 6 typedefs merged in: `State`, `Encoder`, `Raw`, `StringEncoder`,
  `AddressInput`, `Address`
- Zero dts-only step-3 additions (`[]`) — expected, since acorn already finds
  every top-level function in compact-encoding's `index.js`; the tier is
  purely adding types here, not new symbols, for this module
- `ajv` schema validation (`validateModel`) did not throw — confirms the
  `'dts'` schema enum addition is correct
- `content/` untouched (`--no-sync`); only `generated/refs/compact-encoding/*`
  changed, plus `scripts/refgen/.cache.json`'s compact-encoding entry bumped
  to `v3.3.2` — **you may want to `git checkout` that .cache.json bump if you
  don't want this test run's cache advance to ride along**, since it wasn't a
  deliberate "regenerate everything" call.

### Also fixed: `scripts/resolve-upstream-commits-config.ts`
`resolveRefgenModules` no longer hardcodes `dts: false` for all 12
`scripts/refgen/repos.ts` modules — it now probes with `resolveDtsEntry`
first (same as `resolveBareRefgenModules` already did), falling back to
`main`'s entry file only when no `.d.ts` resolves. Ran it live: **only
`compact-encoding` flips to `dts: true` / `index.d.ts`**, all 11 others
unchanged. `scripts/upstream-commits.json` regenerated — diff is exactly
that one 2-line flip, nothing else moved (verified with `git diff`).

## Regenerated artifacts (already run, sitting in the working tree)

- `npm run gen:bare-refs -- --top 999` → `generated/bare-refs/` (75/78 pages
  written; 3 skipped for no `.d.ts`: `bare-thread`, `bare-tui`,
  `bare-bluetooth-linux` — pre-existing, unrelated to this work).
  `scripts/bare-refgen/versions.json`/`downloads.json` refreshed as a
  side-effect (the driver always does this).
- `npx tsx scripts/generate-refs.ts -- --repo compact-encoding --no-sync
  --no-score` → `generated/refs/compact-encoding/{api-model.json,
  reference.mdx}` updated, `scripts/refgen/.cache.json` bumped for that one
  slug.
- **Not yet run:** `npm run refs:gen -- --all --no-sync` for the other 11
  hyper-* modules (4 of which have a moved npm version per the original
  poll: `corestore`, `hypercore`, `hyperdht`; `compact-encoding` also moved,
  already regenerated above).

Nothing was written to `content/` at any point — verified with
`git status --short content/` after every regeneration step, always empty.

## The 4 removed-symbol cases — all root-caused

`npm run bare-refs:changelog` output (full log was saved to
`/tmp/bare-refs-changelog.log` in my session — regenerate with the same
command if that's gone):

```
### `bare-stream` (2.13.3 → 2.13.4)
- ⚠ Removed (1): ReadableOptions.highWaterMark
### `bare-timers` (3.2.1 → 3.2.3)
- ⚠ Removed (4): Task, Task.hasRef, Task.ref, Task.unref
### `bare-type` (1.1.0 → 1.1.1)
- ⚠ Removed (3): type.addTag, type.checkTag, type.createTag
### `bare-ws` (3.0.0 → 3.1.0)
- ⚠ Removed (1): WebSocketError.INCOMPLETE_FRAME
```

### `bare-timers` + `bare-stream` — SAME pre-existing `extract.ts` bug, confirmed NOT caused by this branch

**`bare-timers`:** the declaration shape is **identical** between the old
pinned version (3.2.1), the new npm version (3.2.3), and upstream `main` — I
fetched and diffed all three directly:

```ts
interface Task {                          // NOT exported
  ref(): this
  unref(): this
  hasRef(): boolean
}
export interface Timeout extends Task { refresh(): this }
export interface Immediate extends Task {}
```

**`bare-stream`:** same pattern, confirmed by diffing 2.13.3 vs 2.13.4 —
`highWaterMark` didn't disappear, it *moved* from `ReadableOptions` up to its
base `StreamOptions`, and `StreamOptions` is likewise declared without
`export`:

```ts
interface StreamOptions<S extends Stream = Stream> {   // NOT exported
  eagerOpen?: boolean
  highWaterMark?: number    // moved here in 2.13.4, was directly on ReadableOptions before
  ...
}
interface ReadableOptions<S extends Readable = Readable> extends StreamOptions<S> { ... }
```

I ran `extractModule()` from **current, unmodified** `scripts/bare-refgen/
extract.ts` directly against the `bare-timers` text in isolation (nothing
from this branch touches `extract.ts`). Result: `Task` is dropped entirely —
not surfaced standalone, and **not flattened into `Timeout`/`Immediate`'s
members either** (`Timeout` shows only its own `refresh`, missing the
inherited `ref`/`unref`/`hasRef`). The **committed** model at 3.2.1 shows
`Task` as its own top-level export with those three methods — meaning
whatever produced that committed model handled a non-exported base
`interface X extends Y` differently than current `extract.ts` does.

**Confirmed root cause:** inherited members from a base `interface` that is
declared *without* `export` silently vanish — neither surfaced standalone
nor flattened into the subtype that `extends` it. `test:bare-refs`'s
existing test *"interface signatures flatten members inherited via
`extends`, including across files"* passes today, so the flattening logic
works for *some* shape of inheritance (almost certainly: when the base is
itself exported, or reachable some other way) — the non-exported-base case
is the specific gap. Likely fix location: `scripts/bare-refgen/extract.ts`'s
`isContainer`/`collectMembers`/reachability walk (~line 480 area per my
read during planning) needs to also walk a base interface's own `extends`
clause when resolving members, even when that base has no export of its
own. Out of scope for this branch's plan (which never touches `extract.ts`).

### `bare-type` + `bare-ws` — genuine upstream removals, not a tooling bug

**`bare-type`:** diffed 1.1.0 vs 1.1.1 directly — the entire
`declare namespace type { export function createTag/addTag/checkTag }`
block was deleted upstream between those two releases (the same release that
added the module's first TSDoc, on `type()` itself). Nothing wrong with the
extractor here; the API surface actually shrank.

**`bare-ws`:** diffed `lib/errors.d.ts` at 3.0.0 vs 3.1.0 directly —
`static INCOMPLETE_FRAME(msg?, length?): WebSocketError` is simply gone from
the new `WebSocketError` class; every other error code is still present
(and now has full TSDoc). Real upstream removal.

Both are correct, worth-flagging content changes — exactly what
`bare-refs:changelog` exists to catch, working as designed.

## Remaining work

Steps 6 and 7 are both done (see TL;DR). What's actually left:

1. **Decide on the `extract.ts` non-exported-base-interface bug** (see
   decision point above) — fix it in this branch, or file separately and
   move on.
2. Optional, per the plan (advances `scripts/upstream-commits-state.json`,
   not `content/` — I did not run this, left for the next agent to decide
   since it commits state):
   ```bash
   npx tsx scripts/check-upstream-commits.ts
   ```
3. Decide whether to `git checkout scripts/refgen/.cache.json` to drop the
   compact-encoding-only cache bump from my isolated verification run
   before the `--all` run (it's now superseded — the `--all` run already
   advanced the 3 modules that needed it and left compact-encoding's entry
   as my earlier single-module run set it, so this is likely fine as-is,
   just flagging that it wasn't a deliberate "regenerate everything" call).
4. Commit. Nothing has been committed yet.
5. Once ready, this is `content/`-unchanged preview work — actually
   promoting to live docs (`--write`) was explicitly out of scope for this
   plan; that's a separate, deliberate next step for whoever reviews this.

## Verification checklist from the plan — final status

1. ✅ Tier selection correct (23/23 merged → `upstream`, spot-checked
   `bare-buffer`/`bare-type`)
2. ✅ Params come from upstream (`bare-tcp`, `bare-http1` spot-checked
   directly in rendered MDX); shadowed-manifest report confirmed working
3. ✅ **No silent symbol loss** — all 4 flagged cases root-caused: 2 are a
   single pre-existing, branch-unrelated `extract.ts` bug (non-exported base
   interface), 2 are genuine upstream API removals correctly surfaced by
   design
4. ✅ hyper-* tier live and inert where expected — compact-encoding gets
   real typed output (73 typed members, 6 typedefs, verified param/return
   types), the other 11 regenerated only where their npm version actually
   moved (`hypercore`, `hyperdht`, `corestore`) and are otherwise untouched
5. ✅ `content/` untouched throughout — verified after every single step
6. ✅ Full sweep (step 7): `types:check`, `check:internal-links`,
   `check:cross-links`, `check:doctypes`, `check:examples` (8/8 pass),
   `check:upstream-pins` (exit 0) — all green

## Quick orientation for resuming

```bash
cd /Users/lucas/Documents/tether/pear-docs-2
git status --short          # see everything above, plus generated/ diffs
git log --oneline -1        # still un-committed — nothing has been committed yet
```

Nothing has been committed. All work is in the working tree on
`feat/dts-source-of-truth`.

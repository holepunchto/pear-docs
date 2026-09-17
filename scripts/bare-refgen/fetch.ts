// scripts/bare-refgen/fetch.ts
//
// Fetch a published module's TypeScript declarations without installing it:
// `npm pack` the tarball, extract it, and resolve the package's declaration
// entry point. Reads only what the package actually ships to consumers — the
// real public contract.

import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, mkdtemp, readdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';

const execFile = promisify(execFileCb);

export interface FetchedPackage {
  name: string;
  version: string;
  description: string | null;
  repoUrl: string | null;
  minBare: string | null;
  native: boolean;
  /** Absolute path to the extracted `package/` directory. */
  pkgDir: string;
  /** Absolute path to the resolved entry `.d.ts`, or null if none is shipped. */
  entryDts: string | null;
  /** Additional published entry points that ship declarations. */
  subpaths: { name: string; dts: string }[];
  /** This package's own `bare-*` dependencies, from `package.json`, sorted. */
  bareDependencies: string[];
  /** Highest tier actually used to source declaration prose (see `overlayDeclaration`). */
  proseSource: ProseSource;
  /** Call to delete the temp checkout when done. */
  cleanup: () => Promise<void>;
}

export interface Pkg {
  name?: string;
  version?: string;
  description?: string;
  types?: string;
  typings?: string;
  main?: string;
  exports?: unknown;
  engines?: Record<string, string> | null;
  addon?: boolean | null;
  repository?: string | { url?: string } | null;
  dependencies?: Record<string, string> | null;
}

/** Depth-first search for a `types`/`typings` condition inside an exports map. */
function findTypesInExports(node: unknown): string | null {
  if (!node || typeof node !== 'object') return null;
  const obj = node as Record<string, unknown>;
  for (const key of ['types', 'typings']) {
    if (typeof obj[key] === 'string') return obj[key] as string;
  }
  // Prefer the "." subpath, then any nested condition object.
  const dot = obj['.'];
  if (dot !== undefined) {
    const inDot = findTypesInExports(dot);
    if (inDot) return inDot;
  }
  for (const value of Object.values(obj)) {
    const found = findTypesInExports(value);
    if (found) return found;
  }
  return null;
}

/** Resolve the declaration entry from package.json fields, with fallbacks. */
export function resolveEntryDts(pkgDir: string, pkg: Pkg): string | null {
  const candidates: (string | null)[] = [
    findTypesInExports(pkg.exports),
    pkg.types ?? null,
    pkg.typings ?? null,
    // `.d.ts` sibling of main (foo.js -> foo.d.ts), then index.d.ts.
    pkg.main ? pkg.main.replace(/\.[cm]?js$/, '.d.ts') : null,
    'index.d.ts',
  ];
  for (const rel of candidates) {
    if (!rel) continue;
    const abs = resolve(pkgDir, rel);
    if (existsSync(abs)) return abs;
  }
  return null;
}

/**
 * Additional entry points from the `exports` map (e.g. `./promises`, `./web`)
 * that ship their own declarations. The main "." entry and the `./package`
 * helper are excluded.
 */
function resolveSubpaths(pkgDir: string, pkg: Pkg, name: string): { name: string; dts: string }[] {
  const exp = pkg.exports;
  if (!exp || typeof exp !== 'object') return [];
  const out: { name: string; dts: string }[] = [];
  for (const [subpath, node] of Object.entries(exp as Record<string, unknown>)) {
    if (subpath === '.' || subpath === './package' || !subpath.startsWith('./')) continue;
    const rel = findTypesInExports(node);
    if (!rel) continue;
    const abs = resolve(pkgDir, rel);
    if (!existsSync(abs)) continue;
    out.push({ name: `${name}/${subpath.slice(2)}`, dts: abs });
  }
  return out;
}

function repoUrlOf(pkg: Pkg): string | null {
  const r = pkg.repository;
  const raw = typeof r === 'string' ? r : r?.url ?? null;
  if (!raw) return null;
  return raw
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/\.git$/, '');
}

// ---- upstream TSDoc PR branch fallback ------------------------------------
//
// scripts/bare-refgen/emit-tsdoc.ts splices TSDoc onto each module's shipped
// .d.ts and commits it on a `chore/ts-doc` branch, pushed to the user's
// `lucas-tortora/<repo>` fork for an upstream PR (see the "Descriptions →
// upstream TSDoc" section of this directory's README). Upstream has since
// merged and released most of those PRs, and the branches were never updated
// after, so a release's own TSDoc is newer than the branch: bare-subprocess's
// branch still says `kill(): void` where the release says `boolean`. So the
// branch is only a fallback, for a `.d.ts` file the tarball ships without any
// TSDoc (a module whose PR is still open, or a pinned version older than the
// release that merged it). Metadata (version, description, dependencies, …)
// always comes from the tarball.
//
// The repo name is derived from `package.json`'s own `repository` field, not
// assumed to match the npm package name — some bare-* packages' repo name
// differs from their npm slug.

const TSDOC_FORK_OWNER = 'lucas-tortora';
const TSDOC_BRANCH = 'chore/ts-doc';
const TSDOC_PRS_JSON = join(import.meta.dirname, 'tsdoc-prs.json');

/** How a module's declaration prose was ultimately sourced. */
export type ProseSource = 'upstream' | 'fork' | 'npm';

interface TsDocPrState {
  state: 'open' | 'merged' | 'closed';
  pr: number;
  mergedAt?: string;
}

let tsdocPrsCache: Record<string, TsDocPrState> | null = null;

/** Loaded once per process from the committed tsdoc-prs.json (see npm run bare-refs:poll-tsdoc). */
function tsdocPrState(npmName: string): TsDocPrState | null {
  if (tsdocPrsCache === null) {
    try {
      const raw = JSON.parse(readFileSync(TSDOC_PRS_JSON, 'utf8')) as { modules: Record<string, TsDocPrState> };
      tsdocPrsCache = raw.modules;
    } catch {
      tsdocPrsCache = {}; // missing/corrupt file → treat every module as if it had no PR
    }
  }
  return tsdocPrsCache[npmName] ?? null;
}

const defaultBranchCache = new Map<string, Promise<string | null>>();

/** GitHub's default branch for `ownerRepo`, memoized per run. Never assumes `main`. */
function resolveDefaultBranch(ownerRepo: string): Promise<string | null> {
  let pending = defaultBranchCache.get(ownerRepo);
  if (!pending) {
    pending = (async () => {
      try {
        const headers: Record<string, string> = { 'User-Agent': 'pear-docs-bare-refgen' };
        if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
        const res = await fetch(`https://api.github.com/repos/${ownerRepo}`, { headers });
        if (!res.ok) return null;
        const info = (await res.json()) as { default_branch?: string };
        return info.default_branch ?? null;
      } catch {
        return null;
      }
    })();
    defaultBranchCache.set(ownerRepo, pending);
  }
  return pending;
}

function repoNameOf(pkg: Pkg): string | null {
  const url = repoUrlOf(pkg);
  const m = url?.match(/^https:\/\/github\.com\/[^/]+\/([^/]+)\/?$/);
  return m ? m[1] : null;
}

/** Raw file content from a GitHub branch, or null if it doesn't exist (no PR branch, wrong path, network error, …). */
async function fetchRawFile(ownerRepo: string, branch: string, path: string): Promise<string | null> {
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${ownerRepo}/${branch}/${path}`);
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

/**
 * Every declared name in a `.d.ts`'s syntax tree — functions, classes,
 * interfaces, type aliases, namespaces, and their methods/properties —
 * collected as a flat bag via a plain parse (no type-checking, no cross-file
 * resolution). A coverage floor, not a full structural diff: cheap enough to
 * run on every candidate swap, and exactly what's needed to catch a PR
 * branch that's silently missing something the published `.d.ts` has.
 * `typeNames`: interface/type-alias names only, not their members.
 */
function declaredNames(sourceText: string): { names: Set<string>; typeNames: Set<string> } {
  const sf = ts.createSourceFile('coverage-check.d.ts', sourceText, ts.ScriptTarget.ESNext, true);
  const names = new Set<string>();
  const typeNames = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (
      (ts.isFunctionDeclaration(node) ||
        ts.isClassDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isTypeAliasDeclaration(node) ||
        ts.isModuleDeclaration(node) ||
        ts.isMethodSignature(node) ||
        ts.isMethodDeclaration(node) ||
        ts.isPropertySignature(node) ||
        ts.isPropertyDeclaration(node) ||
        ts.isGetAccessorDeclaration(node) ||
        ts.isSetAccessorDeclaration(node)) &&
      node.name
    ) {
      names.add(node.name.getText());
      if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) {
        typeNames.add(node.name.getText());
      }
    } else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      names.add(node.name.getText());
    } else if (ts.isExportDeclaration(node) && node.exportClause && ts.isNamedExports(node.exportClause)) {
      // `export { a, b as c }` — a dropped re-export (bare-net silently
      // losing `export { constants, errors, ... }`'s `errors`) is exactly
      // the kind of gap this check exists to catch, and specifiers aren't
      // declarations the branches above would otherwise see.
      for (const el of node.exportClause.elements) names.add(el.name.getText());
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { names, typeNames };
}

/** Whether a `.d.ts` carries any TSDoc (a `/** … *\/` block attached to a declaration). */
export function hasTsDoc(sourceText: string): boolean {
  const sf = ts.createSourceFile('tsdoc-check.d.ts', sourceText, ts.ScriptTarget.ESNext, true);
  const visit = (node: ts.Node): boolean =>
    ts.getJSDocCommentsAndTags(node).length > 0 || (ts.forEachChild(node, visit) ?? false);
  return ts.forEachChild(sf, visit) ?? false;
}

/**
 * How `candidate` compares to the published `baseline`: `phantom` if it adds a
 * name that is neither a type nor implemented by `runtime`, `missing` if it
 * drops a published name, `ok` otherwise.
 */
export function coverage(baseline: string, candidate: string, runtime = ''): 'ok' | 'missing' | 'phantom' {
  const base = declaredNames(baseline);
  const cand = declaredNames(candidate);
  for (const name of cand.names) {
    if (base.names.has(name) || cand.typeNames.has(name)) continue;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`\\b${escaped}\\b`).test(runtime)) return 'phantom';
  }
  for (const name of base.names) if (!cand.names.has(name)) return 'missing';
  return 'ok';
}

/** Whether `candidate` can stand in for `baseline` without adding or dropping API. */
export function coversBaseline(baseline: string, candidate: string, runtime = ''): boolean {
  return coverage(baseline, candidate, runtime) === 'ok';
}

/**
 * Overwrite the entry and subpath `.d.ts` files (already extracted from the
 * npm tarball, under `pkgDir`) with the same relative paths' content from the
 * user's `chore/ts-doc` fork branch, but only a file the tarball ships without
 * TSDoc, and only when the branch ships that file AND doesn't drop any name
 * the published `.d.ts` declares (bare-fetch's branch lacks
 * `Response.error`/`json`/`redirect`/`type`, added upstream after it was
 * forked). A file with TSDoc of its own, or with no usable branch, is left as
 * published: a stale branch must never win over a fresher release.
 */
async function tsDocBranchFallback(
  pkgDir: string,
  pkg: Pkg,
  entryDts: string | null,
  subpathDts: string[],
): Promise<void> {
  const repo = repoNameOf(pkg);
  if (!repo) return;
  const runtime = await runtimeSource(pkgDir);
  const swap = async (absPath: string): Promise<'ok' | 'missing' | 'phantom' | null> => {
    const published = await readFile(absPath, 'utf8');
    if (hasTsDoc(published)) return null;
    const content = await fetchRawFile(`${TSDOC_FORK_OWNER}/${repo}`, TSDOC_BRANCH, relative(pkgDir, absPath));
    if (content === null) return null;
    const result = coverage(published, content, runtime);
    if (result === 'ok') await writeFile(absPath, content);
    return result;
  };
  // an entry carrying unpublished API means the branch is ahead of or diverged from this release
  if (entryDts && (await swap(entryDts)) === 'phantom') return;
  for (const dts of subpathDts) await swap(dts);
}

/** Every published `.js`/`.cjs`/`.mjs` file under `pkgDir`, concatenated. */
async function runtimeSource(pkgDir: string): Promise<string> {
  const out: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules') await walk(abs);
      } else if (/\.(c|m)?js$/.test(entry.name)) {
        out.push(await readFile(abs, 'utf8'));
      }
    }
  };
  await walk(pkgDir);
  return out.join('\n');
}

// ---- dependency vendoring -------------------------------------------------
//
// Bare `.d.ts` files routinely import types from sibling `bare-*` packages
// (`bare-events`, `bare-stream`, …), but `fetchPackage` only ever extracts the
// ONE requested tarball — no `node_modules`, so those imports can't resolve
// and the checker silently drops anything that depends on them (inherited
// interface members via `extends`, symbols reached through a resolved alias,
// …). Below, each fetched package's `bare-*` dependencies (recursively) are
// npm-packed into a shared, run-scoped cache and symlinked into place. This
// is a declarations-only concern — nothing here is ever executed — so a
// deduped `npm pack` extraction stands in for a real `npm install`.

let sharedDepCacheDir: string | null = null;
const depCache = new Map<string, string | null>();
const depClosureLinked = new Set<string>();

async function depCacheRoot(): Promise<string> {
  if (!sharedDepCacheDir) sharedDepCacheDir = await mkdtemp(join(tmpdir(), 'bare-refgen-deps-'));
  return sharedDepCacheDir;
}

/** Delete the shared dependency cache. Call once, after the whole run finishes. */
export async function cleanupDepCache(): Promise<void> {
  if (sharedDepCacheDir) await rm(sharedDepCacheDir, { recursive: true, force: true });
  sharedDepCacheDir = null;
  depCache.clear();
  depClosureLinked.clear();
}

/** `npm pack` + extract a single dependency into the shared cache, deduped by name. */
async function vendorDep(name: string): Promise<string | null> {
  if (depCache.has(name)) return depCache.get(name)!;
  const root = await depCacheRoot();
  const dest = join(root, name);
  let result: string | null = dest;
  if (!existsSync(dest)) {
    const tmp = join(root, `.extract-${name}`);
    try {
      await mkdir(tmp, { recursive: true });
      const { stdout } = await execFile(
        'npm',
        ['pack', name, '--json', '--pack-destination', tmp],
        { maxBuffer: 64 * 1024 * 1024 },
      );
      const meta = JSON.parse(stdout) as Array<{ filename: string }>;
      await execFile('tar', ['xzf', join(tmp, meta[0].filename), '-C', tmp]);
      await rename(join(tmp, 'package'), dest);
    } catch {
      result = null; // no .d.ts shipped, fetch failed, etc — leave unresolved, same as today
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }
  depCache.set(name, result);
  return result;
}

/** A package's own `bare-*` dependencies, sorted — used for both resolution and the "Builds on …" See-also line. */
function bareDepsOf(pkg: Pkg): string[] {
  return Object.keys(pkg.dependencies ?? {}).filter((d) => d.startsWith('bare-')).sort();
}

/**
 * Symlink a package's `bare-*` dependencies into its `node_modules`, and
 * recurse into each dependency's own `bare-*` dependencies (deduped via
 * `depClosureLinked`, so a widely-used base package's own closure is only
 * walked once per run, however many dependents it has).
 */
async function linkBareDeps(pkgDir: string, pkg: Pkg): Promise<void> {
  const deps = bareDepsOf(pkg);
  if (deps.length === 0) return;
  const nodeModules = join(pkgDir, 'node_modules');
  await mkdir(nodeModules, { recursive: true });
  for (const dep of deps) {
    const link = join(nodeModules, dep);
    if (!existsSync(link)) {
      const depDir = await vendorDep(dep);
      if (!depDir) continue;
      try {
        await symlink(depDir, link, 'dir');
      } catch {
        continue;
      }
    }
    if (depClosureLinked.has(dep)) continue;
    depClosureLinked.add(dep);
    try {
      const depDir = await vendorDep(dep);
      if (!depDir) continue;
      const depPkg = JSON.parse(await readFile(join(depDir, 'package.json'), 'utf8')) as Pkg;
      await linkBareDeps(depDir, depPkg);
    } catch {
      // malformed package.json in a vendored dep — leave its own deps unresolved
    }
  }
}

/** `version` pins the tarball (`name@version`); omitted, npm `latest`. */
export async function fetchPackage(name: string, version?: string): Promise<FetchedPackage> {
  const dir = await mkdtemp(join(tmpdir(), `bare-refgen-${name}-`));
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    const { stdout } = await execFile(
      'npm',
      ['pack', version ? `${name}@${version}` : name, '--json', '--pack-destination', dir],
      { maxBuffer: 64 * 1024 * 1024 },
    );
    const meta = JSON.parse(stdout) as Array<{ filename: string }>;
    const tgz = join(dir, meta[0].filename);
    await execFile('tar', ['xzf', tgz, '-C', dir]);

    const pkgDir = join(dir, 'package');
    const pkg = JSON.parse(await readFile(join(pkgDir, 'package.json'), 'utf8')) as Pkg;
    await linkBareDeps(pkgDir, pkg);

    const entryDts = resolveEntryDts(pkgDir, pkg);
    const subpaths = resolveSubpaths(pkgDir, pkg, pkg.name ?? name);
    await tsDocBranchFallback(pkgDir, pkg, entryDts, subpaths.map((sp) => sp.dts));

    return {
      name: npmName,
      version: pkg.version ?? '0.0.0',
      description: pkg.description ?? null,
      repoUrl: repoUrlOf(pkg),
      minBare: pkg.engines?.bare ?? null,
      native: pkg.addon === true,
      pkgDir,
      entryDts,
      subpaths,
      bareDependencies: bareDepsOf(pkg),
      proseSource: summarizeProseSource(tiers),
      cleanup,
    };
  } catch (err) {
    await cleanup();
    throw err;
  }
}

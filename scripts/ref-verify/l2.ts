// scripts/ref-verify/l2.ts
//
// L2 static surface. Generated pages are re-rendered at their pin and diffed;
// hand-written pages are compared with the upstream source at their pin.

import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { OUT_DIR } from '../bare-refgen/config';
import { cleanupDepCache, fetchPackage } from '../bare-refgen/fetch';
import { renderModule } from '../bare-refgen/index';
import { loadLayout } from '../bare-refgen/layout';
import type { BareModel } from '../bare-refgen/model';
import { renderPage } from '../bare-refgen/render';
import { extractAst } from '../refgen/extract-ast';
import { compareDocumented, compareUndocumented } from './compare';
import { documented } from './documented';
import { pending, result, skip, type Finding, type LevelResult } from './findings';
import type { PageEntry } from './inventory';
import { analyze, readReadme, readSources } from './source';

const exec = promisify(execFile);
const CACHE = resolve(process.env.REF_VERIFY_CACHE ?? '.ref-verify-tmp/upstream');

/** Shallow checkout of a repo at the tag for `version`, reused across runs. */
async function checkout(repo: string, version: string): Promise<string> {
  const dir = join(CACHE, `${repo.replace('/', '__')}@${version}`);
  if (existsSync(join(dir, '.git'))) return dir;
  await mkdir(CACHE, { recursive: true });
  let failure: unknown;
  for (const tag of [`v${version}`, version]) {
    try {
      await rm(dir, { recursive: true, force: true });
      await exec('git', ['clone', '-q', '--depth', '1', '--branch', tag, `https://github.com/${repo}.git`, dir]);
      return dir;
    } catch (err) {
      failure = err;
    }
  }
  throw new Error(`no tag for ${repo}@${version}: ${(failure as Error).message.split('\n')[0]}`);
}

/** Lines that differ between two texts, compared as multisets. */
export function lineDiff(page: string, regen: string): { onlyPage: string[]; onlyRegen: string[] } {
  const minus = (a: string[], b: string[]) => {
    const left = new Map<string, number>();
    for (const line of b) left.set(line, (left.get(line) ?? 0) + 1);
    return a.filter((line) => {
      const n = left.get(line) ?? 0;
      if (n) left.set(line, n - 1);
      return !n;
    });
  };
  const a = page.split('\n');
  const b = regen.split('\n');
  return { onlyPage: minus(a, b), onlyRegen: minus(b, a) };
}

/**
 * Why a page differs from a fresh render. A page that still matches its committed
 * model was not edited by hand: the fresh render moved because dependencies are
 * resolved at their latest release, and some members are inherited from them.
 */
export function gradeDrift(page: string, fresh: string, committed: string | null): Pick<Finding, 'severity' | 'rule' | 'message'> | null {
  if (fresh === page) return null;
  const { onlyPage, onlyRegen } = lineDiff(page, fresh);
  const show = (lines: string[]) => lines.filter((l) => l.trim()).slice(0, 3).map((l) => JSON.stringify(l.slice(0, 140))).join(' ');
  const delta = `${onlyPage.length} line(s) only on the page ${show(onlyPage)}; ${onlyRegen.length} only in the regeneration ${show(onlyRegen)}`;
  return committed === page
    ? { severity: 'P2', rule: 'dependency-drift', message: `matches its committed model, but regenerating at the pin now differs: ${delta}` }
    : { severity: 'P1', rule: 'generator-drift', message: `matches neither its committed model nor a pinned regeneration: ${delta}` };
}

async function committedRender(name: string): Promise<string | null> {
  const file = join(OUT_DIR, name, 'api-model.json');
  if (!existsSync(file)) return null;
  return renderPage(JSON.parse(readFileSync(file, 'utf8')) as BareModel, await loadLayout(name)).mdx;
}

async function generatedPage(entry: PageEntry): Promise<LevelResult> {
  const mdx = readFileSync(entry.page, 'utf8');
  const { version } = documented(mdx);
  const rendered = await renderModule(entry.package!, version!);
  const at = { page: entry.page, level: 'L2' as const, subject: 'page' };
  if (rendered.skip) {
    return result([{ ...at, severity: 'P1', rule: 'regen-empty', message: `regenerating ${entry.package}@${version} produced nothing (${rendered.skip})` }]);
  }
  const drift = gradeDrift(mdx, rendered.mdx, await committedRender(entry.package!));
  return result(drift ? [{ ...at, ...drift }] : []);
}

async function sourcePage(entry: PageEntry): Promise<LevelResult> {
  const mdx = readFileSync(entry.page, 'utf8');
  const doc = documented(mdx);
  if (!doc.version) return skip('unpinned page; see L1');
  const origin = `${entry.package}@${doc.version}`;
  const findings: Finding[] = [];
  if (entry.class === 'B') {
    const dir = await checkout(entry.repo!, doc.version);
    const surface = analyze(readSources(dir), readReadme(dir));
    findings.push(...compareDocumented(entry.page, doc, surface, origin));
    findings.push(...compareUndocumented(entry.page, doc, extractAst(dir).classes, origin));
  } else {
    const pkg = await fetchPackage(entry.package!, doc.version);
    try {
      findings.push(...compareDocumented(entry.page, doc, analyze(readSources(pkg.pkgDir), readReadme(pkg.pkgDir)), origin));
    } finally {
      await pkg.cleanup();
    }
  }
  if (!doc.members.length && !doc.events.length && !doc.options.length) {
    findings.push({
      page: entry.page, level: 'L2', severity: 'P3', rule: 'nothing-parsed', subject: 'page',
      message: 'no members, events or options were recognised on the page, so nothing was compared',
    });
  }
  return result(findings);
}

/** Every module page must be listed in the module index. */
function moduleIndex(entry: PageEntry, all: PageEntry[]): LevelResult {
  const text = readFileSync(entry.page, 'utf8');
  return result(
    all
      .filter((e) => e.class === 'A' || e.class === 'C')
      .map((e) => basename(e.page, '.mdx'))
      .filter((slug) => !new RegExp(`/bare/reference/bare/modules/${slug}(?![\\w-])`).test(text))
      .map((slug): Finding => ({
        page: entry.page, level: 'L2', severity: 'P2', rule: 'unlisted-module', subject: slug,
        message: `the module index does not link the ${slug} page`,
      })),
  );
}

export async function runL2(entries: PageEntry[], all: PageEntry[]): Promise<Map<string, LevelResult>> {
  const out = new Map<string, LevelResult>();
  try {
    for (const entry of entries) {
      try {
        if (entry.page.endsWith('/bare/reference/bare/modules/index.mdx')) out.set(entry.page, moduleIndex(entry, all));
        else if (entry.class === 'H') out.set(entry.page, pending('index completeness: Phase 5'));
        else if (entry.kind === 'generated') out.set(entry.page, await generatedPage(entry));
        else if ('ABC'.includes(entry.class)) out.set(entry.page, await sourcePage(entry));
        else out.set(entry.page, pending('verifier for this page class: Phase 5'));
      } catch (err) {
        out.set(entry.page, {
          verdict: 'fail',
          findings: [{
            page: entry.page, level: 'L2', severity: 'P1', rule: 'verifier-error', subject: 'page',
            message: (err as Error).message.split('\n')[0],
          }],
        });
      }
      process.stderr.write(`L2 ${out.size}/${entries.length}\r`);
    }
  } finally {
    await cleanupDepCache();
  }
  process.stderr.write('\n');
  return out;
}

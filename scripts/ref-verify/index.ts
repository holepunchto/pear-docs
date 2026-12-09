// scripts/ref-verify/index.ts
//
// Verify the reference pages and report a verdict for every page and level.
//
//   npm run verify:refs                              # every page, L0–L2
//   npm run verify:refs -- --only bare-os,hyperswarm
//   npm run verify:refs -- --level L2
//   npm run verify:refs -- --changed origin/published # pages touched since a ref
//
//   --write            also write the report to docs/ref-verify/
//   --update-baseline  record the current P0–P2 findings as known
//   --fail-on-new      exit 1 on a P0–P2 finding that is not in the baseline

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { findingKey, LEVELS, pending, skip, type Level, type LevelResult } from './findings';
import { inventoryErrors, levelsFor, listRefPages, readInventory, type PageEntry } from './inventory';
import { runL0 } from './l0';
import { runL1 } from './l1';
import { runL2 } from './l2';
import { writeReport, type Results } from './report';

const BASELINE = 'scripts/ref-verify/baseline.json';
const IMPLEMENTED: Level[] = ['L0', 'L1', 'L2'];
const NOT_YET: Partial<Record<Level, string>> = {
  L3: 'runtime surface: Phase 3',
  L4: 'snippets: Phase 3',
  L5: 'behaviour tests: Phase 4',
};

const flag = (name: string) => process.argv.includes(`--${name}`);
const option = (name: string): string[] | null => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? null : (process.argv[i + 1] ?? '').split(',').filter(Boolean);
};
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** Pages affected by a diff: the page itself, or a layout that renders it. */
export function pagesForChanges(files: string[], entries: PageEntry[]): PageEntry[] {
  const layouts = new Set(
    files.flatMap((f) => f.match(/^scripts\/(?:bare-)?refgen\/layouts\/([\w-]+)\./)?.[1] ?? []),
  );
  const changed = new Set(files);
  return entries.filter((e) => changed.has(e.page) || layouts.has(basename(e.page, '.mdx')));
}

function select(entries: PageEntry[]): PageEntry[] {
  const since = option('changed');
  if (since) return pagesForChanges(git('diff', '--name-only', `${since[0]}...HEAD`).split('\n'), entries);
  const only = option('only');
  if (!only) return entries;
  return only.flatMap((spec) => {
    const hits = entries.filter((e) => basename(e.page, '.mdx') === spec || e.page === spec);
    if (!hits.length) throw new Error(`--only ${spec} matches no reference page`);
    return hits;
  });
}

async function main(): Promise<void> {
  const inventory = readInventory();
  const errors = inventoryErrors(inventory, await listRefPages());
  if (errors.length) {
    console.error(errors.map((e) => `❌ ${e}`).join('\n'));
    process.exit(1);
  }
  const entries = select(inventory);
  if (!entries.length) {
    console.log('No reference pages to verify.');
    return;
  }
  const wanted = (option('level') as Level[] | null) ?? IMPLEMENTED;
  const unknown = wanted.filter((l) => !LEVELS.includes(l));
  if (unknown.length) throw new Error(`unknown level: ${unknown.join(', ')}`);

  const results: Results = new Map(entries.map((e) => [e.page, {}]));
  const runners = { L0: runL0, L1: runL1, L2: (list: PageEntry[]) => runL2(list, inventory) };
  for (const level of LEVELS) {
    const applicable = entries.filter((e) => levelsFor(e).includes(level));
    const toRun = applicable.filter((e) => !e.skip?.[level]);
    let ran = new Map<string, LevelResult>();
    if (level in runners && wanted.includes(level) && toRun.length) {
      console.error(`${level}: ${toRun.length} page(s)`);
      ran = await runners[level as keyof typeof runners](toRun);
    }
    for (const e of applicable) {
      const reason = e.skip?.[level];
      results.get(e.page)![level] = reason ? skip(reason) : (ran.get(e.page) ?? pending(NOT_YET[level] ?? 'not run'));
    }
  }

  const commit = git('rev-parse', '--short=8', 'HEAD');
  writeReport('.ref-verify-tmp/report', entries, results, commit);
  if (flag('write')) writeReport('docs/ref-verify', entries, results, commit);

  const findings = entries.flatMap((e) => Object.values(results.get(e.page)!).flatMap((r) => r!.findings));
  const known: string[] = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : [];
  const blocking = findings.filter((f) => f.severity !== 'P3');
  const fresh = blocking.filter((f) => !known.includes(findingKey(f)));

  for (const level of LEVELS.filter((l) => wanted.includes(l))) {
    const verdicts = entries.flatMap((e) => results.get(e.page)![level]?.verdict ?? []);
    const count = (v: string) => verdicts.filter((x) => x === v).length;
    console.log(`${level}  pass ${count('pass')}  fail ${count('fail')}  review ${count('review')}  skip ${count('skip')}  pending ${count('pending')}`);
  }
  console.log(`findings: ${['P0', 'P1', 'P2', 'P3'].map((s) => `${s} ${findings.filter((f) => f.severity === s).length}`).join('  ')}  (new since baseline: ${fresh.length})`);
  console.log('report: .ref-verify-tmp/report/REPORT.md');

  if (flag('update-baseline')) {
    // Keep entries for pages and levels this run did not cover.
    const covered = new Set(entries.flatMap((e) => wanted.map((l) => `${e.page}|${l}|`)));
    const kept = known.filter((k) => !covered.has(k.split('|').slice(0, 2).join('|') + '|'));
    const next = [...new Set([...kept, ...blocking.map(findingKey)])].sort();
    writeFileSync(BASELINE, JSON.stringify(next, null, 1) + '\n');
    console.log(`baseline: ${next.length} known finding(s)`);
  }
  if (flag('fail-on-new') && fresh.length) {
    console.error(fresh.map((f) => `❌ ${f.severity} ${f.page} ${f.level} ${f.message}`).join('\n'));
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith('ref-verify/index.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

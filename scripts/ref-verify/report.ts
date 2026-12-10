// scripts/ref-verify/report.ts
//
// The verdict matrix (every page × every level) and the findings, as JSON and Markdown.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT_DIR } from '../helpers';
import { LEVELS, type Level, type LevelResult, type Verdict } from './findings';
import type { PageEntry } from './inventory';

export type Results = Map<string, Partial<Record<Level, LevelResult>>>;

const VERDICTS: Verdict[] = ['pass', 'fail', 'review', 'skip', 'pending'];
const CELL: Record<Verdict, string> = { pass: 'pass', fail: '**fail**', review: 'review', skip: 'skip', pending: 'pending' };

const short = (page: string) => page.slice(CONTENT_DIR.length + 1).replace(/\.mdx$/, '');
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
const escape = (s: string) => s.replace(/\|/g, '\\|').replace(/\{/g, '&#123;').replace(/</g, '&lt;');

export function renderMarkdown(entries: PageEntry[], results: Results, commit: string): string {
  const all = entries.flatMap((e) => Object.values(results.get(e.page) ?? {}));
  const findings = all
    .flatMap((r) => r!.findings)
    .sort((a, b) => a.severity.localeCompare(b.severity) || a.page.localeCompare(b.page) || a.level.localeCompare(b.level));

  const counts = table(
    ['Level', ...VERDICTS],
    LEVELS.map((level) => [
      level,
      ...VERDICTS.map((v) => String(entries.filter((e) => results.get(e.page)?.[level]?.verdict === v).length)),
    ]),
  );
  const bySeverity = (['P0', 'P1', 'P2', 'P3'] as const).map((s) => {
    const list = findings.filter((f) => f.severity === s);
    const body = list.length
      ? table(['Page', 'Level', 'Rule', 'Finding'], list.map((f) => [short(f.page), f.level, f.rule, escape(f.message)]))
      : 'None.';
    return `## ${s} (${list.length})\n\n${body}`;
  });
  const matrix = table(
    ['Page', 'Class', ...LEVELS],
    entries.map((e) => [short(e.page), e.class, ...LEVELS.map((l) => { const r = results.get(e.page)?.[l]; return r ? CELL[r.verdict] : '–'; })]),
  );

  return [
    '# Reference verification report',
    `Commit \`${commit}\`, ${entries.length} page(s), ${findings.length} finding(s).`,
    'Verdicts: `fail` has a P0–P2 finding; `review` has only P3 items that a person must judge; `pending` was not run or has no verifier yet; `–` does not apply to the page class.',
    '## Verdicts by level',
    counts,
    ...bySeverity,
    '## Page matrix',
    matrix,
  ].join('\n\n') + '\n';
}

export function writeReport(dir: string, entries: PageEntry[], results: Results, commit: string): void {
  mkdirSync(dir, { recursive: true });
  const json = {
    commit,
    pages: entries.map((e) => ({ page: e.page, class: e.class, tier: e.tier ?? null, levels: results.get(e.page) ?? {} })),
  };
  writeFileSync(join(dir, 'REPORT.json'), JSON.stringify(json, null, 1) + '\n');
  writeFileSync(join(dir, 'REPORT.md'), renderMarkdown(entries, results, commit));
}

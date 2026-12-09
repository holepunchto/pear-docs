// scripts/ref-verify/l1.ts
//
// L1 pinned: which upstream version a page describes, and how far behind it is.
// Grading comes from check-upstream-pins.ts.

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { CONTENT_DIR } from '../helpers';
import { result, skip, type LevelResult, type Severity } from './findings';
import type { PageEntry } from './inventory';

const exec = promisify(execFile);

export interface PinRow {
  page: string;
  pkg: string | null;
  pinned: string | null;
  latest: string | null;
  severity: 'ok' | 'info' | 'warn' | 'action' | 'unpinned' | 'unknown';
  note: string;
}

const SEVERITY: Record<Exclude<PinRow['severity'], 'ok'>, Severity> = {
  action: 'P1',
  warn: 'P2',
  unpinned: 'P2',
  info: 'P3',
  unknown: 'P3',
};

export function gradeRow(entry: PageEntry, row: PinRow | undefined): LevelResult {
  if (!row) return skip('the page has a version dropdown covering several releases');
  if (row.severity === 'ok') return result([]);
  const versions = row.pinned && row.latest ? `${row.pkg} ${row.pinned}, npm latest ${row.latest}: ` : '';
  return result([{
    page: entry.page,
    level: 'L1',
    severity: SEVERITY[row.severity],
    rule: row.severity === 'unpinned' ? 'unpinned' : 'version-drift',
    // The latest version is part of the identity: a newer release is a new finding.
    subject: row.latest ?? 'page',
    message: versions + row.note,
  }]);
}

export async function runL1(entries: PageEntry[]): Promise<Map<string, LevelResult>> {
  const { stdout } = await exec('npx', ['tsx', 'scripts/check-upstream-pins.ts', '--json'], { maxBuffer: 16 * 1024 * 1024 });
  const rows = new Map((JSON.parse(stdout) as PinRow[]).map((r) => [`${CONTENT_DIR}/${r.page}`, r]));
  return new Map(entries.map((e) => [e.page, gradeRow(e, rows.get(e.page))]));
}

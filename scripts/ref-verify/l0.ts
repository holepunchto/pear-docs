// scripts/ref-verify/l0.ts
//
// L0 published: each reference page is served, and the live Markdown twin has the
// same headings as the one this checkout builds.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT_DIR } from '../helpers';
import { pending, result, type Finding, type LevelResult } from './findings';
import type { PageEntry } from './inventory';

const SITE = (process.env.SMOKE_SITE ?? 'https://docs.pears.com').replace(/\/+$/, '');
const CONCURRENCY = 8;

export const route = (page: string): string =>
  page.slice(CONTENT_DIR.length).replace(/\.mdx$/, '').replace(/\/index$/, '');

export function headings(markdown: string): string[] {
  let fenced = false;
  return markdown.split('\n').filter((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return false;
    }
    return !fenced && /^#{1,6} /.test(line);
  });
}

async function checkPage(entry: PageEntry): Promise<LevelResult> {
  const path = route(entry.page);
  const local = join('out', `${path}.md`);
  if (!existsSync(local)) return pending(`${local} is missing; run \`npm run build\``);
  const findings: Finding[] = [];
  const add = (severity: 'P0' | 'P1', rule: string, message: string) =>
    findings.push({ page: entry.page, level: 'L0', severity, rule, subject: path, message });

  const html = await fetch(`${SITE}${path}/`, { method: 'HEAD' });
  if (!html.ok) add('P0', 'not-live', `${path}/ answers HTTP ${html.status}`);
  const md = await fetch(`${SITE}${path}.md`);
  if (!md.ok) add('P0', 'no-markdown-twin', `${path}.md answers HTTP ${md.status}`);
  else {
    const live = headings(await md.text());
    const built = headings(readFileSync(local, 'utf8'));
    if (live.join('\n') !== built.join('\n')) {
      const missing = built.filter((h) => !live.includes(h));
      const extra = live.filter((h) => !built.includes(h));
      add(
        'P1',
        'live-differs',
        `headings differ from this checkout: ${missing.length} not live ${JSON.stringify(missing.slice(0, 3))}, ${extra.length} only live ${JSON.stringify(extra.slice(0, 3))}`,
      );
    }
  }
  return result(findings);
}

export async function runL0(entries: PageEntry[]): Promise<Map<string, LevelResult>> {
  const out = new Map<string, LevelResult>();
  const queue = [...entries];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let entry = queue.shift(); entry; entry = queue.shift()) {
        try {
          out.set(entry.page, await checkPage(entry));
        } catch (err) {
          out.set(entry.page, pending(`request failed: ${(err as Error).message}`));
        }
      }
    }),
  );
  return out;
}

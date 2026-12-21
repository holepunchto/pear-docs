// scripts/ref-verify/inventory.ts
//
// One entry per reference page. A page without an entry fails the run, so a new
// page cannot go unverified by omission.
//
//   tsx scripts/ref-verify/inventory.ts          # check pages.json
//   tsx scripts/ref-verify/inventory.ts --init   # add missing entries, drop stale ones

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { CONTENT_DIR, getFiles } from '../helpers';
import { frontmatter } from './documented';
import type { Level } from './findings';

export type PageClass = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

export interface PageEntry {
  page: string;
  class: PageClass;
  /** `generated` pages are rendered by bare-refgen from a committed model. */
  kind: 'generated' | 'handwritten';
  package?: string;
  repo?: string;
  /** 1 = behaviour tests (L5). */
  tier?: 1;
  /** Levels that cannot apply to this page, with the reason. */
  skip?: Partial<Record<Level, string>>;
}

export const PAGES_JSON = 'scripts/ref-verify/pages.json';
const TOP_BARE_MODULES = 12;
const MODULES = `${CONTENT_DIR}/bare/reference/bare/modules/`;

export const CLASS_LEVELS: Record<PageClass, Level[]> = {
  A: ['L0', 'L1', 'L2', 'L3', 'L4'],
  B: ['L0', 'L1', 'L2', 'L3', 'L4', 'L5'],
  C: ['L0', 'L1', 'L2', 'L3', 'L4'],
  D: ['L0', 'L1', 'L2', 'L4'],
  E: ['L0', 'L1', 'L2', 'L4'],
  F: ['L0', 'L1', 'L2', 'L4'],
  G: ['L0', 'L1', 'L2', 'L4'],
  H: ['L0', 'L2'],
};

export function levelsFor(entry: PageEntry): Level[] {
  const levels = [...CLASS_LEVELS[entry.class]];
  if (entry.tier === 1 && !levels.includes('L5')) levels.push('L5');
  if (entry.page.endsWith('/bare/reference/bare/runtime.mdx')) levels.splice(3, 0, 'L3');
  return levels;
}

export function classify(page: string, pinned: boolean): PageClass {
  const rel = page.slice(CONTENT_DIR.length + 1).replace(/\.mdx$/, '');
  if (rel === 'bare/reference/bare/modules/index') return 'H';
  if (rel === 'pear/reference/modules/pear-modules') return 'H';
  if (/^(pear|p2p|bare)\/reference\/index$/.test(rel)) return 'H';
  if (rel.startsWith('bare/reference/bare/modules/')) return pinned ? 'A' : 'C';
  if (/^p2p\/reference\/(building-blocks|helpers)\//.test(rel)) return 'B';
  if (/^bare\/reference\/(bare\/(runtime|embedder-context|cli|bare-kit)|native-addon-prebuilds)$/.test(rel)) return 'D';
  if (rel.startsWith('bare/reference/bare/native-hosts/')) return 'E';
  if (rel === 'pear/reference/pear/cli' || rel === 'pear/reference/pear/pear-make' || rel === 'bare/reference/bare/cable' || rel.startsWith('p2p/reference/tools/')) return 'F';
  if (/^pear\/reference\/(pear\/(runtime|configuration|mobile|mobile-boot-control|api)|ci-and-release\/[^/]+)$/.test(rel)) return 'G';
  if (/^pear\/reference\/modules\/[^/]+$/.test(rel)) return pinned ? 'A' : 'C';
  throw new Error(`no class rule for ${page}`);
}

export async function listRefPages(): Promise<string[]> {
  const pages: string[] = [];
  for (const product of ['pear', 'p2p', 'bare']) {
    pages.push(...(await getFiles(join(CONTENT_DIR, product, 'reference'))));
  }
  return pages.filter((p) => p.endsWith('.mdx')).sort();
}

const isPinned = (page: string) => Boolean(frontmatter(readFileSync(page, 'utf8')).upstreamVersion);

const kindOf = (page: string): PageEntry['kind'] =>
  page.startsWith(MODULES) && existsSync(join('generated/bare-refs', basename(page, '.mdx'), 'api-model.json'))
    ? 'generated'
    : 'handwritten';

const P2P_UPSTREAM: Record<string, { package: string; repo: string }> = {
  mirrordrive: { package: 'mirror-drive', repo: 'holepunchto/mirror-drive' },
  secretstream: { package: '@hyperswarm/secret-stream', repo: 'holepunchto/hyperswarm-secret-stream' },
};

function newEntry(page: string): PageEntry {
  const file = basename(page, '.mdx');
  // a frozen major page, <name>/v<N>.mdx, documents <name>
  const slug = /^v\d+$/.test(file) ? basename(dirname(page)) : file;
  const cls = classify(page, isPinned(page));
  const entry: PageEntry = { page, class: cls, kind: kindOf(page) };
  if (cls === 'A' || cls === 'C') Object.assign(entry, { package: slug, repo: `holepunchto/${slug}` });
  if (cls === 'B') Object.assign(entry, P2P_UPSTREAM[slug] ?? { package: slug, repo: `holepunchto/${slug}` }, { tier: 1 });
  if (page.endsWith('/embedder-context.mdx')) Object.assign(entry, { package: 'bare', repo: 'holepunchto/bare' });
  return entry;
}

function topModules(entries: PageEntry[]): Set<string> {
  const downloads = JSON.parse(readFileSync('scripts/bare-refgen/downloads.json', 'utf8')) as Record<string, number>;
  return new Set(
    entries
      .filter((e) => e.class === 'A')
      .sort((a, b) => (downloads[b.package!] ?? 0) - (downloads[a.package!] ?? 0))
      .slice(0, TOP_BARE_MODULES)
      .map((e) => e.page),
  );
}

export function readInventory(): PageEntry[] {
  return existsSync(PAGES_JSON) ? (JSON.parse(readFileSync(PAGES_JSON, 'utf8')) as PageEntry[]) : [];
}

/** Problems that make the inventory untrustworthy. Empty when it matches the content tree. */
export function inventoryErrors(
  entries: PageEntry[],
  pages: string[],
  pinned: (page: string) => boolean = isPinned,
  kind: (page: string) => PageEntry['kind'] = kindOf,
): string[] {
  const errors: string[] = [];
  const byPage = new Map(entries.map((e) => [e.page, e]));
  if (byPage.size !== entries.length) errors.push('duplicate entries in pages.json');
  for (const page of pages) {
    const entry = byPage.get(page);
    if (!entry) {
      errors.push(`unlisted page: ${page}`);
      continue;
    }
    const cls = classify(page, pinned(page));
    if (cls !== entry.class) errors.push(`${page}: listed as class ${entry.class}, now ${cls}`);
    if (kind(page) !== entry.kind) errors.push(`${page}: listed as ${entry.kind}, now ${kind(page)}`);
  }
  const present = new Set(pages);
  for (const e of entries) if (!present.has(e.page)) errors.push(`stale entry: ${e.page}`);
  return errors;
}

async function main(): Promise<void> {
  const pages = await listRefPages();
  if (process.argv.includes('--init')) {
    const old = new Map(readInventory().map((e) => [e.page, e]));
    const entries = pages.map((page) => {
      const fresh = newEntry(page);
      const kept = old.get(page);
      return kept ? { ...fresh, ...(kept.skip ? { skip: kept.skip } : {}) } : fresh;
    });
    const top = topModules(entries);
    for (const e of entries) if (top.has(e.page)) e.tier = 1;
    writeFileSync(PAGES_JSON, '[\n' + entries.map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]\n');
    console.log(`wrote ${entries.length} entries to ${PAGES_JSON}`);
    return;
  }
  const errors = inventoryErrors(readInventory(), pages);
  if (errors.length) {
    console.error(errors.map((e) => `❌ ${e}`).join('\n'));
    console.error('\nRun `tsx scripts/ref-verify/inventory.ts --init` and review the diff.');
    process.exit(1);
  }
  console.log(`✅ ${pages.length} reference pages are all listed.`);
}

if (process.argv[1]?.endsWith('inventory.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

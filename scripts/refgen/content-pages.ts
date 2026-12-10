// scripts/refgen/content-pages.ts
//
// Locate a reference page by slug. Paths are relative to the repo root.

import { readdirSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';

// Reference pages are split across the product roots, so search all of them.
const CONTENT_ROOTS = ['content/p2p/reference', 'content/bare/reference', 'content/pear/reference'];

/** Path of `<slug>.mdx` under any reference root, or null when no page exists. */
export function findContentPage(slug: string): string | null {
  for (const root of CONTENT_ROOTS) {
    if (!existsSync(root)) continue;
    const hit = readdirSync(root, { recursive: true, encoding: 'utf8' }).find(
      (p) => basename(p) === `${slug}.mdx`
    );
    if (hit) return join(root, hit);
  }
  return null;
}

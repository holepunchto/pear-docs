// Vendored from @tetherto/docs-seo-og@1.1.1.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { TetherPage } from './core';

export type PageImageResult = {
  segments: string[];
  /** Root-relative URL, e.g. `/og/docs/foo/image.webp?v=1a2b3c4d` */
  url: string;
};

// The filename never changes, so a content hash makes caches refetch new renders.
function versionQuery(url: string): string {
  const file = path.join(process.cwd(), 'public', url);
  if (!existsSync(file)) return '';
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
  return `?v=${hash.slice(0, 8)}`;
}

/**
 * OG image segments and root-relative URL (Fumadocs convention: terminal `image.webp`).
 * With `output: 'export'`, run `precomputeTakumiOgImages` from `scripts/og/precompute.tsx` before
 * `next build` so these paths exist under `public/`. For dynamic SSR, use a Route Handler instead.
 * @see https://fumadocs.dev/docs/integrations/og/takumi
 */
export function getPageImage(
  page: TetherPage,
  ogRouteBase = '/og/docs',
): PageImageResult {
  const segments = [...page.slugs, 'image.webp'];
  const base = ogRouteBase.replace(/\/$/, '');
  const url = `${base}/${segments.join('/')}`;
  return {
    segments,
    url: `${url}${versionQuery(url)}`,
  };
}

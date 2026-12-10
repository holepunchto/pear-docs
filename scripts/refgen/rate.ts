// scripts/refgen/rate.ts
//
// Ground-truth parity: rate the generated model against the existing
// hand-authored reference page (content/*/reference/**/<slug>.mdx).
//
// The curated MDX is the oracle for "did we capture the API". Every method the
// human documented (`#### \`signature\`` heading) should appear in the generated
// model; anything missing is a real extraction gap (the most important fidelity
// signal). Symbols the generator found but the page lacks are reported as extra
// coverage.

import { readFileSync } from 'node:fs';
import type { ApiModel } from './model';
import { pageSymbols, memberId } from './identity';
import { findContentPage } from './content-pages';

export interface Parity {
  mdxPath: string;
  totalMdx: number;
  covered: number;
  pct: number;
  missing: string[]; // documented by hand, absent from the model — extraction gaps
  extra: string[]; // in the model, not on the curated page
}

/** Compare a model to the curated MDX page; null when no page exists yet. */
export function rateAgainstMdx(model: ApiModel): Parity | null {
  const mdxPath = findContentPage(model.slug);
  if (!mdxPath) return null;

  const expected = pageSymbols(readFileSync(mdxPath, 'utf8'));
  const generated = new Set(model.classes.flatMap((c) => c.methods.map(memberId)));

  const missing = [...expected].filter((n) => !generated.has(n)).sort();
  const extra = [...generated].filter((n) => !expected.has(n)).sort();
  const covered = expected.size - missing.length;

  return {
    mdxPath,
    totalMdx: expected.size,
    covered,
    pct: expected.size ? Math.round((covered / expected.size) * 100) : 100,
    missing,
    extra,
  };
}

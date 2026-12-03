// scripts/refgen/sync.ts
//
// Curated-page sync — keep the hand-authored content/*/reference pages factually in
// step with upstream WITHOUT touching prose, groupings, ordering or hand-authored
// entries.
//
// Why so light-touch: the upstream READMEs are flat (no semantic groups), and the
// curated pages' groupings, reading order and per-method prose are richer than
// anything the model can synthesize. So a generated block can only regress them.
// The single thing the model knows better than a curated page is where each member
// lives in source at the current release. The sync therefore makes exactly one
// kind of edit: it repoints each pinned `…/blob/vX/…` source link under a member
// heading to the member's current tag + line. Everything else is preserved verbatim.
//
// A link is repointed only when the heading names one member that has exactly one
// location in the same file; anything else stays on its old tag and is reported.
//
// New upstream members and page-only (hand-authored) entries are reported, never
// edited — where a member belongs and how it reads are human decisions.

import type { ApiModel } from './model';
import { symbolId, memberId, memberKey, pageSymbols } from './identity';

export interface SyncResult {
  content: string;
  /** Links repointed to the current release. */
  updatedLinks: number;
  /** Documented model members with no matching heading on the page (candidate additions). */
  additions: string[];
  /** Page methods whose source link has no matching model member (hand-authored beyond upstream). */
  unmatched: string[];
  /** Outdated links left alone because no single safe target exists; check by hand. */
  stale: string[];
}

const HEADING_RE = /^####\s+`(.+)`\s*$/;
// A pinned blob link: capture [1] full URL and [2] the `vX.Y.Z` tag.
const LINK_RE = /\((https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/(v[\w.-]+)\/[^)]+)\)/;

/** `owner/repo` + file path of a blob link, ignoring tag and line. */
const linkFile = (url: string) => url.replace(/\/blob\/[^/]+/, '').replace(/#.*$/, '');

/** `memberKey` a heading refers to, or null when it names no single member. */
function headingKey(signature: string, classNames: string[]): string | null {
  if (signature.includes('`')) return null; // `a()` / `b()`: a link could mean either
  const id = symbolId(signature);
  if (!id) return null;
  const isStatic = classNames.some((c) => new RegExp(`\\b${c}\\.${id}\\b`).test(signature));
  return isStatic ? `static:${id}` : id;
}

/** Refresh the pinned GitHub source links on a curated page; preserve all else. */
export function syncSourceLinks(mdx: string, model: ApiModel): SyncResult {
  const linksByKey = new Map<string, Set<string>>(); // memberKey -> current sourceLinks
  const present = new Set<string>(); // every model member identity
  const documented = new Set<string>(); // README-documented identities only
  const classNames: string[] = [];
  for (const cls of model.classes) {
    if (cls.name) classNames.push(cls.name);
    for (const m of cls.methods) {
      const id = memberId(m);
      present.add(id);
      if (m.source.includes('readme')) documented.add(id);
      if (!m.sourceLink) continue;
      const key = memberKey(m);
      linksByKey.set(key, (linksByKey.get(key) ?? new Set()).add(m.sourceLink));
    }
  }

  // Every documented symbol on the page (headings + compact bullets), so events
  // and properties written as bullets aren't mistaken for missing coverage.
  const seen = pageSymbols(mdx);

  const lines = mdx.split('\n');
  let heading: string | null = null;
  let updatedLinks = 0;
  const unmatched = new Set<string>();
  const stale: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(HEADING_RE);
    if (h) {
      heading = h[1].trim();
      continue;
    }
    if (!heading) continue;

    const link = lines[i].match(LINK_RE);
    // Only repoint when the pinned tag is behind the model's release. Leaving
    // already-current links alone avoids churning line numbers needlessly.
    if (!link || link[2] === model.tag) continue;

    const key = headingKey(heading, classNames);
    const targets = [...((key && linksByKey.get(key)) || [])].filter(
      (target) => linkFile(target) === linkFile(link[1])
    );
    if (targets.length === 1) {
      lines[i] = lines[i].slice(0, link.index) + lines[i].slice(link.index!).replace(link[1], targets[0]);
      updatedLinks++;
      continue;
    }

    const id = symbolId(heading);
    // A source link under a heading the model doesn't know: hand-authored.
    if (id && !present.has(id)) unmatched.add(id);
    else stale.push(`line ${i + 1}: ${heading}`);
  }

  return {
    content: lines.join('\n'),
    updatedLinks,
    additions: [...documented].filter((id) => !seen.has(id)).sort(),
    unmatched: [...unmatched].sort(),
    stale,
  };
}

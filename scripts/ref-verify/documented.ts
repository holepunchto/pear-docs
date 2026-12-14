// scripts/ref-verify/documented.ts
//
// What a reference page claims: members, events, option names and literal defaults.

import { pageSymbols } from '../refgen/identity';

export interface DefaultClaim {
  option: string;
  value: string;
  line: number;
}

export interface Documented {
  version: string | null;
  members: string[];
  events: string[];
  options: string[];
  defaults: DefaultClaim[];
  text: string;
}

export function frontmatter(mdx: string): Record<string, string> {
  const block = mdx.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/^(\w+):\s*"?(.*?)"?\s*$/gm)) out[m[1]] = m[2];
  return out;
}

/** The page with fenced code blanked out, so line numbers survive. */
export function prose(mdx: string): string {
  let fence: string | null = null;
  return mdx
    .split('\n')
    .map((line) => {
      const mark = line.match(/^\s*(```+|~~~+)/)?.[1];
      if (mark && !fence) {
        fence = mark;
        return '';
      }
      if (fence) {
        if (mark && mark.startsWith(fence)) fence = null;
        return '';
      }
      return line;
    })
    .join('\n');
}

const LITERAL = /^(-?\d[\d_]*(\.\d+)?|true|false|null|undefined|Infinity|'[^']*'|"[^"]*")$/;
const OPTION = /`(?:opts|options)\.([A-Za-z_$][\w$]*)/g;
const DEFAULT_BULLET = /^\s*[-*]\s+`(?:opts|options)\.([A-Za-z_$][\w$]*)[^`]*`.*?\b[Dd]efaults? (?:to|is) `([^`]+)`/;

const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());

/** Rows of every table that has a `Default` column and names one thing per row. */
function tableRows(body: string): { header: string; name: string; value: string; line: number }[] {
  const lines = body.split('\n');
  const rows: { header: string; name: string; value: string; line: number }[] = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!lines[i].trim().startsWith('|') || !/^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) continue;
    const head = cells(lines[i]);
    const column = head.findIndex((h) => /^default$/i.test(h));
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const row = cells(lines[j]);
      const name = row[0]?.match(/^`(?:(?:opts|options)\.)?([A-Za-z_$][\w$]*)\??`$/)?.[1];
      if (column > 0 && name) rows.push({ header: head[0], name, value: row[column]?.match(/^`([^`]+)`$/)?.[1] ?? '', line: j + 1 });
    }
    i = j - 1;
  }
  return rows;
}

export function documented(mdx: string): Documented {
  const body = prose(mdx);
  const symbols = [...pageSymbols(body)].filter((s) => s !== 'constructor');
  const defaults: DefaultClaim[] = [];
  body.split('\n').forEach((line, i) => {
    const m = line.match(DEFAULT_BULLET);
    if (m && LITERAL.test(m[2])) defaults.push({ option: m[1], value: m[2], line: i + 1 });
  });
  const rows = tableRows(body);
  for (const r of rows) if (LITERAL.test(r.value)) defaults.push({ option: r.name, value: r.value, line: r.line });
  const options = [...body.matchAll(OPTION)].map((m) => m[1]);
  for (const r of rows) if (/^option$/i.test(r.header)) options.push(r.name);
  return {
    version: frontmatter(mdx).upstreamVersion || null,
    members: symbols.filter((s) => !s.startsWith('on:')).sort(),
    events: symbols.filter((s) => s.startsWith('on:')).map((s) => s.slice(3)).sort(),
    options: [...new Set(options)].sort(),
    defaults,
    text: mdx,
  };
}

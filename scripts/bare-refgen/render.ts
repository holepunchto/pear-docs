// scripts/bare-refgen/render.ts
//
// Turn a BareModel (+ optional layout) into an MDX page shaped like the
// existing content/reference/bare/modules/*.mdx pages: frontmatter, a <mark>
// stability badge, a facts-only intro (with a Node.js parity link), verbatim
// README usage, an ## API section grouped by the layout manifest (or by kind),
// documented subpath entry points, and a ## See also block.
//
// Every string comes from the .d.ts, package.json, the README, the layout
// manifest (author-written group titles + descriptions), or a deterministic
// map — nothing is synthesized here.

import type { BareModel, BareExport, BareParam, BareThrows } from './model';
import type { Layout } from './layout';
import {
  ORG,
  PREFIX,
  FAMILY,
  CATALOG_ROUTE,
  EXTRA_SEE_ALSO,
  STABILITY_COLORS,
  stabilityOf,
  nodeParityUrl,
} from './config';
import { extractAnchors } from '../helpers';

/** Signatures longer than this drop to a code block below the heading. */
const HEADING_MAX = 96;

interface Ctx {
  model: BareModel;
  layout: Layout | null;
  /** Documented type name → on-page anchor slug (for cross-links). */
  typeAnchors: Map<string, string>;
  /** 'mdx' for the docs page; 'readme' for a plain-markdown upstream README. */
  target: 'mdx' | 'readme';
  /** Anchors of the page's extra sections, which API prose may link to. */
  sectionAnchors?: Set<string>;
  /** Class name → its description, shown under the class's group heading when the class is listed member by member. */
  classIntros: Map<string, string>;
}

interface Entry {
  key: string;
  name: string;
  group: string;
  /** Qualifier for anchor de-duplication (class name or subpath segment; '' = canonical). */
  scope: string;
  /** The `####` heading text (signature or name), for collision detection. */
  heading: string;
  /** Kept so a colliding heading can be re-rendered with a qualifier. */
  ex: BareExport;
  sync: BareExport | null;
  mdx: string;
}

// ---- small helpers -------------------------------------------------------

/** An inline code span. Content with backticks of its own (a template literal type) needs a longer fence, or what follows spills out of the span. */
const code = (s: string) => {
  const runs = s.match(/`+/g);
  if (!runs) return `\`${s}\``;
  const fence = '`'.repeat(Math.max(...runs.map((r) => r.length)) + 1);
  return `${fence} ${s} ${fence}`;
};

/**
 * House-style fixes for prose that flows through verbatim from upstream
 * .d.ts TSDoc, READMEs, or manifest text — none of which are written against
 * this site's Vale rules (Google.Latin bans "e.g."/"i.e."; Google.OptionalPlurals
 * bans "word(s)"). Applied wherever such prose renders, since fresh upstream
 * content keeps reintroducing both — a one-off content edit doesn't stick.
 */
function houseStyle(text: string): string {
  return text
    .replace(/\be\.g\.\s*/gi, 'for example ')
    .replace(/\bi\.e\.\s*/gi, 'that is ')
    .replace(/\b(\w+)\(s\)/g, '$1s');
}

/**
 * `<https://…>` is a link in CommonMark but starts a JSX element in MDX, so it
 * becomes a Markdown link. A repository of the org reads as its name rather
 * than as its address.
 */
function autolinks(text: string): string {
  return text.replace(/<(https?:\/\/[^\s>]+)>/g, (_m, url: string) => {
    const repo = url.match(/^https:\/\/github\.com\/holepunchto\/([\w.-]+)\/?$/)?.[1];
    return repo ? `[${code(repo)}](${url})` : `[${url}](${url})`;
  });
}

/** A line that starts a block of its own, so the line before it ends a paragraph. */
const BLOCK_START = /^\s*(?:[-*+]\s|\d+[.)]\s|>|\||#{1,6}\s|```|<)/;

/**
 * Join the soft-wrapped lines of each paragraph. Upstream TSDoc is wrapped at a
 * fixed width for source readability, and that width moves from release to
 * release; it says nothing about the paragraphs. Blank lines, list items, table
 * rows, fences, hard breaks and everything inside a fence stay as written.
 */
function reflow(text: string): string {
  const out: string[] = [];
  let fenced = false;
  for (const line of text.split('\n')) {
    const prev = out.length - 1;
    const isFence = /^\s*```/.test(line);
    const joins =
      !fenced &&
      !isFence &&
      prev >= 0 &&
      out[prev].trim() !== '' &&
      !out[prev].endsWith('  ') &&
      !out[prev].endsWith('\\') &&
      !/^\s*```/.test(out[prev]) &&
      line.trim() !== '' &&
      !BLOCK_START.test(line);
    if (joins) out[prev] = `${out[prev].trimEnd()} ${line.trim()}`;
    else out.push(line);
    if (isFence) fenced = !fenced;
  }
  return out.join('\n');
}

/**
 * Join soft-wrapped lines, one line per paragraph or list item, so a page
 * doesn't change when upstream rewraps its TSDoc. Fences, lists, tables,
 * headings and blank lines are kept.
 */
export function reflow(text: string): string {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of text.split('\n')) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) {
      out.push(line);
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      continue;
    }
    if (marker) {
      fence = marker;
      out.push(line);
      continue;
    }
    const prev = out.at(-1);
    const startsBlock = /^\s*([-*+] |\d+[.)] |#|>|\||$)/.test(line);
    if (prev !== undefined && prev.trim() !== '' && !startsBlock && !/^\s*(`{3,}|~{3,}|#|\|)/.test(prev)) {
      out[out.length - 1] = `${prev.trimEnd()} ${line.trim()}`;
    } else {
      out.push(line);
    }
  }
  return out.join('\n');
}

/**
 * Make author prose safe to drop into MDX: escape `{`, `}`, `<` outside inline
 * code (they'd otherwise start a JS expression or JSX element). Code spans are
 * left untouched. No-op for the README (plain Markdown) target.
 */
function mdxProse(text: string, ctx: Ctx): string {
  if (ctx.target === 'readme') return text;
  return fixAnchorLinks(reflow(text), ctx)
    .split(/(`[^`]*`)/)
    .map((seg, i) => (i % 2 === 1 ? seg : houseStyle(autolinks(seg)).replace(/[{}<]/g, (c) => `\\${c}`)))
    .join('');
}

/**
 * Repair a same-page anchor link whose label names a documented type but
 * whose target doesn't resolve — upstream TSDoc prose is sometimes reused
 * verbatim from a README section heading that doesn't exist as a heading on
 * this generated page (e.g. bare-pipe's TSDoc still links `IPCAcceptable` to
 * `#ipc-handle-passing`, the README's own section anchor, when it's
 * documented here under `#ipcacceptable`). Retargets to the real anchor when
 * the label names a documented type. Any other link is left to `renderPage`,
 * which keeps it when a heading on the page has that anchor and strips it
 * (keeps the label) otherwise — a dangling same-page anchor is never an
 * improvement over plain text.
 */
function fixAnchorLinks(text: string, ctx: Ctx): string {
  const knownAnchors = new Set(ctx.typeAnchors.values());
  return text.replace(/\[(`[^`]+`|[^\]]+)\]\(#([^)]+)\)/g, (match, label: string, anchor: string) => {
    if (knownAnchors.has(anchor) || ctx.sectionAnchors?.has(anchor)) return match;
    const bare = label.replace(/^`|`$/g, '');
    const known = ctx.typeAnchors.get(bare);
    // anything else stays for renderPage, which drops it only if no heading on the page has that anchor
    return known ? `[${label}](#${known})` : match;
  });
}

/**
 * A verbatim README block (Usage, or an extra top-level section) may contain
 * GitHub-flavoured Markdown that isn't valid MDX. The one confirmed offender
 * so far: a bare autolink like `<https://example.com>` — CommonMark treats it
 * as a link, but MDX always tries to parse `<…>` as JSX and chokes on the
 * `//`. Rewritten to a normal Markdown link, which renders identically.
 * Fence-aware: never touches text inside a ``` code block, where this
 * pattern is inert either way (MDX doesn't try to parse JSX inside a fence).
 */
function mdxSafeReadmeBlock(text: string): string {
  return text
    .split(/(^```[\s\S]*?^```$)/m)
    .map((seg, i) => (i % 2 === 1 ? seg : houseStyle(autolinks(seg))))
    .join('');
}

/** github-slugger's result for a plain identifier heading. */
function slug(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/**
 * Safe lookup by key then name. MUST use Object.hasOwn — a member named
 * `toString`/`constructor`/`valueOf` would otherwise resolve the matching
 * Object.prototype member instead of returning undefined.
 */
function own<T>(map: Record<string, T> | undefined, ...keys: string[]): T | undefined {
  if (!map) return undefined;
  for (const k of keys) if (Object.hasOwn(map, k)) return map[k];
  return undefined;
}

function describe(ctx: Ctx, e: BareExport): string | null {
  return e.description ?? own(ctx.layout?.describe, e.key, e.name) ?? null;
}

function returnsFor(ctx: Ctx, e: BareExport): string | null {
  return e.returns?.description ?? own(ctx.layout?.returns, e.key, e.name) ?? null;
}

function throwsFor(ctx: Ctx, e: BareExport): BareThrows[] {
  if (e.throws.length > 0) return e.throws;
  const overrides = own(ctx.layout?.throws, e.key, e.name) ?? [];
  return overrides.map(parseThrows);
}

function parseThrows(s: string): BareThrows {
  const m = s.match(/^\s*`([^`]+)`\s*[—-]?\s*(.*)$/);
  return m ? { type: m[1].trim(), condition: m[2].trim() } : { type: null, condition: s.trim() };
}

/** One atom of a type (no unions), linked to its anchor when documented. */
function linkAtom(atom: string, ctx: Ctx): string {
  const trimmed = atom.trim();
  const bare = trimmed.replace(/\[\]$/, '');
  const anchor = ctx.typeAnchors.get(bare);
  return anchor ? `[${code(trimmed)}](#${anchor})` : code(trimmed);
}

/** Collapse a multi-line type to one line, keeping newline-separated members apart with `;`. */
export function collapseType(type: string): string {
  const lines = type.trim().split(/\n/).map((l) => l.trim()).filter(Boolean);
  let out = lines[0] ?? '';
  for (let i = 1; i < lines.length; i++) {
    const open = /(?:[{;,([|&<:]|=>)$/.test(out);
    const close = /^[})\]|&>]/.test(lines[i]);
    out += open || close ? ' ' + lines[i] : '; ' + lines[i];
  }
  return out.replace(/\s+/g, ' ');
}

/**
 * A type reference. Links documented types to their on-page anchors — including
 * each member of a simple union (`Flag | number` → the `Flag` links). Complex
 * types (objects, functions, generics) are left as a single code span. README
 * output is never cross-linked. Whitespace is collapsed so a multi-line type
 * doesn't break the inline code span it's wrapped in.
 */
function linkType(type: string, ctx: Ctx): string {
  const base = collapseType(type);
  if (ctx.target === 'readme') return code(base);
  // Only split simple unions of atoms; leave anything with structure intact. A
  // `[` that does not open `[]` starts a tuple, whose `|` must not split it.
  if (/[{}()<>]|\[(?!\])/.test(base) || !base.includes('|')) return linkAtom(base, ctx);
  return base
    .split('|')
    .map((part) => linkAtom(part, ctx))
    .join(' | ');
}

/**
 * Prepare text for a GFM table cell: escape `|` (splits cells even in code
 * spans) and collapse embedded newlines (a literal one breaks out of the row
 * entirely — some upstream JSDoc wraps a `@param` description across lines).
 */
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');

/**
 * Parameters as a GFM table — one row per parameter, `?` marking optional
 * (TS-native, machine-parseable), Default `—` when none. Reads better than
 * bullets for both humans and machines at any parameter count.
 */
function paramTable(
  params: BareParam[],
  ctx: Ctx,
  pd: Record<string, string>,
  pdOverride: Record<string, string>,
): string[] {
  const rows = params.map((p) => {
    const name = code(p.name + (p.optional && !p.default ? '?' : ''));
    const type = cell(linkType(p.type, ctx));
    const def = p.default ? cell(code(p.default)) : '—';
    // `.d.ts` @param prose wins by default, same as describe/returns/throws —
    // a manifest `params` entry only fills a gap the .d.ts left silent. An
    // explicit `paramsOverride` entry still wins unconditionally: the escape
    // hatch for upstream JSDoc prose that reads badly rendered raw, such as
    // an unescaped object-literal example breaking a table row or a lint rule.
    const text = own(pdOverride, p.name) ?? p.description ?? own(pd, p.name) ?? '';
    const desc = text ? cell(mdxProse(text, ctx)) : '—';
    return `| ${name} | ${type} | ${def} | ${desc} |`;
  });
  return ['| Parameter | Type | Default | Description |', '| --- | --- | --- | --- |', ...rows];
}

function paramDescs(ctx: Ctx, e: BareExport): Record<string, string> {
  return own(ctx.layout?.params, e.key, e.name) ?? {};
}

function paramDescOverrides(ctx: Ctx, e: BareExport): Record<string, string> {
  return own(ctx.layout?.paramsOverride, e.key, e.name) ?? {};
}

/** The text shown inside the `####` heading (a signature, or a bare name). */
function headingText(e: BareExport, prefix: string): string {
  const sig = e.signatures[0] ?? e.name;
  const isType = e.kind === 'interface' || e.kind === 'typeAlias';
  const longOrMultiline = sig.length > HEADING_MAX || sig.includes('\n');
  const text = isType || longOrMultiline ? e.name : sig;
  // A static/namespace-merged member's name/signature is already qualified
  // with its container (extract.ts's `displayName`), so a collision-scope
  // component that's just that same container (e.g. re-disambiguating a
  // subpath re-export of the same class) would double it. Drop only the
  // redundant component, keeping any outer scope — a subpath name — that
  // isn't already baked into the qualified text.
  const keep = prefix.split('.').filter(Boolean);
  if (keep.length && text.startsWith(`${keep.at(-1)}.`)) keep.pop();
  return keep.length ? `${keep.join('.')}.${text}` : text;
}

/**
 * The documented members of an interface or class-shaped type as a table.
 *
 * The shape block above lists names and types only: TSDoc on a property (an
 * option's default, what an event carries) is not part of a declaration's text,
 * so without this it never reaches the page. A row for each member that has a
 * description, from the model or from the layout, and no table when none does.
 */
function propertyTable(e: BareExport, ctx: Ctx): string[] {
  if (ctx.target !== 'mdx') return [];
  const members = e.members.filter((m) => m.kind === 'property' || m.kind === 'method');
  // By full key only: a bare name such as `open` would also pick up the text written for a method of that name.
  const textOf = (m: BareExport) => m.description ?? own(ctx.layout?.describe, m.key) ?? null;
  // The shape block above lists every member; a row here is for one that has something to say.
  const documented = members.filter((m) => textOf(m));
  if (documented.length === 0) return [];
  const shape = e.signatures[0] ?? '';
  // Declaration order, as in the shape block above; the model lists members alphabetically.
  const at = (name: string) => {
    const i = shape.search(new RegExp(`(^|\\n)\\s*(readonly\\s+)?${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\??\\s*[:(]`));
    return i === -1 ? Infinity : i;
  };
  const rows = documented.sort((a, b) => at(a.name) - at(b.name)).map((m) => {
    const optional = new RegExp(`(^|\\n)\\s*(readonly\\s+)?${m.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\?\\s*:`).test(shape);
    const sig = m.signatures[0] ?? m.name;
    const type =
      m.kind === 'property' ? linkType(sig.replace(/^[^:]*:\s*/, ''), ctx) : code(collapseType(sig));
    const text = textOf(m);
    return `| ${code(m.name + (optional ? '?' : ''))} | ${cell(type)} | ${cell(mdxProse(text!, ctx))} |`;
  });
  return ['**Properties**', '', '| Property | Type | Description |', '| --- | --- | --- |', ...rows, ''];
}

// ---- rendering one exported symbol --------------------------------------

function renderSymbol(e: BareExport, ctx: Ctx, syncSibling: BareExport | null, prefix = ''): string {
  const lines: string[] = [];
  const sig = e.signatures[0] ?? e.name;
  const callable = e.kind === 'function' || e.kind === 'method' || e.kind === 'constructor';
  const isType = e.kind === 'interface' || e.kind === 'typeAlias';

  const longOrMultiline = sig.length > HEADING_MAX || sig.includes('\n');
  const heading = headingText(e, prefix);
  if (isType || longOrMultiline) {
    lines.push(`#### ${code(heading)}`, '');
    // A long signature is shown in a fence instead of the heading; every
    // overload goes in it, or all but the first would silently vanish.
    const shown = callable && e.signatures.length > 1 ? e.signatures : [sig];
    lines.push('```ts', ...shown, '```', '');
  } else {
    lines.push(`#### ${code(heading)}`, '');
  }

  if (e.deprecated !== null) lines.push(`**Deprecated.** ${e.deprecated}`.trim(), '');

  const desc = describe(ctx, e);
  if (desc) lines.push(mdxProse(desc, ctx), '');

  if (e.kind === 'interface') lines.push(...propertyTable(e, ctx));

  if (callable && e.signatures.length > 1 && !longOrMultiline) {
    lines.push('Overloads:', '', '```ts', ...e.signatures, '```', '');
  }

  if (syncSibling) {
    lines.push(`Synchronous form: ${code(syncSibling.signatures[0] ?? syncSibling.name)}`, '');
  }

  if (callable && e.params.length > 0) {
    const pd = paramDescs(ctx, e);
    const pdOverride = paramDescOverrides(ctx, e);
    lines.push('**Parameters**', '', ...paramTable(e.params, ctx, pd, pdOverride), '');
  }
  const returnsDesc = callable ? returnsFor(ctx, e) : null;
  if (returnsDesc && e.returns) {
    lines.push(`**Returns** ${linkType(e.returns.type, ctx)} — ${mdxProse(returnsDesc, ctx)}`, '');
  }

  const throws = throwsFor(ctx, e);
  if (throws.length > 0) {
    lines.push('**Throws**', '');
    for (const t of throws) lines.push(`- ${t.type ? `${code(t.type)} — ` : ''}${mdxProse(t.condition, ctx)}`.trimEnd());
    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

/** A class worth expanding into per-member `####` entries (vs. a data shape). */
function shouldExpandClass(e: BareExport): boolean {
  // A stream or emitter class stays expanded when only its own properties remain.
  return (
    !!e.inheritsBase ||
    e.members.some((m) => m.kind === 'method' || m.kind === 'constructor' || (m.static && m.kind === 'function'))
  );
}

function renderClassShape(e: BareExport, ctx: Ctx): string {
  const body = e.members.map((m) => `  ${m.signatures[0] ?? m.name}`);
  const lines = [
    `#### ${code(e.name)}`,
    '',
    '```ts',
    `class ${e.name} {`,
    ...body,
    '}',
    '```',
  ];
  const desc = describe(ctx, e);
  if (desc) lines.push('', mdxProse(desc, ctx));
  const table = propertyTable(e, ctx);
  if (table.length > 0) lines.push('', ...table);
  return lines.join('\n');
}

// ---- flattening the model into renderable entries -----------------------

/** Same grouping a top-level export of this kind would get. */
function groupForKind(kind: BareExport['kind']): string {
  if (kind === 'function') return 'Functions';
  if (kind === 'interface' || kind === 'typeAlias') return 'Types';
  return 'Constants and variables';
}

function buildEntries(exportsList: BareExport[], ctx: Ctx, defaultScope = ''): Entry[] {
  const entries: Entry[] = [];
  const fnNames = new Set(exportsList.filter((e) => e.kind === 'function').map((e) => e.name));
  const fnByName = new Map(exportsList.filter((e) => e.kind === 'function').map((e) => [e.name, e]));

  const add = (e: BareExport, group: string, sync: BareExport | null = null, scope = defaultScope) =>
    entries.push({ key: e.key, name: e.name, group, scope, sync, ex: e, heading: headingText(e, ''), mdx: renderSymbol(e, ctx, sync) });

  // Members scope to their container so `Stats.isFile` ≠ `Dirent.isFile`;
  // folded into `defaultScope` too, so a class re-exported under a subpath
  // (e.g. bare-timers' `TimerError` also from `bare-timers/errors`) gets a
  // scope distinct from its main-module copy instead of an identical one
  // that can't actually disambiguate the two on a collision.
  const scopeIn = (containerName: string) => (defaultScope ? `${defaultScope}.${containerName}` : containerName);

  for (const e of exportsList) {
    switch (e.kind) {
      case 'class':
        if (shouldExpandClass(e)) {
          // Skipped when the constructor entry below already says the same thing.
          const intro = describe(ctx, e);
          const ctor = e.members.find((m) => m.kind === 'constructor');
          if (intro && !(ctor && describe(ctx, ctor)?.trim() === intro.trim())) ctx.classIntros.set(e.name, intro);
          for (const m of e.members) add(m, e.name, null, scopeIn(e.name));
        } else {
          entries.push({ key: e.key, name: e.name, group: 'Classes', scope: defaultScope, sync: null, ex: e, heading: e.name, mdx: renderClassShape(e, ctx) });
        }
        break;
      case 'namespace':
        for (const m of e.members) add(m, e.name);
        break;
      case 'function': {
        // Fold the `*Sync` sibling into the async primary rather than repeating.
        if (e.name.endsWith('Sync') && fnNames.has(e.name.slice(0, -4))) break;
        add(e, 'Functions', fnByName.get(`${e.name}Sync`) ?? null);
        // A function merged with a namespace (`declare namespace X { export
        // ... }`, e.g. bare-structured-clone's `structuredClone.serialize`)
        // carries its statics in `.members` — route each into the group its
        // own kind would pick at the top level, scoped to the parent name so
        // `structuredClone.serialize` reads distinctly from a same-named
        // top-level export.
        for (const m of e.members) add(m, groupForKind(m.kind), null, scopeIn(e.name));
        break;
      }
      case 'interface':
      case 'typeAlias':
        add(e, 'Types');
        break;
      default:
        add(e, 'Constants and variables');
    }
  }
  return entries;
}

/**
 * Anchors are page-global, so identical `####` headings across sections collide
 * (e.g. `Stats.isFile`/`Dirent.isFile`, or a main function and its
 * `bare-fs/promises` twin). For each colliding heading, qualify the entries that
 * carry a scope (class name or subpath segment) with as little of `scope.` as
 * makes them unique, innermost component first (`Body.json`, not
 * `body.Body.json`; `errors.TimerError.code` only beside a main-entry
 * `TimerError.code`), leaving the canonical top-level one (empty scope) bare.
 */
function dedupeHeadings(entries: Entry[], ctx: Ctx): void {
  const level = new Map<Entry, number>();
  const parts = (e: Entry) => e.scope.split('.').filter(Boolean);
  const prefixOf = (e: Entry) => {
    const k = level.get(e) ?? 0;
    return k ? `${parts(e).slice(-k).join('.')}.` : '';
  };
  for (let changed = true; changed; ) {
    changed = false;
    const counts = new Map<string, number>();
    for (const e of entries) counts.set(e.heading, (counts.get(e.heading) ?? 0) + 1);
    for (const e of entries) {
      const k = level.get(e) ?? 0;
      if ((counts.get(e.heading) ?? 0) > 1 && k < parts(e).length) {
        level.set(e, k + 1);
        e.heading = headingText(e.ex, prefixOf(e));
        changed = true;
      }
    }
  }
  for (const e of entries) if (level.get(e)) e.mdx = renderSymbol(e.ex, ctx, e.sync, prefixOf(e));
}

/**
 * Apply the layout's `memberPatch` and `extraMembers` to the rendered entries
 * (docs page only). Each names a member by its `####` heading text, which
 * wins when exactly one entry has it (a subpath repeats keys), or else by key
 * or name, as `groups` does, and must resolve to exactly one entry; a patch's `from` must occur in that
 * entry's block exactly once. A renamed member, or an edit that upstream TSDoc
 * has overtaken, fails the render instead of silently doing nothing.
 */
function amendEntries(entries: Entry[], ctx: Ctx): void {
  const { model, layout } = ctx;
  const find = (ref: string, what: string): Entry => {
    const byHeading = entries.filter((e) => e.heading === ref);
    const hits = byHeading.length === 1 ? byHeading : entries.filter((e) => e.key === ref || e.name === ref);
    if (hits.length !== 1) {
      throw new Error(`${model.name}: layout ${what} "${ref}" matches ${hits.length} members, needs exactly 1 (use the model key)`);
    }
    return hits[0];
  };
  for (const p of layout?.memberPatch ?? []) {
    const e = find(p.member, 'memberPatch for');
    const hits = e.mdx.split(p.from).length - 1;
    if (hits !== 1) {
      throw new Error(`${model.name}: layout memberPatch for "${p.member}" matches ${hits} times, needs exactly 1: ${JSON.stringify(p.from.slice(0, 80))}`);
    }
    e.mdx = e.mdx.replace(p.from, () => p.to);
  }
  for (const x of layout?.extraMembers ?? []) {
    const e = find(x.after, 'extraMembers entry after');
    e.mdx = `${e.mdx}\n\n${x.body.trim()}`;
  }
}

/** Last path segment of a subpath specifier, e.g. `bare-fs/promises` → `promises`. */
function subpathScope(name: string): string {
  return name.split('/').pop() ?? name;
}

/** Documented type names (interfaces, type aliases, thin classes) → anchors. */
function buildTypeAnchors(exportsList: BareExport[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const e of exportsList) {
    if (e.kind === 'interface' || e.kind === 'typeAlias') map.set(e.name, slug(e.name));
    else if (e.kind === 'class' && !shouldExpandClass(e)) map.set(e.name, slug(e.name));
  }
  return map;
}

// ---- grouping ------------------------------------------------------------

interface RenderedGroup {
  title: string;
  entries: Entry[];
}

function groupByLayout(entries: Entry[], layout: Layout): { groups: RenderedGroup[]; orphans: string[] } {
  const used = new Set<Entry>();
  const groups: RenderedGroup[] = [];
  for (const g of layout.groups ?? []) {
    const picked: Entry[] = [];
    for (const ref of g.members) {
      const match = entries.find((e) => !used.has(e) && (e.key === ref || e.name === ref));
      if (match) {
        used.add(match);
        picked.push(match);
      }
    }
    if (picked.length) groups.push({ title: g.title, entries: picked });
  }
  const leftover = entries.filter((e) => !used.has(e));
  groups.push(...groupByKind(leftover));
  return { groups, orphans: leftover.map((e) => e.key) };
}

function groupByKind(entries: Entry[]): RenderedGroup[] {
  const order: string[] = [];
  const byGroup = new Map<string, Entry[]>();
  for (const e of entries) {
    if (!byGroup.has(e.group)) {
      byGroup.set(e.group, []);
      order.push(e.group);
    }
    byGroup.get(e.group)!.push(e);
  }
  const tail = ['Functions', 'Constants and variables', 'Types', 'Classes'];
  const rank = (g: string) => (tail.indexOf(g) === -1 ? -1 : tail.indexOf(g));
  const ordered = [...order].sort((a, b) => rank(a) - rank(b));
  return ordered.map((title) => ({ title, entries: byGroup.get(title)! }));
}

function renderGroups(groups: RenderedGroup[], ctx: Ctx): string[] {
  const out: string[] = [];
  for (const g of groups) {
    out.push(`### ${g.title}`, '');
    const intro = ctx.target === 'mdx' ? ctx.classIntros.get(g.title) : undefined;
    if (intro) out.push(mdxProse(intro, ctx), '');
    for (const e of g.entries) out.push(e.mdx, '');
  }
  return out;
}

// ---- page assembly -------------------------------------------------------

function frontmatter(model: BareModel, layout: Layout | null): string {
  const desc = (layout?.description ?? model.description ?? `Reference for ${model.name}, generated from its TypeScript declarations.`)
    .replace(/"/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return [
    '---',
    `title: "${model.name}"`,
    `description: "${desc}"`,
    'docType: reference',
    `product: ${FAMILY}`,
    'schemaType: APIReference',
    // `model.version` is already `pkg.version` resolved by fetchPackage() during
    // this run (see scripts/bare-refgen/index.ts) — bare SemVer, no leading
    // "v", matching source.config.ts's `upstreamVersion` zod pattern exactly.
    // Unblocks scripts/check-upstream-pins.ts, which already scans this
    // directory but has had nothing to grade on these pages until now.
    `upstreamVersion: "${model.version}"`,
    '---',
  ].join('\n');
}

function stabilityBadge(name: string): string {
  const stability = stabilityOf(name);
  return `<mark style={{ backgroundColor: '${STABILITY_COLORS[stability]}', padding: '2px 8px', borderRadius: '4px', fontSize: '0.85em', fontWeight: 500 }}>${stability}</mark>`;
}

function intro(model: BareModel, layout: Layout | null): string {
  const repo = model.repoUrl ?? `https://github.com/${ORG}/${model.name}`;
  const facts: string[] = [];
  if (model.native) facts.push('It is a native addon');
  if (model.minBare) facts.push(`requires Bare ${code(model.minBare)}`);
  const factLine = facts.length ? `${facts.join(' and ')}.` : '';
  const description = layout?.description ?? model.description;
  const desc = description ? `${description}.`.replace(/\.\.$/, '.') : '';
  // An author-written manifest intro replaces the auto description sentence.
  const line = layout?.intro
    ? layout.intro.trim()
    : `[${code(model.name)}](${repo}) — ${desc} ${factLine}`.replace(/\s+/g, ' ').trim();

  const out = [line];
  const node = nodeParityUrl(model.name);
  if (node) {
    const note = layout?.parityNote?.trim();
    out.push('', `Mirrors the Node.js [${code(nodeModuleName(model.name, node))}](${node}) module${note ? `: ${note}` : '.'}`);
  }
  for (const note of layout?.introNotes ?? []) out.push('', note.trim());
  out.push('', '```sh', `npm i ${model.name}`, '```');
  return out.join('\n');
}

function nodeModuleName(name: string, url: string): string {
  return url.replace('https://nodejs.org/api/', '').replace('.html', '');
}

/** The `## API` heading, grouped body, and subpath sections — shared by both targets. */
function collectEntries(ctx: Ctx) {
  const { model } = ctx;
  const mainEntries = buildEntries(model.exports, ctx);
  const subSections = model.subpaths
    .map((sub) => ({ sub, entries: buildEntries(sub.exports, ctx, subpathScope(sub.name)) }))
    .filter((s) => s.entries.length > 0);

  // De-duplicate anchors across the whole page (main + every subpath section).
  const allEntries = [...mainEntries, ...subSections.flatMap((s) => s.entries)];
  dedupeHeadings(allEntries, ctx);
  // After the de-duplication, which re-renders colliding entries from scratch.
  if (ctx.target === 'mdx') amendEntries(allEntries, ctx);

  const { groups, orphans } = layout
    ? groupByLayout(mainEntries, layout)
    : { groups: groupByKind(mainEntries), orphans: [] as string[] };

  const lines: string[] = ['## API', ''];
  if (mainEntries.length === 0) {
    lines.push('_This module ships no documented public exports in its type declarations._', '');
  }
  lines.push(...renderGroups(groups, ctx));

  // Additional published entry points (bare-fs/promises, bare-stream/web, …).
  for (const { sub, entries } of subSections) {
    lines.push(`## \`${sub.name}\``, '');
    lines.push(...renderGroups(groupByKind(entries), ctx));
  }
  return { lines, orphans };
}

const tidy = (s: string) => s.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';

/** "Builds on `a`, `b`, and `c`." from this module's own `bare-*` dependencies. */
function buildsOnLine(model: BareModel): string | null {
  if (model.dependencies.length === 0) return null;
  const items = model.dependencies.map(code);
  const last = items[items.length - 1];
  const joined = items.length === 1 ? last : `${items.slice(0, -1).join(', ')}${items.length > 2 ? ',' : ''} and ${last}`;
  return `- Builds on ${joined}.`;
}

export function renderPage(model: BareModel, layout: Layout | null): { mdx: string; orphans: string[] } {
  const ctx: Ctx = { model, layout, typeAnchors: buildTypeAnchors(model.exports), target: 'mdx' };
  // A layout patch edits a README-derived block as rendered, and must hit exactly once: one that
  // no longer does is stale (upstream fixed its README) and fails the render so it gets dropped.
  const applied = new Set<number>();
  const patched = (target: string, block: string): string =>
    (layout?.patch ?? []).reduce((text, p, i) => {
      if (p.in !== target) return text;
      const hits = text.split(p.from).length - 1;
      if (hits !== 1) {
        throw new Error(`${model.name}: layout patch in "${target}" matches ${hits} times, needs exactly 1: ${JSON.stringify(p.from.slice(0, 80))}`);
      }
      applied.add(i);
      return text.replace(p.from, () => p.to);
    }, block);

  const introBlock = patched('intro', intro(model, layout));
  const usageBlock = model.usage ? patched('usage', mdxSafeReadmeBlock(model.usage.trim())) : null;
  // Defensive: committed api-model.json files predating this field lack it.
  const extraBlocks = [...(layout?.extraSections ?? []), ...(model.extraSections ?? [])].map(({ heading, body }) => ({
    heading,
    body: patched(heading, mdxSafeReadmeBlock(body.trim())),
  }));
  const buildsOn = buildsOnLine(model);
  const seeAlsoBlock = patched(
    'seeAlso',
    [
      ...(buildsOn ? [buildsOn] : []),
      ...(layout?.seeAlso ?? []).map((s) => `- ${mdxProse(s, ctx)}`),
      `- [${FAMILY === 'bare' ? 'Bare' : 'Pear'} modules](${CATALOG_ROUTE}) — the full \`${PREFIX}*\` catalog.`,
      ...(EXTRA_SEE_ALSO ? [`- ${EXTRA_SEE_ALSO}`] : []),
    ].join('\n'),
  );
  (layout?.patch ?? []).forEach((p, i) => {
    if (!applied.has(i)) throw new Error(`${model.name}: layout patch targets "${p.in}", which this page has no block for`);
  });
  const { lines: apiLines, orphans } = apiSection(ctx);

  // Verbatim README prose sometimes links to a same-page section that this
  // pipeline never carries over — most commonly the README's own `## API`
  // prose, which the extracted, .d.ts-derived `## API` section replaces
  // rather than supplements (e.g. bare-module's "Packages" section links to
  // `#protocols`/`#commonjs-modules`, headings that only exist in the
  // README's API prose). Compute the real anchor set this page will expose
  // and strip (never leave dangling) any same-page link that misses it —
  // same contract as `fixAnchorLinks()`, generalized to this content.
  const draftForAnchors = [
    ...(usageBlock ? ['## Usage', '', usageBlock] : []),
    ...apiLines,
    ...extraBlocks.flatMap(({ heading, body }) => [`## ${heading}`, '', body]),
  ].join('\n');
  const realAnchors = extractAnchors(draftForAnchors);
  const stripDanglingAnchors = (text: string) =>
    text.replace(/\[([^\]]+)\]\(#([^)]+)\)/g, (m, label: string, anchor: string) => (realAnchors.has(anchor) ? m : label));

  const parts: string[] = [frontmatter(model, layout), '', stabilityBadge(model.name), '', introBlock, ''];
  if (usageBlock) parts.push('## Usage', '', stripDanglingAnchors(usageBlock), '');

  parts.push(...stripDanglingAnchors(apiLines.join('\n')).split('\n'));

  for (const { heading, body } of extraBlocks) parts.push(`## ${heading}`, '', stripDanglingAnchors(body), '');

  parts.push('## See also', '', seeAlsoBlock, '');

  return { mdx: tidy(parts.join('\n')), orphans };
}

/**
 * The `## API` section as plain GitHub-flavoured Markdown, for splicing into an
 * upstream README. No frontmatter, MDX components, or on-page cross-links.
 */
export function renderReadmeApi(model: BareModel, layout: Layout | null): string {
  const ctx: Ctx = { model, layout, typeAnchors: new Map(), target: 'readme', classIntros: new Map() };
  return tidy(apiSection(ctx).lines.join('\n'));
}

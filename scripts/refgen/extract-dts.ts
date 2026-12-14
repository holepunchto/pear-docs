// scripts/refgen/extract-dts.ts
//
// Optional declaration tier for the hyper-* pipeline. When a repo in
// scripts/refgen/repos.ts ships a real `.d.ts` — resolved the exact same
// way scripts/bare-refgen/fetch.ts resolves one for the bare-* family —
// its declarations become authoritative for symbol existence, signatures,
// and parameter/return TYPES: the acorn AST walk has no type information at
// all, and the README only carries types when a human transcribed them.
// This tier never supplies prose (description/returns text/examples) — that
// still comes from the README, with JSDoc from JS source filling gaps, same
// as before. See build.ts's `buildClassMethods` for where this overlays.
//
// Only holepunchto/compact-encoding ships a merged .d.ts today (its own
// PR #58, not one of ours). The other 11 modules' `chore/add-js-doc`
// declaration PRs (see scripts/refgen/JSDOC_HANDOFF.md) are still open, so
// `extractDtsModel` returns null for them and this tier is a no-op until
// each PR lands and the module is re-cloned.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveEntryDts, type Pkg } from '../bare-refgen/fetch';
import { extractModule } from '../bare-refgen/extract';
import type { BareExport } from '../bare-refgen/model';
import type { MethodKind, RefParam, RefTypedef } from './model';

/** What the .d.ts contributes for one method/property identity. Never prose. */
export interface DtsMember {
  name: string;
  static: boolean;
  kind: MethodKind;
  /** Full declaration text, e.g. `preencode(state: State, val: Input): void` — used only when a symbol has no AST/README counterpart (see build.ts step 3). */
  signature: string;
  params: RefParam[];
  returnType?: string;
}

export interface DtsResult {
  /** Keyed by `dtsMemberKey(name, static)` — build.ts's `mapKey(name, static)` produces the same string when there's no event axis, so lookups from either side line up without translation. */
  members: Map<string, DtsMember>;
  /** Interface/type-alias shapes (e.g. compact-encoding's `State`, `Encoder`), additive to any JSDoc `@typedef`s. */
  typedefs: RefTypedef[];
}

/** Build.ts's merge-key scheme for the non-event case, duplicated here rather than imported to keep this tier a leaf module `build.ts` depends on, not the reverse. */
export function dtsMemberKey(name: string, isStatic: boolean): string {
  return `${isStatic ? 'S' : 'I'}:${name}`;
}

function mapKind(kind: BareExport['kind']): MethodKind {
  switch (kind) {
    case 'constructor':
      return 'constructor';
    case 'method':
    case 'function':
      return 'method';
    case 'property':
    case 'accessor':
    case 'variable':
    default:
      return 'property';
  }
}

function toRefParams(params: BareExport['params']): RefParam[] {
  return params.map((p) => ({
    name: p.name,
    optional: p.optional,
    ...(p.default ? { default: p.default } : {}),
    type: p.type,
  }));
}

/**
 * An interface property's `.d.ts` declaration text is the full `name: Type`
 * (or `name?: Type`) line — strip the leading `name`/`name?` prefix to get
 * just the type, the shape RefParam.type expects. Falls back to the whole
 * signature when the prefix doesn't match (e.g. an index signature like
 * `[event: string]: unknown[]`, which has no simple name to strip).
 */
function propertyType(signature: string, name: string): string {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = signature.match(new RegExp(`^${esc}\\??\\s*:\\s*([\\s\\S]+)$`));
  return m ? m[1].trim() : signature.trim();
}

function toTypedef(e: BareExport): RefTypedef {
  return {
    name: e.name,
    ...(e.description ? { description: e.description } : {}),
    properties: e.members
      .filter((m) => m.kind === 'property' || m.kind === 'method' || m.kind === 'accessor')
      .map((m) => ({
        name: m.name,
        optional: false, // BareExport carries no per-property optionality at this level
        type:
          m.kind === 'property' || m.kind === 'accessor' ? propertyType(m.signatures[0] ?? '', m.name) : m.signatures[0],
        ...(m.description ? { description: m.description } : {}),
      })),
  };
}

function addMember(members: Map<string, DtsMember>, e: BareExport, isStatic: boolean): void {
  members.set(dtsMemberKey(e.name, isStatic), {
    name: e.name,
    static: isStatic,
    kind: mapKind(e.kind),
    signature: e.signatures[0] ?? e.name,
    params: toRefParams(e.params),
    ...(e.returns?.type ? { returnType: e.returns.type } : {}),
  });
}

/** Walk top-level exports, collecting method/property identities and interface/type-alias shapes. Namespaces flatten into the same maps; a class's members are keyed by their own name+static, independent of the module's other top-level symbols. */
function collectMembers(exports: BareExport[], members: Map<string, DtsMember>, typedefs: RefTypedef[]): void {
  for (const e of exports) {
    if (e.kind === 'interface' || e.kind === 'typeAlias') {
      typedefs.push(toTypedef(e));
      continue;
    }
    if (e.kind === 'class') {
      for (const m of e.members) {
        if (m.kind !== 'method' && m.kind !== 'constructor' && m.kind !== 'property' && m.kind !== 'accessor') continue;
        addMember(members, m, m.static);
      }
      continue;
    }
    if (e.kind === 'namespace') {
      collectMembers(e.members, members, typedefs); // flatten — README receivers address these by bare name
      continue;
    }
    // Module-top-level function/variable/property/accessor/constructor — the
    // "module of functions" shape (compact-encoding). `e.static` mirrors the
    // AST walk's `static: false` for these (see extract-ast.ts's
    // `moduleExports`), so identities line up without translation.
    addMember(members, e, e.static);
  }
}

/**
 * Resolve and extract a repo checkout's declaration entry, or null when it
 * ships none (the common case today — see the module header). `checkoutDir`
 * is the same directory `clone.ts`'s `ensureCheckout` returns.
 */
export function extractDtsModel(checkoutDir: string): DtsResult | null {
  const pkgPath = join(checkoutDir, 'package.json');
  if (!existsSync(pkgPath)) return null;
  let pkg: Pkg;
  try {
    pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as Pkg;
  } catch {
    return null;
  }
  const entryDts = resolveEntryDts(checkoutDir, pkg);
  if (!entryDts) return null;

  const exports = extractModule(entryDts, pkg.name);
  const members = new Map<string, DtsMember>();
  const typedefs: RefTypedef[] = [];
  collectMembers(exports, members, typedefs);
  if (members.size === 0 && typedefs.length === 0) return null;
  return { members, typedefs };
}

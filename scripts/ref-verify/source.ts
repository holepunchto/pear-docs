// scripts/ref-verify/source.ts
//
// What an upstream package's source declares, read statically (nothing is run).

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as acorn from 'acorn';

export interface Surface {
  /** Every name the source declares as a member, function or export. */
  declared: Set<string>;
  /** Event names passed literally to `.emit()`. */
  emits: Set<string>;
  /** Option name → literal defaults the source applies to it. */
  defaults: Map<string, Set<string>>;
  /** Option name → how many places read it, with or without a default. */
  reads: Map<string, number>;
  /** README text; only evidence that a name is meant to exist, never that it does. */
  readme: string;
  /** All source and declaration text, for last-resort word searches. */
  text: string;
  /** Files that did not parse; their names are missing from `declared`. */
  unparsed: string[];
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'test', 'tests', 'example', 'examples', 'bench', 'benchmark', 'prebuilds', 'vendor']);
const OPTION_OBJECTS = new Set(['opts', 'options']);

export function readSources(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) walk(p);
      } else if (/\.(c|m)?js$|\.d\.(c|m)?ts$/.test(e.name) && !/^(test|bench)[.-]/.test(e.name)) {
        files[relative(dir, p)] = readFileSync(p, 'utf8');
      }
    }
  };
  walk(dir);
  return files;
}

type Node = any;

function parse(code: string): Node | null {
  for (const sourceType of ['module', 'script'] as const) {
    try {
      return acorn.parse(code, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true });
    } catch {
      // try the other source type
    }
  }
  return null;
}

function visit(node: Node, fn: (n: Node) => void): void {
  if (!node || typeof node.type !== 'string') return;
  fn(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) for (const child of value) visit(child as Node, fn);
    else if (value && typeof value === 'object') visit(value as Node, fn);
  }
}

const keyName = (k: Node): string | null =>
  k?.type === 'Identifier' || k?.type === 'PrivateIdentifier' ? k.name : typeof k?.value === 'string' ? k.value : null;

/** Source text of a literal, resolving top-level constants and plain arithmetic. */
function literal(node: Node, consts: Map<string, Node>, depth = 0): string | null {
  if (!node || depth > 4) return null;
  if (node.type === 'Literal') return typeof node.value === 'string' ? `'${node.value}'` : String(node.value);
  if (node.type === 'Identifier') {
    if (node.name === 'Infinity' || node.name === 'undefined') return node.name;
    return literal(consts.get(node.name), consts, depth + 1);
  }
  if (node.type === 'UnaryExpression' && node.operator === '-') {
    const v = literal(node.argument, consts, depth + 1);
    return v === null ? null : `-${v}`;
  }
  if (node.type === 'BinaryExpression' && '*+-/'.includes(node.operator)) {
    const a = Number(literal(node.left, consts, depth + 1));
    const b = Number(literal(node.right, consts, depth + 1));
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    return String(node.operator === '*' ? a * b : node.operator === '+' ? a + b : node.operator === '-' ? a - b : a / b);
  }
  return null;
}

const optionRead = (n: Node): string | null =>
  n?.type === 'MemberExpression' && OPTION_OBJECTS.has(n.object?.name) && !n.computed ? keyName(n.property) : null;

export function readReadme(dir: string): string {
  const file = join(dir, 'README.md');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

export function analyze(files: Record<string, string>, readme = ''): Surface {
  const declared = new Set<string>();
  const emits = new Set<string>();
  const defaults = new Map<string, Set<string>>();
  const reads = new Map<string, number>();
  const read = (name: string | null) => name && reads.set(name, (reads.get(name) ?? 0) + 1);
  const unparsed: string[] = [];

  for (const [file, code] of Object.entries(files)) {
    if (/\.d\.(c|m)?ts$/.test(file)) continue;
    const ast = parse(code);
    if (!ast) {
      unparsed.push(file);
      continue;
    }
    const consts = new Map<string, Node>();
    for (const stmt of ast.body) {
      const decl = stmt.type === 'ExportNamedDeclaration' ? stmt.declaration : stmt;
      if (decl?.type === 'VariableDeclaration' && decl.kind === 'const') {
        for (const d of decl.declarations) if (d.id.type === 'Identifier' && d.init) consts.set(d.id.name, d.init);
      }
    }
    const addDefault = (name: string | null, value: Node) => {
      const text = literal(value, consts);
      if (!name || text === null) return;
      if (!defaults.has(name)) defaults.set(name, new Set());
      defaults.get(name)!.add(text);
    };
    const add = (name: string | null | undefined) => name && declared.add(name);

    visit(ast, (n) => {
      read(optionRead(n));
      if (/Function/.test(n.type)) {
        for (const p of n.params) {
          if (p.type === 'AssignmentPattern' && p.left.type === 'Identifier') {
            read(p.left.name);
            addDefault(p.left.name, p.right);
          }
        }
      }
      switch (n.type) {
        case 'MethodDefinition':
        case 'PropertyDefinition':
          add(keyName(n.key));
          break;
        case 'Property':
          add(keyName(n.key));
          break;
        case 'FunctionDeclaration':
        case 'ClassDeclaration':
          add(n.id?.name);
          break;
        case 'VariableDeclarator':
          if (/Function|Class/.test(n.init?.type ?? '')) add(n.id?.name);
          break;
        case 'ExportSpecifier':
          add(keyName(n.exported));
          break;
        case 'AssignmentExpression':
          if (n.left.type === 'MemberExpression') add(keyName(n.left.property));
          break;
        case 'CallExpression':
          if (n.callee.type === 'MemberExpression' && keyName(n.callee.property) === 'emit') {
            if (typeof n.arguments[0]?.value === 'string') emits.add(n.arguments[0].value);
          }
          break;
        case 'LogicalExpression':
          if (n.operator !== '&&') addDefault(optionRead(n.left), n.right);
          break;
        case 'BinaryExpression': {
          // `opts.x !== false` means x defaults to true; `opts.x === true`, to false.
          const name = optionRead(n.left);
          if (n.operator === '!==' && n.right.value === false) addDefault(name, { type: 'Literal', value: true });
          if (n.operator === '===' && n.right.value === true) addDefault(name, { type: 'Literal', value: false });
          break;
        }
        case 'UnaryExpression':
          // `!!opts.x` means x defaults to false.
          if (n.operator === '!' && n.argument.operator === '!') {
            const name = optionRead(n.argument.argument);
            if (name) addDefault(name, { type: 'Literal', value: false });
          }
          break;
        case 'ConditionalExpression':
          if (n.test.type === 'BinaryExpression') {
            const name = optionRead(n.test.left);
            if (name) addDefault(name, n.test.operator.startsWith('!') ? n.alternate : n.consequent);
          }
          break;
        case 'ObjectPattern':
          for (const p of n.properties) {
            if (p.type !== 'Property') continue;
            read(keyName(p.key));
            if (p.value.type === 'AssignmentPattern') addDefault(keyName(p.key), p.value.right);
          }
          break;
      }
    });
  }

  return { declared, emits, defaults, reads, readme, text: Object.values(files).join('\n'), unparsed };
}

export function mentions(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`).test(text);
}

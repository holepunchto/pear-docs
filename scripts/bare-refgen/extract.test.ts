// scripts/bare-refgen/extract.test.ts
//
// Locks the extractor + renderer behaviour on the tricky .d.ts archetypes the
// bare modules use, so the now-automated generation can't silently regress.
//
// Run: npm run test:bare-refs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extractModule } from './extract';
import { renderPage, renderReadmeApi, collapseType, reflow } from './render';
import type { BareExport, BareModel } from './model';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const extract = (file: string, moduleName?: string): BareExport[] =>
  extractModule(join(FIXTURES, file), moduleName);

const byName = (list: BareExport[], name: string) => list.find((e) => e.name === name);
const names = (list: BareExport[]) => list.map((e) => e.name);

function collectNames(exports: BareExport[]): Set<string> {
  const out = new Set<string>();
  const walk = (e: BareExport) => {
    out.add(e.name);
    e.members.forEach(walk);
  };
  exports.forEach(walk);
  return out;
}

test('named exports: kinds, params, optionality', () => {
  const ex = extract('named.d.ts');
  const foo = byName(ex, 'foo');
  assert.equal(foo?.kind, 'function');
  assert.deepEqual(foo?.params.map((p) => [p.name, p.optional]), [
    ['a', false],
    ['b', true],
  ]);
  assert.equal(byName(ex, 'K')?.kind, 'variable');
  assert.equal(byName(ex, 'Opts')?.kind, 'interface');
  assert.equal(byName(ex, 'Name')?.kind, 'typeAlias');
});

test('export = with declaration merging exposes constructor, instance, and static members', () => {
  const ex = extract('exporteq.d.ts');
  assert.equal(ex.length, 1, 'single top-level export');
  const thing = ex[0];
  assert.equal(thing.name, 'Thing');
  assert.equal(thing.kind, 'class');
  const members = collectNames([thing]);
  assert.ok(members.has('value'), 'instance property');
  assert.ok(members.has('toString'), 'instance method');
  assert.ok(members.has('Thing.parse'), 'static rendered qualified');
  // The `export { Thing }` self-reference must not duplicate the class.
  assert.equal(thing.members.filter((m) => m.kind === 'constructor').length, 1);
});

test('export = promotes distinct sibling classes and never leaks generic params', () => {
  const ex = extract('siblings.d.ts');
  assert.ok(names(ex).includes('Base'), 'base class');
  assert.ok(names(ex).includes('Sub'), 'sibling promoted to top level');
  const all = collectNames(ex);
  assert.ok(!all.has('M'), 'generic type parameter must not appear as a member');
  const base = byName(ex, 'Base')!;
  assert.ok(base.members.some((m) => m.name === 'Base.helper' && m.static), 'static helper kept on Base');
  // Sub is its own export, not folded into Base's members.
  assert.ok(!base.members.some((m) => m.name === 'Sub'));
});

test('ambient declare-module: exports read from the ambient module symbol', () => {
  const ex = extract('ambient.d.ts', 'ambient-fixture');
  assert.equal(ex.length, 3, 'all three ambient exports found');
  assert.equal(byName(ex, 'ping')?.kind, 'function');
  assert.equal(byName(ex, 'Info')?.kind, 'interface');
  assert.equal(byName(ex, 'N')?.kind, 'variable');
  // Without a matching name it still resolves the sole ambient module.
  assert.equal(extract('ambient.d.ts').length, 3);
});

test('export = promotes a locally-declared class reachable only via a return type', () => {
  const ex = extract('reachable.d.ts');
  assert.ok(names(ex).includes('Channel'), 'export = target');
  assert.ok(names(ex).includes('Port'), 'Port is never itself exported, only returned by connect()');
  const port = byName(ex, 'Port')!;
  assert.equal(port.kind, 'class');
  assert.ok(port.members.some((m) => m.kind === 'constructor'));
  assert.ok(port.members.some((m) => m.name === 'read'));
});

test('a function merged with a namespace exposes the namespace exports as members', () => {
  const ex = extract('funcns.d.ts');
  assert.equal(ex.length, 1, 'single top-level export');
  const clone = ex[0];
  assert.equal(clone.name, 'clone');
  assert.equal(clone.kind, 'function', "symbolKind still prefers 'function' over 'namespace'");
  const memberNames = clone.members.map((m) => m.name);
  assert.ok(memberNames.includes('clone.serialize'), 'namespace-exported function surfaces as a static member');
  assert.ok(memberNames.includes('clone.tag'), 'namespace-exported const surfaces as a static member');
});

test('interface signatures flatten members inherited via `extends`, including across files', () => {
  const ex = extract('events.d.ts');
  const events = byName(ex, 'ThingEvents')!;
  assert.equal(events.kind, 'interface');
  const sig = events.signatures[0];
  assert.match(sig, /exit: \[code: number\]/, 'own member');
  assert.match(sig, /close: \[\]/, 'inherited member from another file');
  assert.match(sig, /error: \[err: Error\]/, 'inherited member from another file');
  assert.doesNotMatch(sig, /import\(/, 'inherited members render by name, not a resolved import(...) path');
});

test('collectMembers flattens members inherited via `extends` from a non-exported base interface', () => {
  const ex = extract('interface-heritage.d.ts');

  const timeout = byName(ex, 'Timeout')!;
  const timeoutMembers = timeout.members.map((m) => m.name);
  assert.equal(timeoutMembers.length, new Set(timeoutMembers).size, 'no member listed twice');
  assert.ok(timeoutMembers.includes('refresh'), 'own member');
  assert.ok(timeoutMembers.includes('ref'), 'inherited from non-exported base Task');
  assert.ok(timeoutMembers.includes('unref'), 'inherited from non-exported base Task');
  assert.ok(timeoutMembers.includes('hasRef'), 'inherited from non-exported base Task');

  const immediate = byName(ex, 'Immediate')!;
  assert.deepEqual(
    immediate.members.map((m) => m.name).sort(),
    ['hasRef', 'ref', 'unref'],
    'Immediate declares no members of its own, only inherited ones',
  );
});

test('@throws {TYPE} condition splits the type from the typeExpression, not the comment', () => {
  const ex = extract('throws.d.ts');
  const risky = byName(ex, 'risky')!;
  assert.deepEqual(risky.throws, [{ type: 'ALREADY_SENT', condition: 'the request has already been sent.' }]);
});

test('@param name - description strips the leading dash separator, not just the type', () => {
  const ex = extract('throws.d.ts');
  const fill = byName(ex, 'fill')!;
  assert.equal(fill.params[0].description, 'The buffer to fill.');
});

test('a description\'s dangling same-page anchor is repaired to the real one, or stripped', () => {
  const iface: BareExport = {
    key: 'IPCAcceptable', name: 'IPCAcceptable', kind: 'interface', static: false,
    signatures: ['interface IPCAcceptable {}'], description: null, deprecated: null,
    params: [], returns: null, throws: [], members: [],
  };
  const fn: BareExport = {
    key: 'write', name: 'write', kind: 'function', static: false,
    signatures: ['write(handle: IPCAcceptable): void'],
    description: 'Must implement the [`IPCAcceptable`](#ipc-handle-passing) protocol.',
    deprecated: null, params: [], returns: null, throws: [], members: [],
  };
  const noSuchType: BareExport = {
    key: 'read', name: 'read', kind: 'function', static: false,
    signatures: ['read(): void'],
    description: 'See [`NotDocumented`](#not-documented) for details.',
    deprecated: null, params: [], returns: null, throws: [], members: [],
  };
  const model: BareModel = {
    name: 'thing', version: '1.0.0', description: null, repoUrl: null, proseSource: 'npm',
    npmUrl: '', minBare: null, native: false, dependencies: [], usage: null, extraSections: [],
    exports: [iface, fn, noSuchType], subpaths: [], generatedAt: null,
  };
  const { mdx } = renderPage(model, null);
  assert.match(mdx, /Must implement the \[`IPCAcceptable`\]\(#ipcacceptable\) protocol\./, 'retargeted to the real anchor');
  assert.match(mdx, /See `NotDocumented` for details\./, 'link to an undocumented type is stripped, label kept');
});

test('See also states what the module builds on, from its own bare-* dependencies', () => {
  const base: Omit<BareModel, 'dependencies'> = {
    name: 'thing', version: '1.0.0', description: null, repoUrl: null, proseSource: 'npm',
    npmUrl: '', minBare: null, native: false, usage: null, extraSections: [],
    exports: [], subpaths: [], generatedAt: null,
  };
  const one = renderPage({ ...base, dependencies: ['bare-events'] }, null).mdx;
  assert.match(one, /- Builds on `bare-events`\.\n/);

  const two = renderPage({ ...base, dependencies: ['bare-events', 'bare-stream'] }, null).mdx;
  assert.match(two, /- Builds on `bare-events` and `bare-stream`\.\n/);

  const three = renderPage({ ...base, dependencies: ['bare-events', 'bare-path', 'bare-stream'] }, null).mdx;
  assert.match(three, /- Builds on `bare-events`, `bare-path`, and `bare-stream`\.\n/);

  const none = renderPage({ ...base, dependencies: [] }, null).mdx;
  assert.doesNotMatch(none, /Builds on/);
});

test('house-style fixes (no "e.g."/"i.e."/optional plurals) apply to describe text, usage blocks, and seeAlso', () => {
  const base: BareModel = {
    name: 'thing', version: '1.0.0', description: null, repoUrl: null, proseSource: 'npm',
    npmUrl: '', minBare: null, native: false, dependencies: [], extraSections: [],
    exports: [], subpaths: [], generatedAt: null,
    usage: 'Accepts a flag (e.g. `--verbose`).',
  };
  const { mdx } = renderPage(base, {
    seeAlso: ['Extension(s) are matched case-insensitively, e.g. `.js` or `.JS`.'],
  });
  assert.doesNotMatch(mdx, /\be\.g\.|\bi\.e\.|\(s\)/, 'no Vale-flagged Latin abbreviation or optional plural survives');
  assert.match(mdx, /for example `--verbose`/, 'usage block gets the house-style fix');
  assert.match(mdx, /Extensions are matched case-insensitively, for example `\.js`/, 'seeAlso gets the house-style fix');
});

test('thin property-only class renders as a shape block, not expanded methods', () => {
  const ex = extract('thin.d.ts');
  const model: BareModel = {
    name: 'thin', version: '1.0.0', description: null, repoUrl: null, proseSource: 'npm',
    npmUrl: '', minBare: null, native: false, dependencies: [], usage: null, extraSections: [],
    exports: ex, subpaths: [], generatedAt: null,
  };
  const { mdx } = renderPage(model, null);
  assert.match(mdx, /```ts\nclass Err \{/, 'rendered as a class shape');
  assert.match(mdx, /code: string/, 'includes the property');
  assert.doesNotMatch(mdx, /^#### `code/m, 'property is not its own heading');
});

test('a thin class shape block also renders a layout describe override (was silently dropped)', () => {
  const ex = extract('thin.d.ts');
  const model: BareModel = {
    name: 'thin', version: '1.0.0', description: null, repoUrl: null, proseSource: 'npm',
    npmUrl: '', minBare: null, native: false, dependencies: [], usage: null, extraSections: [],
    exports: ex, subpaths: [], generatedAt: null,
  };
  const { mdx } = renderPage(model, { describe: { Err: 'Thrown when something goes wrong.' } });
  assert.match(mdx, /```ts\nclass Err \{[\s\S]*?\}\n```\n\nThrown when something goes wrong\./, 'description follows the shape block');
});

test('a static member already self-qualified with its class does not get double-qualified when a subpath re-export collides with it', () => {
  // Mirrors bare-timers 3.2.3: `TimerError.INVALID_CALLBACK` is a static
  // method (extract.ts already qualifies its name/signature with `TimerError.`)
  // and `TimerError` is also re-exported whole from a `bare-timers/errors`
  // subpath, so the same already-qualified heading is generated twice.
  const invalidCallback: BareExport = {
    key: 'TimerError.INVALID_CALLBACK', name: 'TimerError.INVALID_CALLBACK', kind: 'method', static: true,
    signatures: ['TimerError.INVALID_CALLBACK(msg?: string): TimerError'],
    description: null, deprecated: null, params: [], returns: null, throws: [], members: [],
  };
  const timerError: BareExport = {
    key: 'TimerError', name: 'TimerError', kind: 'class', static: false,
    signatures: ['TimerError'], description: null, deprecated: null,
    params: [], returns: null, throws: [], members: [invalidCallback],
  };
  const model: BareModel = {
    name: 'thing', version: '1.0.0', description: null, repoUrl: null,
    npmUrl: '', minBare: null, native: false, dependencies: [], usage: null, extraSections: [],
    exports: [timerError], subpaths: [{ name: 'thing/errors', exports: [timerError] }], generatedAt: null,
  };
  const { mdx } = renderPage(model, null);
  assert.doesNotMatch(mdx, /TimerError\.TimerError\.INVALID_CALLBACK/, 'must not re-prepend the class name onto an already-qualified static member');
  assert.match(mdx, /^#### `TimerError\.INVALID_CALLBACK\(msg\?: string\): TimerError`$/m, 'main module keeps the single-qualified heading');
  assert.match(mdx, /^#### `errors\.TimerError\.INVALID_CALLBACK\(msg\?: string\): TimerError`$/m, 'subpath copy is disambiguated by the subpath scope, distinct from the main copy');
});

test('collapseType: keeps newline-separated type-literal members apart (bare-assert AssertionError)', () => {
  const multi = `{
      message?: string
      actual?: any
      expected?: any
      operator?: string
    }`;
  assert.equal(collapseType(multi), '{ message?: string; actual?: any; expected?: any; operator?: string }');
});

test('collapseType: leaves explicit separators, unions and single-line types alone', () => {
  assert.equal(collapseType('{ a: string; b: number }'), '{ a: string; b: number }');
  assert.equal(collapseType('string\n  | number'), 'string | number');
  assert.equal(collapseType('(\n  a: string,\n  b: number\n) => void'), '( a: string, b: number ) => void');
});

const patchBase: BareModel = {
  name: 'thing', version: '1.0.0', description: null, repoUrl: null,
  npmUrl: '', minBare: null, native: false, dependencies: [], usage: 'Call `old()` once.',
  extraSections: [{ heading: 'Protocol', body: 'Send `ping` first.' }],
  exports: [], subpaths: [], generatedAt: null,
};

test('layout patch rewrites its text once, in the usage block or in a README section picked by heading', () => {
  const { mdx } = renderPage(patchBase, {
    patch: [
      { in: 'usage', from: 'old()', to: 'new() ($& stays literal)' },
      { in: 'Protocol', from: 'ping', to: 'hello' },
    ],
  });
  assert.match(mdx, /Call `new\(\) \(\$& stays literal\)` once\./, 'usage patched, replacement not treated as a pattern');
  assert.match(mdx, /Send `hello` first\./, 'README section patched by its heading');
});

test('layout patch fails the render when its text is gone or ambiguous, so a stale fix gets noticed', () => {
  assert.throws(
    () => renderPage(patchBase, { patch: [{ in: 'usage', from: 'fixed upstream', to: 'x' }] }),
    /matches 0 times, needs exactly 1/,
  );
  assert.throws(
    () => renderPage({ ...patchBase, usage: 'old() then old()' }, { patch: [{ in: 'usage', from: 'old()', to: 'new()' }] }),
    /matches 2 times, needs exactly 1/,
  );
});

test('layout patch fails the render when the page has no block for it', () => {
  assert.throws(
    () => renderPage({ ...patchBase, usage: null }, { patch: [{ in: 'usage', from: 'old()', to: 'new()' }] }),
    /targets "usage", which this page has no block for/,
  );
  assert.throws(
    () => renderPage(patchBase, { patch: [{ in: 'Missing', from: 'ping', to: 'x' }] }),
    /targets "Missing", which this page has no block for/,
  );
});

test('layout extraSections come after the API section and before the README sections, and keep links to their own headings', () => {
  const model: BareModel = { ...patchBase, exports: extract('thin.d.ts') };
  const { mdx } = renderPage(model, {
    extraSections: [{ heading: 'Events', body: 'See [Protocol](#protocol) and [Nowhere](#nowhere).\n\n### `Err` events\n\nNone.' }],
  });
  const at = (s: string) => mdx.indexOf(s);
  assert.ok(at('## API') >= 0 && at('## API') < at('## Events'), 'after the API section');
  assert.ok(at('## Events') < at('## Protocol'), 'before README sections');
  assert.match(mdx, /See \[Protocol\]\(#protocol\) and Nowhere\./, 'live anchor kept, dangling one reduced to its label');
});

const member = (key: string, name: string, kind: BareExport['kind'], sig: string, description: string | null): BareExport => ({
  key, name, kind, static: false, signatures: [sig], description,
  deprecated: null, params: [], returns: null, throws: [], members: [],
});
const memberBase: BareModel = {
  ...patchBase, usage: null, extraSections: [],
  exports: [
    member('start', 'start', 'function', 'start(): void', 'Start scanning.'),
    member('stop', 'stop', 'function', 'stop(): void', 'Stop scanning.'),
  ],
};

test('layout memberPatch edits only the named member, and extraMembers render right after theirs', () => {
  const layout = {
    memberPatch: [{ member: 'start', from: 'Start scanning.', to: 'Start scanning. Added in v2 ($& stays literal).' }],
    extraMembers: [{ after: 'start', body: '#### `restart(): void`\n\nStop, then start.' }],
  };
  const { mdx } = renderPage(memberBase, layout);
  assert.match(mdx, /Start scanning\. Added in v2 \(\$& stays literal\)\./, 'patched, replacement not treated as a pattern');
  assert.match(mdx, /Stop scanning\./, 'the other member is untouched');
  const at = (s: string) => mdx.indexOf(s);
  assert.ok(at('#### `start(): void`') < at('#### `restart(): void`') && at('#### `restart(): void`') < at('#### `stop(): void`'), 'extra member sits after its member');
  const readme = renderReadmeApi(memberBase, layout);
  assert.doesNotMatch(readme, /Added in v2|restart/, 'the upstream README API is left alone');
});

test('layout memberPatch and extraMembers fail the render when their member or text is gone or ambiguous', () => {
  assert.throws(
    () => renderPage(memberBase, { memberPatch: [{ member: 'start', from: 'fixed upstream', to: 'x' }] }),
    /memberPatch for "start" matches 0 times, needs exactly 1/,
  );
  assert.throws(
    () => renderPage(memberBase, { memberPatch: [{ member: 'start', from: '`', to: 'x' }] }),
    /memberPatch for "start" matches 2 times, needs exactly 1/,
  );
  assert.throws(
    () => renderPage(memberBase, { extraMembers: [{ after: 'gone', body: 'x' }] }),
    /extraMembers entry after "gone" matches 0 members, needs exactly 1/,
  );
  const twoClasses: BareModel = {
    ...memberBase,
    exports: ['A', 'B'].map((c) => ({
      ...member(c, c, 'class', `class ${c}`, null),
      members: [member(`${c}.destroy`, 'destroy', 'method', 'destroy(): void', 'Destroy it.')],
    })),
  };
  assert.throws(
    () => renderPage(twoClasses, { memberPatch: [{ member: 'destroy', from: 'Destroy it.', to: 'x' }] }),
    /memberPatch for "destroy" matches 2 members, needs exactly 1 \(use the model key\)/,
  );
  assert.match(
    renderPage(twoClasses, { memberPatch: [{ member: 'B.destroy', from: 'Destroy it.', to: 'Destroy B.' }] }).mdx,
    /Destroy it\.[\s\S]*Destroy B\./,
    'the model key picks one of the two',
  );
});

test('layout patch can target the intro, lead paragraph and install fence', () => {
  const { mdx } = renderPage(memberBase, {
    patch: [{ in: 'intro', from: 'npm i thing\n```', to: 'npm i thing\n```\n\nNeeds a host app.' }],
  });
  assert.match(mdx, /npm i thing\n```\n\nNeeds a host app\.\n\n## API/);
});

test('members inherited from an event or stream base class in another package are left out', () => {
  // Written at run time: the repo ignores node_modules, and the base must resolve from one.
  const dir = mkdtempSync(join(tmpdir(), 'bare-refgen-base-'));
  try {
    const events = join(dir, 'node_modules', 'bare-events');
    mkdirSync(events, { recursive: true });
    writeFileSync(join(events, 'package.json'), JSON.stringify({ name: 'bare-events', types: 'index.d.ts' }));
    writeFileSync(
      join(events, 'index.d.ts'),
      'interface EventEmitter<M = {}> { on(name: keyof M): this; emit(name: keyof M): boolean }\n' +
        'declare class EventEmitter<M = {}> {}\nexport = EventEmitter\n',
    );
    writeFileSync(
      join(dir, 'index.d.ts'),
      "import EventEmitter from 'bare-events'\n" +
        'interface ThingEvents { ready: [] }\n' +
        'interface Thing extends EventEmitter<ThingEvents> { fd: number }\n' +
        'declare class Thing {}\n' +
        'export interface Shape extends EventEmitter<ThingEvents> { size: number }\n' +
        'export { Thing }\n',
    );
    const ex = extractModule(join(dir, 'index.d.ts'));
    const thing = byName(ex, 'Thing')!;
    assert.deepEqual(names(thing.members), ['fd'], 'own member only');
    assert.equal(thing.inheritsBase, true);
    const shape = byName(ex, 'Shape')!;
    assert.match(shape.signatures[0], /^interface Shape extends EventEmitter<ThingEvents> \{\n  size: number\n\}$/);
    const { mdx } = renderPage({ ...patchBase, usage: null, extraSections: [], exports: ex }, null);
    assert.match(mdx, /^#### `fd: number`$/m, 'a property-only stream or emitter class stays expanded');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('reflow joins soft-wrapped lines but keeps lists, fences and paragraphs', () => {
  const text = 'One sentence\nwrapped.\n\n- item one\n  continued\n- item two\n\n```js\nconst a = 1\nconst b = 2\n```';
  assert.equal(reflow(text), 'One sentence wrapped.\n\n- item one continued\n- item two\n\n```js\nconst a = 1\nconst b = 2\n```');
  const { mdx } = renderPage({ ...memberBase, exports: [member('start', 'start', 'function', 'start(): void', 'Start\nscanning.')] }, null);
  assert.match(mdx, /^Start scanning\.$/m);
});

test('colliding headings take the least scope that makes them unique', () => {
  const cls = (name: string): BareExport => ({
    ...member(name, name, 'class', name, null),
    members: [member(`${name}.json`, 'json', 'method', 'json(): unknown', null)],
  });
  const model: BareModel = {
    ...memberBase,
    exports: [cls('Request')],
    subpaths: [
      { name: 'thing/body', exports: [cls('Body')] },
      { name: 'thing/request', exports: [cls('Request')] },
    ],
  };
  const { mdx } = renderPage(model, null);
  assert.match(mdx, /^#### `Request\.json\(\): unknown`$/m);
  assert.match(mdx, /^#### `Body\.json\(\): unknown`$/m, 'the class is enough');
  assert.match(mdx, /^#### `request\.Request\.json\(\): unknown`$/m, 'the subpath only where the class repeats');
});

test('layout memberPatch can name a member by its heading when a subpath repeats the key', () => {
  const model: BareModel = {
    ...memberBase,
    subpaths: [{ name: 'thing/start', exports: [member('start', 'start', 'function', 'start(): void', 'Start scanning.')] }],
  };
  assert.throws(() => renderPage(model, { memberPatch: [{ member: 'start', from: 'Start scanning.', to: 'x' }] }), /matches 2 members/);
  const { mdx } = renderPage(model, {
    memberPatch: [{ member: 'start.start(): void', from: 'Start scanning.', to: 'Start the subpath copy.' }],
  });
  assert.match(mdx, /^#### `start\(\): void`\n\nStart scanning\./m);
  assert.match(mdx, /^#### `start\.start\(\): void`\n\nStart the subpath copy\./m);
});

test('layout description replaces the package.json one, and patch can target See also', () => {
  const { mdx } = renderPage({ ...memberBase, dependencies: ['bare-events'] }, {
    description: 'Scans for things',
    patch: [{ in: 'seeAlso', from: '- Builds on `bare-events`.', to: '- Builds on [`bare-events`](/bare/reference/bare/modules/bare-events).' }],
  });
  assert.match(mdx, /^description: "Scans for things"$/m);
  assert.match(mdx, /— Scans for things\./);
  assert.match(mdx, /^- Builds on \[`bare-events`\]/m);
});

const pageOf = (over: Partial<BareModel> = {}, layout: Parameters<typeof renderPage>[1] = null): string =>
  renderPage(
    {
      name: 'bare-fs', version: '1.0.0', description: 'bare-fs', repoUrl: null, npmUrl: '', minBare: null,
      native: false, dependencies: [], usage: null, extraSections: [], exports: [], subpaths: [], generatedAt: null,
      ...over,
    },
    layout,
  ).mdx;

test('soft-wrapped lines of a paragraph are joined; lists, fences and blank lines are kept', () => {
  const mdx = documentedPage({
    describe: {
      Plain: 'First line of a paragraph,\nwrapped onto a second.\n\n- an item,\n  wrapped too\n- another item\n\n```js\nkeep\nthese lines\n```',
    },
  });
  const plain = mdx.slice(mdx.indexOf('#### `Plain`'));
  assert.match(plain, /First line of a paragraph, wrapped onto a second\.\n\n/);
  assert.match(plain, /- an item, wrapped too\n- another item\n/);
  assert.match(plain, /```js\nkeep\nthese lines\n```/);
});

test('a heading is qualified with as little of its scope as keeps it unique', () => {
  const headingsOf = (subpaths: BareModel['subpaths']) =>
    [...pageOf({ exports: extract('scoped.d.ts'), subpaths }).matchAll(/^#### `([^`]*json[^`]*)`/gm)].map((m) => m[1]);

  // The class name is enough.
  assert.deepEqual(headingsOf([{ name: 'bare-fs/stream', exports: extract('reader.d.ts') }]), [
    'Body.json(): string',
    'Other.json(): string',
    'Reader.json(): string',
  ]);

  // A subpath that has a `Body` of its own: the class name no longer tells them apart, so the subpath joins it.
  const headings = headingsOf([{ name: 'bare-fs/web', exports: extract('scoped.d.ts') }]);
  assert.deepEqual(headings, ['Body.json(): string', 'Other.json(): string', 'web.Body.json(): string', 'web.Other.json(): string']);
  assert.equal(new Set(headings).size, headings.length, 'no heading repeats, so no anchor does');

  // Each entry takes only the qualifier it needs: `Reader` is unique by its class name alone.
  assert.deepEqual(
    headingsOf([
      { name: 'bare-fs/web', exports: extract('scoped.d.ts') },
      { name: 'bare-fs/stream', exports: extract('reader.d.ts') },
    ]),
    ['Body.json(): string', 'Other.json(): string', 'web.Body.json(): string', 'web.Other.json(): string', 'Reader.json(): string'],
  );
});

test('a layout description replaces the package one in the frontmatter and the intro', () => {
  const mdx = pageOf({}, { description: 'File system access for Bare' });
  assert.match(mdx, /^description: "File system access for Bare"$/m);
  assert.match(mdx, /— File system access for Bare\./);
});

test('a parity note continues the Node.js sentence', () => {
  assert.match(
    pageOf({}, { parityNote: 'it adds `watch()` and drops callbacks.' }),
    /Mirrors the Node\.js \[`fs`\]\(https:\/\/nodejs\.org\/api\/fs\.html\) module: it adds `watch\(\)` and drops callbacks\.\n/,
  );
  assert.match(pageOf(), /module\.\n/, 'no note, no colon');
});

test('a layout patch edits the usage block and a README section, and must hit exactly once', () => {
  const base = { usage: '```js\nfs.read(10)\nfs.read(20)\n```', extraSections: [{ heading: 'CLI', body: 'Run `fs-cli`.' }] };
  const mdx = pageOf(base, {
    patch: [
      { in: 'usage', from: 'fs.read(10)', to: 'fs.read({ size: 10 })' },
      { in: 'CLI', from: 'Run `fs-cli`.', to: 'Run `fs-cli --help`.' },
    ],
  });
  assert.match(mdx, /fs\.read\(\{ size: 10 \}\)/);
  assert.match(mdx, /Run `fs-cli --help`\./);
  assert.throws(() => pageOf(base, { patch: [{ in: 'usage', from: 'not there', to: 'x' }] }), /matches 0 times/);
  assert.throws(() => pageOf(base, { patch: [{ in: 'usage', from: 'fs.read(', to: 'x' }] }), /matches 2 times/);
  assert.throws(() => pageOf(base, { patch: [{ in: 'Elsewhere', from: 'a', to: 'b' }] }), /no block for/);
});

test('an interface keyed by an exported symbol keeps that member; a well-known symbol is left out', () => {
  const protocol = byName(extract('symbolkeys.d.ts'), 'Protocol');
  const shape = protocol?.signatures[0] ?? '';
  assert.match(shape, /readonly \[handle\]: unknown/);
  assert.match(shape, /\[accept\]\?\(\): void/);
  assert.match(shape, /size: number/);
  assert.doesNotMatch(shape, /Symbol\.iterator/);
});

test('an autolink becomes a Markdown link: an org repository by its name, any other URL as itself', () => {
  const mdx = documentedPage({
    describe: { Plain: 'Built with <https://github.com/holepunchto/bare-build> and described at <https://example.com/a_b>; `<https://kept.example>` stays in code.' },
  });
  const plain = mdx.slice(mdx.indexOf('#### `Plain`'));
  assert.match(plain, /Built with \[`bare-build`\]\(https:\/\/github\.com\/holepunchto\/bare-build\) and/);
  assert.match(plain, /described at \[https:\/\/example\.com\/a_b\]\(https:\/\/example\.com\/a_b\);/);
  assert.match(plain, /`<https:\/\/kept\.example>` stays in code/);
});

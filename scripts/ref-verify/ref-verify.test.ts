import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareDocumented, compareUndocumented } from './compare';
import { documented } from './documented';
import { findingKey, result } from './findings';
import { pagesForChanges } from './index';
import { classify, inventoryErrors, levelsFor, type PageEntry } from './inventory';
import { headings, route } from './l0';
import { gradeRow, type PinRow } from './l1';
import { gradeDrift, lineDiff } from './l2';
import { analyze } from './source';

const SOURCE = {
  'index.js': `
const EventEmitter = require('events')
const MAX_PEERS = 64
const TIMEOUT = 5 * 1000
module.exports = class Swarm extends EventEmitter {
  constructor(opts = {}) {
    super()
    const { maxPeers = MAX_PEERS, server = true } = opts
    this.timeout = opts.timeout ?? TIMEOUT
    this.retries = opts.retries || 3
  }
  async join(topic) { this.emit('update', topic) }
  clear() {}
  get connecting() { return 0 }
}
`,
};

const PAGE = `---
title: "Swarm"
upstreamVersion: "1.0.0"
---

#### \`new Swarm(opts = {})\`

- \`opts.maxPeers\`: Peer limit. Defaults to \`64\`.
- \`opts.timeout\`: Milliseconds. Defaults to \`5000\`.
- \`opts.retries\`: Attempts. Defaults to \`3\`.
- \`opts.server\`: Announce. Defaults to \`true\`.

#### \`await swarm.join(topic)\`

#### \`swarm.connecting\`

#### \`swarm.on('update', (topic) => {})\`

#### \`swarm.clear()\`

\`\`\`js
swarm.imaginaryInsideFence(opts.alsoImaginary)
\`\`\`
`;

const l2 = (page: string) => compareDocumented('p.mdx', documented(page), analyze(SOURCE), 'swarm@1.0.0');

test('a page that matches its source has no findings', () => {
  assert.deepEqual(l2(PAGE), []);
});

test('fenced code is not read as a claim', () => {
  const doc = documented(PAGE);
  assert.ok(!doc.members.includes('imaginaryInsideFence'));
  assert.ok(!doc.options.includes('alsoImaginary'));
});

test('mutation: a method that does not exist is P0', () => {
  const [finding] = l2(PAGE + '\n#### `swarm.teleport()`\n');
  assert.equal(finding.severity, 'P0');
  assert.equal(finding.rule, 'phantom-member');
});

test('mutation: an event that is never emitted is P0', () => {
  const [finding] = l2(PAGE + "\n#### `swarm.on('vanish', () => {})`\n");
  assert.equal(finding.rule, 'phantom-event');
});

test('mutation: a wrong documented default is P1, through a constant and arithmetic', () => {
  for (const [from, to] of [['`64`', '`32`'], ['`5000`', '`500`'], ['`3`', '`4`']]) {
    const found = l2(PAGE.replace(`Defaults to ${from}`, `Defaults to ${to}`));
    assert.equal(found.length, 1, `${from} -> ${to}`);
    assert.equal(found[0].rule, 'default-mismatch');
  }
});

test('mutation: a misspelled option is P0', () => {
  const [finding] = l2(PAGE + '\n- `opts.maxPeerz`: typo.\n');
  assert.equal(finding.rule, 'phantom-option');
});

test('a name that only appears as text is left for a person', () => {
  const [finding] = l2(PAGE + '\n#### `swarm.events()`\n');
  assert.equal(finding.severity, 'P3');
  assert.equal(result([finding]).verdict, 'review');
});

test('public members the page never names are P2; private ones are ignored', () => {
  const method = (name: string) => ({ name, kind: 'method' as const, static: false, async: false, params: [], file: 'index.js', line: 1 });
  const classes = [{ name: 'Swarm', main: true, methods: [method('join'), method('_secret'), method('undocumented')] }];
  const found = compareUndocumented('p.mdx', documented(PAGE), classes as never, 'swarm@1.0.0');
  assert.deepEqual(found.map((f) => f.subject), ['undocumented']);
});

test('classification follows the page path and pin', () => {
  assert.equal(classify('content/bare/reference/bare/modules/bare-os.mdx', true), 'A');
  assert.equal(classify('content/bare/reference/bare/modules/bare-apk.mdx', false), 'C');
  assert.equal(classify('content/p2p/reference/helpers/corestore.mdx', true), 'B');
  assert.equal(classify('content/pear/reference/pear/cli.mdx', false), 'F');
  assert.equal(classify('content/bare/reference/bare/cable.mdx', true), 'F');
  assert.throws(() => classify('content/pear/reference/new-area/thing.mdx', false), /no class rule/);
});

test('mutation: an unlisted page, a stale entry and a changed class all fail the inventory', () => {
  const page = 'content/bare/reference/bare/modules/bare-os.mdx';
  const entry: PageEntry = { page, class: 'A', kind: 'generated' };
  const pinned = () => true;
  const kind = () => 'generated' as const;
  assert.deepEqual(inventoryErrors([entry], [page], pinned, kind), []);
  assert.match(inventoryErrors([], [page], pinned, kind)[0], /unlisted page/);
  assert.match(inventoryErrors([entry], [], pinned, kind)[0], /stale entry/);
  assert.match(inventoryErrors([entry], [page], () => false, kind)[0], /now C/);
});

test('levels follow class and tier', () => {
  const page = 'content/bare/reference/bare/modules/bare-os.mdx';
  assert.ok(!levelsFor({ page, class: 'A', kind: 'generated' }).includes('L5'));
  assert.ok(levelsFor({ page, class: 'A', kind: 'generated', tier: 1 }).includes('L5'));
});

test('pin drift is graded by SemVer distance', () => {
  const entry: PageEntry = { page: 'p.mdx', class: 'A', kind: 'generated' };
  const row = (severity: PinRow['severity']): PinRow => ({ page: 'p', pkg: 'x', pinned: '1.0.0', latest: '2.0.0', severity, note: '' });
  assert.equal(gradeRow(entry, row('ok')).verdict, 'pass');
  assert.equal(gradeRow(entry, row('info')).verdict, 'review');
  assert.equal(gradeRow(entry, row('action')).findings[0].severity, 'P1');
  assert.equal(gradeRow(entry, undefined).verdict, 'skip');
});

test('a newer release is a new finding for the baseline', () => {
  const entry: PageEntry = { page: 'p.mdx', class: 'A', kind: 'generated' };
  const at = (latest: string) =>
    findingKey(gradeRow(entry, { page: 'p', pkg: 'x', pinned: '1.0.0', latest, severity: 'warn', note: '' }).findings[0]);
  assert.notEqual(at('1.1.0'), at('1.2.0'));
});

test('routes and headings for the live comparison', () => {
  assert.equal(route('content/p2p/reference/index.mdx'), '/p2p/reference');
  assert.deepEqual(headings('# A\n```sh\n# comment\n```\n## B'), ['# A', '## B']);
});

test('line differences are reported in both directions', () => {
  assert.deepEqual(lineDiff('a\nb\nb', 'a\nb\nc'), { onlyPage: ['b'], onlyRegen: ['c'] });
});

test('a changed layout selects the page it renders', () => {
  const entries: PageEntry[] = [
    { page: 'content/bare/reference/bare/modules/bare-os.mdx', class: 'A', kind: 'generated' },
    { page: 'content/p2p/reference/helpers/corestore.mdx', class: 'B', kind: 'handwritten' },
  ];
  assert.deepEqual(pagesForChanges(['scripts/bare-refgen/layouts/bare-os.describe.json'], entries), [entries[0]]);
  assert.deepEqual(pagesForChanges(['content/p2p/reference/helpers/corestore.mdx'], entries), [entries[1]]);
});

test('an event listed as a bare code span counts as named', () => {
  const emits = { name: 'on', kind: 'event' as const, event: 'gc-start', static: false, async: false, params: [], file: 'index.js', line: 1 };
  const classes = [{ name: 'Peer', main: true, methods: [emits] }];
  const check = (page: string) => compareUndocumented('p.mdx', documented(page), classes as never, 'peer@1.0.0');
  assert.deepEqual(check('| `gc-start` | starts |'), []);
  assert.equal(check('nothing')[0].rule, 'undocumented-event');
});

test('a hand edit and a moved dependency are graded differently', () => {
  assert.equal(gradeDrift('a', 'a', 'a'), null);
  assert.equal(gradeDrift('a', 'b', 'a')!.rule, 'dependency-drift');
  assert.equal(gradeDrift('edited', 'b', 'a')!.rule, 'generator-drift');
});

test('defaults stated in a table are compared too', () => {
  const table = (value: string) => `| Option | Default | Description |\n| --- | --- | --- |\n| \`maxPeers\` | \`${value}\` | Limit. |\n| \`server\` | \`true\` | Announce. |\n`;
  assert.equal(documented(table('64')).defaults.length, 2);
  assert.deepEqual(l2(table('64')), []);
  assert.equal(l2(table('8'))[0].rule, 'default-mismatch');
});

test('a table without a Default column makes no default claim', () => {
  assert.deepEqual(documented('| Option | Description |\n| --- | --- |\n| `maxPeers` | x |').defaults, []);
});

test('negated boolean checks count as defaults', () => {
  const surface = analyze({ 'a.js': 'function f (opts) { return [opts.sparse !== false, opts.force === true] }' });
  assert.deepEqual([...surface.defaults.get('sparse')!], ['true']);
  assert.deepEqual([...surface.defaults.get('force')!], ['false']);
});

test('a mismatch on an option read in several places is left for a person', () => {
  const surface = analyze({ 'a.js': 'function a (opts) { return opts.sparse || false }\nfunction b (opts) { return opts.sparse }' });
  const doc = documented('- `opts.sparse`: Defaults to `true`.');
  const [finding] = compareDocumented('p.mdx', doc, surface, 'x@1');
  assert.equal(finding.rule, 'default-unconfirmed');
  assert.equal(finding.severity, 'P3');
});

test('a positional parameter default satisfies a table claim', () => {
  const surface = analyze({ 'a.js': 'function hash (length = -1) {}\nfunction info (opts) { return opts.length || 0 }' });
  const doc = documented('| Parameter | Default |\n| --- | --- |\n| `length` | `-1` |');
  assert.deepEqual(compareDocumented('p.mdx', doc, surface, 'x@1'), []);
});

test('an option only the README knows is not called phantom', () => {
  const doc = documented('- `opts.since`: start.');
  assert.equal(compareDocumented('p.mdx', doc, analyze({}, 'since: 0'), 'x@1')[0].rule, 'unresolved-option');
  assert.equal(compareDocumented('p.mdx', doc, analyze({}), 'x@1')[0].rule, 'phantom-option');
});

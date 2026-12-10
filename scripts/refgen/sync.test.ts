import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ApiModel } from './model';
import { syncSourceLinks } from './sync';

const url = (tag: string, file: string, line: number) =>
  `https://github.com/holepunchto/demo/blob/${tag}/${file}#L${line}`;
const member = (name: string, file: string, line: number, extra = {}) => ({
  name,
  kind: 'method',
  source: ['ast'],
  sourceLink: url('v2.0.0', file, line),
  ...extra,
});
const model = {
  tag: 'v2.0.0',
  classes: [
    {
      name: 'Core',
      methods: [
        member('constructor', 'index.js', 2),
        member('key', 'index.js', 3, { static: true }),
        member('key', 'index.js', 4, { kind: 'getter' }),
        member('cork', 'index.js', 5),
        member('uncork', 'index.js', 6),
        member('on', 'index.js', 7, { kind: 'event', event: 'update' }),
      ],
    },
    { name: 'Stream', methods: [member('constructor', 'lib/stream.js', 8)] },
  ],
} as unknown as ApiModel;

const page = (tag: string, lines: number[]) =>
  [
    '#### `new Core(storage)`',
    `[src](${url(tag, 'index.js', lines[0])})`,
    '#### `Core.key(manifest)`',
    `[src](${url(tag, 'index.js', lines[1])})`,
    '#### `core.key`',
    `[src](${url(tag, 'index.js', lines[2])})`,
    "#### `core.on('update', () => {})`",
    `[src](${url(tag, 'index.js', lines[3])})`,
  ].join('\n');

test('a link follows its own class and static or instance member', () => {
  const result = syncSourceLinks(page('v1.0.0', [91, 92, 93, 94]), model);
  assert.equal(result.content, page('v2.0.0', [2, 3, 4, 7]));
  assert.equal(result.updatedLinks, 4);
  assert.deepEqual(result.stale, []);
});

test('a link with no single target in its file is left alone and reported', () => {
  const mdx = [
    '#### `core.cork()` / `core.uncork()`',
    `[src](${url('v1.0.0', 'index.js', 95)})`,
    "#### `core.on('update', () => {})`",
    `[src](${url('v1.0.0', 'lib/writers.js', 96)})`,
  ].join('\n');
  const result = syncSourceLinks(mdx, model);
  assert.equal(result.content, mdx);
  assert.equal(result.updatedLinks, 0);
  assert.equal(result.stale.length, 2);
});

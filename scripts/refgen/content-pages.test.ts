import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findContentPage } from './content-pages';
import { rateAgainstMdx } from './rate';
import { REPOS } from './repos';
import { typeUrl } from './type-registry';

test('every generated repo has a reference page', () => {
  for (const slug of Object.keys(REPOS)) assert.ok(findContentPage(slug), `no page for ${slug}`);
});

test('an unknown slug has no page', () => {
  assert.equal(findContentPage('no-such-module'), null);
});

test('a P2P model is rated against its page and its types link to it', () => {
  const model = JSON.parse(readFileSync('generated/refs/hypercore/api-model.json', 'utf8'));
  assert.equal(rateAgainstMdx(model)?.mdxPath, 'content/p2p/reference/building-blocks/hypercore.mdx');
  assert.equal(typeUrl('Hypercore'), '/p2p/reference/building-blocks/hypercore');
});

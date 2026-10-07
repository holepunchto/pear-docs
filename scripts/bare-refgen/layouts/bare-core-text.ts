// scripts/bare-refgen/layouts/bare-core-text.ts
// Editorial layout for bare-core-text: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-core-text`](https://github.com/holepunchto/bare-core-text) — Core Text for Bare. Use it to find out how much room a piece of text needs, for example to size a label before laying out a view. A framesetter remembers the last text it measured, so measuring the same text at several widths is cheap. It is a native addon.",
};

export default layout;

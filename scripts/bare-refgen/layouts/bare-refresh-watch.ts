// scripts/bare-refgen/layouts/bare-refresh-watch.ts
// Editorial layout for bare-refresh-watch: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-refresh-watch`](https://github.com/holepunchto/bare-refresh-watch) — Watch the files of a development build for changes. It watches a given set of files, such as the files a build packed, rather than a directory, so build output never needs to be ignored. A change is reported when the contents of a file change, once changes have stopped for a moment.",
};

export default layout;

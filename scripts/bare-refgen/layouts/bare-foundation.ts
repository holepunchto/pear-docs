// scripts/bare-refgen/layouts/bare-foundation.ts
// Editorial layout for bare-foundation: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-foundation`](https://github.com/holepunchto/bare-foundation) — Foundation bindings for Bare. The module wraps Foundation objects in JavaScript classes. Each wrapper is registered with [`bare-foundation-registry`](/bare/reference/bare/modules/bare-foundation-registry), so you can pass it to any other addon that uses the registry. It is a native addon.",
};

export default layout;

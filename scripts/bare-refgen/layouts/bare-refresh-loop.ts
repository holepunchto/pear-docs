// scripts/bare-refgen/layouts/bare-refresh-loop.ts
// Editorial layout for bare-refresh-loop: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-refresh-loop`](https://github.com/holepunchto/bare-refresh-loop) — Build an application, launch it, and refresh it as its files change. The application is built with [`bare-refresh-build`](/bare/reference/bare/modules/bare-refresh-build), launched on a device found with [`bare-device`](/bare/reference/bare/modules/bare-device), and updated by a [`bare-refresh`](/bare/reference/bare/modules/bare-refresh) server whenever [`bare-refresh-watch`](/bare/reference/bare/modules/bare-refresh-watch) reports a change. The loop yields what happens along the way, including what the application prints and the failures it reports.",
};

export default layout;

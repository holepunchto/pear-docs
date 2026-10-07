// scripts/bare-refgen/layouts/bare-refresh-build.ts
// Editorial layout for bare-refresh-build: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-refresh-build`](https://github.com/holepunchto/bare-refresh-build) — Build an application that boots a [`bare-refresh`](/bare/reference/bare/modules/bare-refresh) host instead of running itself. The application is packed into a bundle and staged next to a generated entry, which starts a host for the bundle and connects it to a server. The staged package is then built into an app with [`bare-build`](https://github.com/holepunchto/bare-build).",
  seeAlso: [
    "[`bare-refresh-loop`](/bare/reference/bare/modules/bare-refresh-loop) — builds with this module, then launches and refreshes the app.",
  ],
};

export default layout;

// scripts/bare-refgen/layouts/bare-refresh.ts
// Editorial layout for bare-refresh: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-refresh`](https://github.com/holepunchto/bare-refresh) — Refresh a running Bare application without restarting it. A host runs the application from a bundle and builds its module graph again whenever the server sends it an update. Changed modules are evaluated again in place where they accept it, and the whole graph is reloaded where they don't. Data put on `refresh.data` survives both.",
  seeAlso: [
    "[`bare-refresh-build`](/bare/reference/bare/modules/bare-refresh-build) — builds an application that boots a host.",
    "[`bare-refresh-loop`](/bare/reference/bare/modules/bare-refresh-loop) — builds, launches and refreshes an application as its files change.",
    "[`bare-refresh-transport-tcp`](/bare/reference/bare/modules/bare-refresh-transport-tcp) — connects the host to the server over TCP.",
    "[`bare-refresh-watch`](/bare/reference/bare/modules/bare-refresh-watch) — reports changes to the files of a build.",
  ],
};

export default layout;

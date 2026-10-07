// scripts/bare-refgen/layouts/bare-refresh-transport-tcp.ts
// Editorial layout for bare-refresh-transport-tcp: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-refresh-transport-tcp`](https://github.com/holepunchto/bare-refresh-transport-tcp) — TCP transport for [`bare-refresh`](/bare/reference/bare/modules/bare-refresh). The server listens with `listen()`, and the application connects with `connect()`, which is a separate module so that a development build only includes the half it uses.",
};

export default layout;

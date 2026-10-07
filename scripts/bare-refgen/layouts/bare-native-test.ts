// scripts/bare-refgen/layouts/bare-native-test.ts
// Editorial layout for bare-native-test: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-native-test`](https://github.com/holepunchto/bare-native-test) — Run tests inside native apps built with Bare. Layout and drawing only happen while the platform event loop is running, so the tests are built into an app and run there. The module runs under both Bare and Node.js, and a [CLI](#cli) is also included.",
  seeAlso: [
    "[`bare-device`](/bare/reference/bare/modules/bare-device) — finds the device the tests run on.",
  ],
};

export default layout;

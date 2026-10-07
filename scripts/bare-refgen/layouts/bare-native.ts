// scripts/bare-refgen/layouts/bare-native.ts
// Editorial layout for bare-native: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-native`](https://github.com/holepunchto/bare-native) — Native application development framework for Bare. It provides a common set of UI primitives backed by the native platform UI toolkits, built on top of the Bare native addon system. All native code is delivered to developers as prebuilt binaries, with no compilation required.",
  seeAlso: [
    "[`bare-native-react`](/bare/reference/bare/modules/bare-native-react) — a React renderer for this module.",
    "[`bare-native-test`](/bare/reference/bare/modules/bare-native-test) — runs tests inside apps built with it.",
    "[`bare-animation-frame`](/bare/reference/bare/modules/bare-animation-frame) — `requestAnimationFrame()` for native apps built with Bare.",
  ],
};

export default layout;

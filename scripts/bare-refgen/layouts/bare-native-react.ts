// scripts/bare-refgen/layouts/bare-native-react.ts
// Editorial layout for bare-native-react: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-native-react`](https://github.com/holepunchto/bare-native-react) — React renderer for [`bare-native`](/bare/reference/bare/modules/bare-native). A component tree renders as real native views, laid out by Yoga and positioned by `bare-native`, with no bridge and no serialization.",
};

export default layout;

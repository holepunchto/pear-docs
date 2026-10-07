// scripts/bare-refgen/layouts/bare-stow-target-react-native.ts
// Editorial layout for bare-stow-target-react-native: the lead paragraph comes from the upstream README; the API prose is in bare-stow-target-react-native.describe.json (README) or the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-stow-target-react-native`](https://github.com/holepunchto/bare-stow-target-react-native) — The React Native target for [`bare-stow`](/bare/reference/bare/modules/bare-stow). It generates a harness that boots a stowed bundle in a [`react-native-bare-kit`](https://github.com/holepunchto/react-native-bare-kit) worklet.",
  seeAlso: [
    "[`bare-stow-target-pear-runtime`](/bare/reference/bare/modules/bare-stow-target-pear-runtime) — the target that boots a stowed bundle with `pear.run()`.",
  ],
};

export default layout;

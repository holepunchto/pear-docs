// scripts/bare-refgen/layouts/bare-stow-target-pear-runtime.ts
// Editorial layout for bare-stow-target-pear-runtime: the lead paragraph comes from the upstream README; the API prose is in bare-stow-target-pear-runtime.describe.json (README) or the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-stow-target-pear-runtime`](https://github.com/holepunchto/bare-stow-target-pear-runtime) — The Pear Runtime target for [`bare-stow`](/bare/reference/bare/modules/bare-stow). It generates a harness that boots a stowed bundle with `pear.run()`.",
  seeAlso: [
    "[`bare-stow-target-react-native`](/bare/reference/bare/modules/bare-stow-target-react-native) — the target that boots a stowed bundle in a `react-native-bare-kit` worklet.",
  ],
};

export default layout;

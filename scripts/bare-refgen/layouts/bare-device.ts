// scripts/bare-refgen/layouts/bare-device.ts
// Editorial layout for bare-device: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-device`](https://github.com/holepunchto/bare-device) — Find devices and run things on them. A device is this machine, an iOS simulator, or an Android device or emulator, and each one says which host to build for with [`bare-build`](https://github.com/holepunchto/bare-build). A standalone executable can be run on any of them, and an app can be installed and launched on any of them.",
  seeAlso: [
    "[`bare-refresh-loop`](/bare/reference/bare/modules/bare-refresh-loop) — launches the app it builds on a device found with this module.",
    "[`bare-native-test`](/bare/reference/bare/modules/bare-native-test) — builds tests into an app and runs it on a device found with this module.",
  ],
};

export default layout;

// scripts/bare-refgen/layouts/bare-winrt-registry.ts
// Editorial layout for bare-winrt-registry: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-winrt-registry`](https://github.com/holepunchto/bare-winrt-registry) — Keep track of the WinRT objects that a Bare addon gives to JavaScript, and pass them from one addon to another. An addon does not give JavaScript a pointer to an object. It gives it a number, called a tag. The registry remembers which object each tag stands for and which JavaScript object wraps it, and it keeps the object alive for as long as that wrapper is alive.",
  introNotes: [
    "Every addon has its own registry, so a tag only means something to the addon that made it. To pass an object to another addon, you turn it into a handle, and the other addon adopts the handle into its own registry. The module has two parts: `registry.h` for the native code of an addon, and a JavaScript module for its JavaScript code.",
  ],
  seeAlso: [
    "[`bare-foundation-registry`](/bare/reference/bare/modules/bare-foundation-registry) — the same for Foundation objects, on Apple platforms.",
    "[`bare-gobject-registry`](/bare/reference/bare/modules/bare-gobject-registry) — the same for GObject instances, on Linux.",
    "[`bare-jni-registry`](/bare/reference/bare/modules/bare-jni-registry) — the same for Java objects, on Android.",
  ],
};

export default layout;

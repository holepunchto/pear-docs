// scripts/bare-refgen/layouts/bare-animation-frame.ts
// Editorial layout for bare-animation-frame: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-animation-frame`](https://github.com/holepunchto/bare-animation-frame) — The `requestAnimationFrame()` API of the HTML specification for native apps built with Bare. Callbacks run once, before the next frame is laid out and drawn, and are timed by the frames of the platform itself.",
};

export default layout;

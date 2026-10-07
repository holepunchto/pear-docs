// scripts/bare-refgen/layouts/bare-ggwave.ts
// Editorial layout for bare-ggwave: the lead paragraph comes from the upstream README; the API prose is the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-ggwave`](https://github.com/holepunchto/bare-ggwave) — Data over sound for Bare. Native bindings for [ggwave](https://github.com/ggerganov/ggwave), including custom protocols, for example an inaudible band. It is a native addon.",
  introNotes: [
    "<Callout type=\"warn\">\nUpstream describes this module as a vibe coded experiment, built quickly with an AI assistant to explore an idea. Expect rough edges and breaking changes; it is not ready for production use.\n</Callout>",
  ],
};

export default layout;

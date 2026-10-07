// scripts/bare-refgen/layouts/bare-gpu-info.ts
// Editorial layout for bare-gpu-info: the lead paragraph comes from the upstream README; the API prose is in bare-gpu-info.describe.json (README) or the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-gpu-info`](https://github.com/holepunchto/bare-gpu-info) — [`libgpuinfo`](https://github.com/holepunchto/libgpuinfo) bindings for Bare. Enumerates the GPUs available on the system and reports static device information, detected graphics drivers, and runtime utilization. It is a native addon and requires Bare `>=1.14.0`.",
  seeAlso: [
    "[`bare-cpu-info`](/bare/reference/bare/modules/bare-cpu-info) — the same for the CPU.",
  ],
};

export default layout;

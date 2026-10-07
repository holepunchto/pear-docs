// scripts/bare-refgen/layouts/bare-cpu-info.ts
// Editorial layout for bare-cpu-info: the lead paragraph comes from the upstream README; the API prose is in bare-cpu-info.describe.json (README) or the .d.ts TSDoc.

import type { Layout } from '../layout';

const layout: Layout = {
  intro:
    "[`bare-cpu-info`](https://github.com/holepunchto/bare-cpu-info) — [`libcpuinfo`](https://github.com/holepunchto/libcpuinfo) bindings for Bare. Reports static properties of the installed CPU, such as core counts, installed memory, and supported instruction set extensions, as well as its runtime utilization. It is a native addon and requires Bare `>=1.14.0`.",
  seeAlso: [
    "[`bare-gpu-info`](/bare/reference/bare/modules/bare-gpu-info) — the same for the GPUs.",
  ],
};

export default layout;

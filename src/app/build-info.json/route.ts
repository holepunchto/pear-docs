import { execFileSync } from 'node:child_process';

// Resolves at build time → `out/build-info.json`, which scripts/check-live-site.ts reads.
export const dynamic = 'force-static';
export const revalidate = false;

export function GET() {
  return Response.json({ commit: headCommit() });
}

function headCommit(): string | null {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

// scripts/bare-refgen/poll-tsdoc.ts
//
// Refreshes tsdoc-prs.json — the merged/open/closed state of each module's
// `chore/ts-doc` declaration PR (lucas-tortora/<repo>#<pr> against
// holepunchto/<repo>) — from the GitHub API. fetch.ts reads the committed
// file rather than querying GitHub on every generation run, so gen:bare-refs
// stays deterministic and runnable offline; this script is what advances it.
//
// Run: npm run bare-refs:poll-tsdoc            # check + write new state
//      npm run bare-refs:poll-tsdoc -- --check # report only, write nothing
//
// Requires `gh` authenticated (gh auth status) — same requirement as the
// upstream-commits/-releases checkers.

import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSIONS_JSON } from './config';

const execFileAsync = promisify(execFile);

const __dirname = dirname(fileURLToPath(import.meta.url));
const STATE_PATH = join(__dirname, 'tsdoc-prs.json');
const TSDOC_BRANCH = 'chore/ts-doc';

type PrState = 'open' | 'merged' | 'closed';

interface ModuleState {
  state: PrState;
  pr: number;
  mergedAt?: string;
}

interface TsDocPrs {
  $comment: string;
  modules: Record<string, ModuleState>;
}

interface GhPr {
  number: number;
  state: 'OPEN' | 'CLOSED' | 'MERGED';
  mergedAt: string | null;
}

async function prFor(module: string): Promise<ModuleState | null> {
  try {
    const { stdout } = await execFileAsync('gh', [
      'pr',
      'list',
      '--repo',
      `holepunchto/${module}`,
      '--head',
      TSDOC_BRANCH,
      '--state',
      'all',
      '--json',
      'number,state,mergedAt',
      '--limit',
      '1',
    ]);
    const prs = JSON.parse(stdout) as GhPr[];
    if (prs.length === 0) return null;
    const pr = prs[0];
    const state: PrState = pr.state === 'MERGED' ? 'merged' : pr.state === 'CLOSED' ? 'closed' : 'open';
    return { state, pr: pr.number, ...(pr.mergedAt ? { mergedAt: pr.mergedAt.slice(0, 10) } : {}) };
  } catch {
    return null; // gh failure / network error → treat as unchanged (fail-quiet, matches poll.ts)
  }
}

async function main(): Promise<void> {
  const check = process.argv.includes('--check');

  const current: TsDocPrs = JSON.parse(await readFile(STATE_PATH, 'utf8'));
  // Module list tracks versions.json (the bare-refgen candidate set), not just
  // whatever tsdoc-prs.json already has, so a newly-selected module gets checked too.
  const versions = JSON.parse(await readFile(VERSIONS_JSON, 'utf8')) as Record<string, string>;
  const names = Array.from(new Set([...Object.keys(current.modules), ...Object.keys(versions)])).sort();

  const changed: string[] = [];
  const next: Record<string, ModuleState> = { ...current.modules };

  const CONCURRENCY = 8;
  let i = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < names.length) {
        const name = names[i++];
        const fresh = await prFor(name);
        if (!fresh) continue; // no PR found / lookup failed — leave existing entry untouched
        const prev = current.modules[name];
        if (!prev || prev.state !== fresh.state || prev.pr !== fresh.pr) {
          changed.push(name);
          console.error(`  ${name}: ${prev?.state ?? '(none)'} → ${fresh.state} (#${fresh.pr})`);
        }
        next[name] = fresh;
      }
    }),
  );

  changed.sort();
  console.error(changed.length ? `${changed.length} module(s) changed.` : 'No modules changed.');
  console.log(changed.join(',')); // stdout: machine-readable list (empty = none)

  if (check) {
    console.error('(--check: state not written)');
    return;
  }
  const out: TsDocPrs = { $comment: current.$comment, modules: next };
  await writeFile(STATE_PATH, JSON.stringify(out, null, 2) + '\n');
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});

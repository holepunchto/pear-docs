/**
 * Smoke check for the deployed site's agent-facing surfaces. Needs no build,
 * only network: it fetches the live site and asserts what an AI client would
 * rely on.
 *
 *   tsx scripts/check-live-site.ts [--wait <minutes>] [--since <sha>]
 *
 * With --wait it re-runs every minute until everything passes or the time is
 * up, because a push to `published` is deployed some minutes after CI starts.
 * With --since it also requires the live build (/build-info.json) to be HEAD or
 * a later commit, and every page added between <sha> and HEAD to return 200
 * and be listed in sitemap.xml. The other checks only compare the site with
 * itself, so they pass while a stale deploy is being served.
 * Env: SMOKE_SITE (default https://docs.pears.com), SMOKE_MCP_URL (default
 * https://mcp.pears.com/mcp).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { getSlugs } from 'fumadocs-core/source';

const SITE = (process.env.SMOKE_SITE ?? 'https://docs.pears.com').replace(/\/+$/, '');
const MCP_URL = process.env.SMOKE_MCP_URL ?? 'https://mcp.pears.com/mcp';
const PRODUCTS = ['pear', 'p2p', 'bare'];
const SAMPLES = 12;

type Result = { failures: string[]; warnings: string[] };
type AddedPage = { url: string; indexed: boolean };

const mdPath = (pageUrl: string) => (pageUrl === '/' ? '/index.md' : `${pageUrl.replace(/\/+$/, '')}.md`);
const locPaths = (sitemap: string) => [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);

async function get(path: string, init?: RequestInit) {
  return fetch(path.startsWith('http') ? path : `${SITE}${path}`, init);
}

async function text(path: string, failures: string[]): Promise<string> {
  const res = await get(path);
  if (!res.ok) failures.push(`${path}: HTTP ${res.status}`);
  return res.ok ? res.text() : '';
}

// Lines outside code fences, which is where JSX and entities are leaks.
function proseLines(md: string): string[] {
  let fenced = false;
  return md.split('\n').filter((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return false;
    }
    return !fenced;
  });
}

function pickSamples(pages: string[]): string[] {
  const step = Math.max(1, Math.floor(pages.length / SAMPLES));
  const deepest = pages.reduce((a, b) => (b.split('/').length > a.split('/').length ? b : a), pages[0]);
  return [...new Set([...pages.filter((_, i) => i % step === 0), deepest])];
}

async function checkSite({ failures, warnings }: Result): Promise<void> {
  const pages = locPaths(await text('/sitemap.xml', failures)).sort();
  if (pages.length === 0) {
    failures.push('sitemap.xml lists no pages');
    return;
  }

  const llms = await text('/llms.txt', failures);
  const listed = new Set([...llms.matchAll(/^- \[[^\]]*\]\(https?:\/\/[^)]*?(\/[^)/]*(?:\/[^)/]*)*\.md)\)/gm)].map((m) => m[1]));
  const expected = new Set(pages.map(mdPath));
  const missing = [...expected].filter((p) => !listed.has(p));
  const extra = [...listed].filter((p) => !expected.has(p));
  if (missing.length || extra.length) {
    failures.push(
      `llms.txt lists ${listed.size} pages, sitemap has ${expected.size} (missing ${missing.length}: ${missing.slice(0, 3)}; extra ${extra.length}: ${extra.slice(0, 3)})`,
    );
  }
  if (!/^MCP server: /m.test(llms)) failures.push('llms.txt has no MCP server line');

  for (const page of pickSamples(pages)) {
    const path = mdPath(page);
    const res = await get(path);
    if (!res.ok) {
      failures.push(`${path}: HTTP ${res.status}`);
      continue;
    }
    const lines = proseLines(await res.text());
    if (lines.length > 40 && !lines.some((l) => /^#{2,} /.test(l))) failures.push(`${path}: no headings`);
    if (lines.some((l) => /^import /.test(l))) failures.push(`${path}: has an import line`);
    if (lines.some((l) => /^\s*<\/?[A-Z]/.test(l))) failures.push(`${path}: has JSX outside code`);
    if (lines.some((l) => l.includes('&#x'))) failures.push(`${path}: has numeric entities`);

    const negotiated = await get(page, { redirect: 'manual', headers: { Accept: 'text/markdown' } });
    const target = negotiated.headers.get('location') ?? '';
    if (negotiated.status !== 303 || !target.endsWith(path)) {
      failures.push(`${page}: Accept: text/markdown gave ${negotiated.status} ${target}, want 303 to ${path}`);
    }
  }

  // Not fixed yet (needs a zone rule), so a warning rather than a failure.
  const weighted = await get(pages.at(-1)!, {
    redirect: 'manual',
    headers: { Accept: 'text/markdown, text/html;q=0.9' },
  });
  if (weighted.status !== 303) warnings.push(`weighted Accept header gave ${weighted.status}, want 303`);

  for (const [path, scope] of [['/llms-full.txt', ''], ...PRODUCTS.map((p) => [`/${p}/llms-full.txt`, `/${p}/`])]) {
    const body = await text(path, failures);
    const sources = body.split('\n').filter((l) => l.startsWith('Source: ')).length;
    const want = pages.filter((p) => p.startsWith(scope)).length;
    if (body && sources !== want) failures.push(`${path}: ${sources} Source lines, want ${want}`);
  }

  const home = await get('/', { method: 'HEAD' });
  const link = home.headers.get('link') ?? '';
  for (const rel of ['llms-txt', 'mcp-server-card']) {
    if (!link.includes(`rel="${rel}"`)) failures.push(`/: Link header lacks rel="${rel}"`);
  }

  const card = await get('/.well-known/mcp/server-card.json');
  if (!card.ok) failures.push(`server-card.json: HTTP ${card.status}`);
  else if ((await card.json()).transport?.endpoint !== MCP_URL) failures.push('server-card.json endpoint is not the MCP URL');
}

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' });
const gitOk = (...args: string[]) => spawnSync('git', args, { stdio: 'ignore' }).status === 0;

// Partials (`_*.mdx`) are not pages: see `files` in source.config.ts.
function addedPages(since: string): AddedPage[] {
  return git('diff', '--no-renames', '--diff-filter=A', '--name-only', '-z', since, 'HEAD', '--', 'content')
    .split('\0')
    .filter((file) => /\.mdx?$/.test(file) && !basename(file).startsWith('_'))
    .map((file) => ({
      url: `/${getSlugs(file.slice('content/'.length)).map((slug) => `${slug}/`).join('')}`,
      // The sitemap leaves out noIndex pages.
      indexed: !/^noIndex:\s*true\s*$/m.test(git('show', `HEAD:${file}`).split(/^---$/m)[1] ?? ''),
    }));
}

async function checkAddedPages(added: AddedPage[], { failures }: Result): Promise<void> {
  if (added.length === 0) return;
  const sitemap = await get('/sitemap.xml');
  const listed = new Set(sitemap.ok ? locPaths(await sitemap.text()) : []);
  for (const { url, indexed } of added) {
    const res = await get(url, { method: 'HEAD', redirect: 'manual' });
    if (res.status !== 200) failures.push(`added page ${url}: HTTP ${res.status}`);
    else if (indexed && !listed.has(url)) failures.push(`added page ${url}: not in sitemap.xml`);
  }
}

// A later push may deploy first, so a descendant of HEAD passes too.
function includesCommit(live: string, head: string): boolean {
  if (live === head) return true;
  if (!gitOk('cat-file', '-e', `${live}^{commit}`)) gitOk('fetch', '--quiet', 'origin', live);
  return gitOk('merge-base', '--is-ancestor', head, live);
}

async function checkBuildCommit(head: string | undefined, { failures }: Result): Promise<void> {
  if (!head) return;
  const res = await get('/build-info.json');
  const commit = res.ok ? ((await res.json()) as { commit?: unknown }).commit : undefined;
  if (!res.ok) failures.push(`/build-info.json: HTTP ${res.status}`);
  else if (typeof commit !== 'string' || !/^[0-9a-f]{40}$/.test(commit)) failures.push('/build-info.json has no commit');
  else if (!includesCommit(commit, head)) failures.push(`live build is ${commit.slice(0, 8)}, want ${head.slice(0, 8)} or later`);
}

async function rpc(method: string, id: number, params: object = {}): Promise<any> {
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.text();
  return JSON.parse(body.startsWith('{') ? body : body.match(/^data: (.*)$/m)![1]).result;
}

async function checkMcp({ failures }: Result): Promise<void> {
  try {
    const init = await rpc('initialize', 1, {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'pear-docs-smoke', version: '1' },
    });
    if (!init.serverInfo?.name) failures.push('MCP initialize returned no serverInfo');
    const names = (await rpc('tools/list', 2)).tools.map((t: { name: string }) => t.name);
    for (const tool of ['search_docs', 'fetch_doc']) {
      if (!names.includes(tool)) failures.push(`MCP tools/list lacks ${tool}`);
    }
  } catch (err) {
    failures.push(`MCP ${MCP_URL}: ${(err as Error).message}`);
  }
}

async function runOnce(added: AddedPage[], head: string | undefined): Promise<Result> {
  const result: Result = { failures: [], warnings: [] };
  await Promise.all([
    checkSite(result).catch((e) => result.failures.push(`site check crashed: ${e.message}`)),
    checkAddedPages(added, result).catch((e) => result.failures.push(`added-pages check crashed: ${e.message}`)),
    checkBuildCommit(head, result).catch((e) => result.failures.push(`build-commit check crashed: ${e.message}`)),
    checkMcp(result),
  ]);
  return result;
}

function arg(name: string): string | undefined {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
}

async function main(): Promise<void> {
  const deadline = Date.now() + Number(arg('--wait') ?? 0) * 60_000;
  const since = arg('--since');
  const added = since === undefined ? [] : addedPages(since);
  const head = since === undefined ? undefined : git('rev-parse', 'HEAD').trim();
  if (head) console.log(`want the build of ${head.slice(0, 8)} or later`);
  if (since !== undefined) console.log(`pages added since ${since}: ${added.length}${added.map((p) => `\n  ${p.url}`).join('')}`);
  let result = await runOnce(added, head);
  while (result.failures.length && Date.now() < deadline) {
    console.log(`${result.failures.length} failure(s), retrying in 60s…`);
    await new Promise((r) => setTimeout(r, 60_000));
    result = await runOnce(added, head);
  }
  for (const w of result.warnings) console.warn(`warning: ${w}`);
  if (result.failures.length) {
    console.error(result.failures.map((f) => `✖ ${f}`).join('\n'));
    process.exit(1);
  }
  console.log(`live site OK (${SITE}, ${MCP_URL})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

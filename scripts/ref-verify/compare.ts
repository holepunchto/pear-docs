// scripts/ref-verify/compare.ts
//
// L2: a page's claims against the source surface, in both directions.

import type { AstClass } from '../refgen/extract-ast';
import type { Documented } from './documented';
import type { Finding, Severity } from './findings';
import { mentions, type Surface } from './source';

/** Events that come from base classes or streams, which these repos do not emit themselves. */
const BASE_EVENTS = new Set(['close', 'data', 'drain', 'end', 'error', 'finish', 'open', 'readable', 'ready', 'pipe', 'unpipe', 'piping']);

const sameLiteral = (a: string, b: string) => a.replace(/_/g, '').replace(/"/g, "'") === b.replace(/_/g, '').replace(/"/g, "'");

export function compareDocumented(page: string, doc: Documented, src: Surface, origin: string): Finding[] {
  const findings: Finding[] = [];
  const add = (severity: Severity, rule: string, subject: string, message: string) =>
    findings.push({ page, level: 'L2', severity, rule, subject, message });

  for (const name of doc.members) {
    if (src.declared.has(name)) continue;
    if (mentions(src.text, name)) add('P3', 'unresolved-member', name, `\`${name}\` appears in ${origin} but no declaration of it was found`);
    else add('P0', 'phantom-member', name, `documented member \`${name}\` appears nowhere in ${origin}`);
  }
  for (const event of doc.events) {
    if (src.emits.has(event) || BASE_EVENTS.has(event)) continue;
    if (mentions(src.text, event)) add('P3', 'unresolved-event', event, `no literal emit of \`${event}\` found in ${origin}`);
    else add('P0', 'phantom-event', event, `documented event \`${event}\` appears nowhere in ${origin}`);
  }
  for (const option of doc.options) {
    if (mentions(src.text, option)) continue;
    // An options object handed to a dependency leaves no trace in this source.
    if (mentions(src.readme, option)) add('P3', 'unresolved-option', option, `\`${option}\` is in the README of ${origin} but not in its code`);
    else add('P0', 'phantom-option', option, `documented option \`${option}\` appears nowhere in ${origin}`);
  }
  for (const claim of doc.defaults) {
    const found = src.defaults.get(claim.option);
    if (!found || [...found].some((v) => sameLiteral(v, claim.value))) continue;
    // Names are matched package-wide, so a mismatch is only certain when the
    // source reads the option in exactly one place.
    const certain = src.reads.get(claim.option) === 1 && found.size === 1;
    add(
      certain ? 'P1' : 'P3',
      certain ? 'default-mismatch' : 'default-unconfirmed',
      `${claim.option}@${claim.value}`,
      `line ${claim.line} says \`${claim.option}\` defaults to \`${claim.value}\`; ${origin} applies ${[...found].map((v) => `\`${v}\``).join(', ')}`,
    );
  }
  return findings;
}

/** Public members of the main class, and events it emits, that the page never names. */
export function compareUndocumented(page: string, doc: Documented, classes: (AstClass & { main?: boolean })[], origin: string): Finding[] {
  const main = classes.find((c) => c.main) ?? classes[0];
  if (!main) return [];
  const findings: Finding[] = [];
  const seen = new Set<string>();
  for (const m of main.methods) {
    if (m.inherited || m.name.startsWith('_')) continue;
    const event = m.kind === 'event' ? m.event : null;
    if (!event && m.kind !== 'method' && m.kind !== 'getter') continue;
    const subject = event ? `on:${event}` : m.name;
    if (seen.has(subject)) continue;
    seen.add(subject);
    // Events are often listed in a table, as bare code spans.
    const named = event
      ? doc.events.includes(event) || doc.text.includes(`'${event}'`) || doc.text.includes(`\`${event}\``)
      : doc.members.includes(m.name) || mentions(doc.text, m.name);
    if (named) continue;
    findings.push({
      page,
      level: 'L2',
      severity: 'P2',
      rule: event ? 'undocumented-event' : 'undocumented-member',
      subject,
      message: `${origin} (${m.file}:${m.line}) has ${event ? `event \`${event}\`` : `\`${m.name}\``}, which the page never names`,
    });
  }
  return findings;
}

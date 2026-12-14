// scripts/ref-verify/findings.ts
//
// Shared result shapes for the reference verification harness.

export const LEVELS = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5'] as const;
export type Level = (typeof LEVELS)[number];

/** P0 broken for a reader · P1 wrong · P2 incomplete or drifting · P3 needs a person to look. */
export type Severity = 'P0' | 'P1' | 'P2' | 'P3';

export interface Finding {
  page: string;
  level: Level;
  severity: Severity;
  rule: string;
  subject: string;
  message: string;
}

export type Verdict = 'pass' | 'fail' | 'review' | 'skip' | 'pending';

export interface LevelResult {
  verdict: Verdict;
  reason?: string;
  findings: Finding[];
}

export function result(findings: Finding[]): LevelResult {
  const verdict = findings.some((f) => f.severity !== 'P3') ? 'fail' : findings.length ? 'review' : 'pass';
  return { verdict, findings };
}

export const skip = (reason: string): LevelResult => ({ verdict: 'skip', reason, findings: [] });
export const pending = (reason: string): LevelResult => ({ verdict: 'pending', reason, findings: [] });

/** Identity used by the baseline file; the message is left out so rewording it keeps the entry. */
export const findingKey = (f: Finding): string => [f.page, f.level, f.rule, f.subject].join('|');

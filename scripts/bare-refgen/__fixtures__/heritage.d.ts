// A named-export module (no `export =`) where an exported interface extends
// a base interface that carries no `export` of its own (bare-timers'
// `Timeout extends Task`, where `Task` is never itself exported). `Task`
// must still be promoted to a top-level sibling with its own members, the
// same as `reachable.d.ts` proves for the `export =` case.
interface Task {
  ref(): this
  unref(): this
}

export interface Timeout extends Task {
  refresh(): this
}

export interface Immediate extends Task {}

export function setTimeout(cb: () => void, ms: number): Timeout

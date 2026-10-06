// TSDoc on properties, template literal and tuple types, an expanded class
// with its own description, an overloaded function too long for a heading, and
// an interface with call and index signatures.

/** Options for a thing. */
export interface ThingOptions {
  /** How long to wait, in ms. Defaults to `1000`. */
  timeout?: number
  /** The address family. */
  family: `IPv${4 | 6}`
  silent?: boolean
  /** The range as `[from, to]`. */
  range?: [from: number | null, to: number | null]
}

/** Runs things, one after another. */
export class Thing {
  constructor(options?: ThingOptions)
  run(): void
}

export function listen(port: number, host: string, backlog: number, callback: (error: Error | null) => void): void
export function listen(port: number, host: string, callback: (error: Error | null) => void): void
export function listen(options: { port: number; host?: string }, callback?: (error: Error | null) => void): void

export interface Registry {
  (name: string): number
  [name: string]: unknown
}

export interface Plain {
  a: string
  b?: number
}

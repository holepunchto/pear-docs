// A protocol interface keyed by symbols the module exports, plus a well-known symbol.
declare const handle: unique symbol
declare const accept: unique symbol

export interface Protocol {
  readonly [handle]: unknown
  [accept]?(): void
  [Symbol.iterator](): Iterator<string>
  size: number
}

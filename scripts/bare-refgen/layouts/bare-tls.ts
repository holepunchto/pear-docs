// scripts/bare-refgen/layouts/bare-tls.ts
// Editorial layout for bare-tls: param/throws prose grounded in the upstream
// README (main branch, pre-marker prose) and index.js/net.js/lib/errors.js.
// Option defaults quoted from the README's `options = { ... }` block; throw
// conditions read from their sites in the TLSSocket constructor.

import type { Layout } from '../layout';

// NOTE re the regression audit: `TLSSocketOptions.host`/`.ca`/`.alpnProtocols`
// already carry the old page's exact SNI/CA/ALPN prose via real .d.ts TSDoc —
// no layout override needed. The TLS server's method surface
// (listen/address/close/ref/unref) is a genuine upstream `.d.ts` gap:
// `TLSNetServer extends EventEmitter<TLSNetServerEvents>` and declares only
// `readonly listening: boolean` itself — none of those methods are typed
// anywhere in the published package (confirmed via `npm pack bare-tls`), so
// there is no member here to attach a description to.

const layout: Layout = {
  groups: [],
  seeAlso: [
    "Without a `ca` option, peer certificates are verified against the Mozilla root certificates built into the addon, taken from curl's CA bundle: `cacert-2026-11-05.pem` as of v3.2.1, and `cacert-2026-10-20.pem` in v3.2.0.",
  ],
  params: {
    TLSSocket: {
      socket: 'The duplex stream to wrap; it handles transport while the TLS socket handles encryption and decryption.',
      opts: 'Options; `rejectUnauthorized`, `eagerOpen`, and `allowHalfOpen` default to `true`, `readBufferSize` to `65536`, and `ca` to the bundled Mozilla root certificates.',
    },
    createServer: {
      opts: 'Options applied to each incoming socket; the same as `TLSSocket` except `eagerOpen`, plus any options supported by `bare-net`. From v4.0.0 it can be left out, so that `createServer(onsecureconnection)` takes the defaults.',
      onsecureconnection: "Called on each `'secureConnection'` event.",
    },
    createConnection: {
      opts: "Options passed to both the underlying TCP socket and `TLSSocket`; `port` is required and `host` defaults to `'localhost'`.",
      onconnect: "Called once the TLS handshake has completed (the socket's `'secureConnect'` event). Before v3.2.0, it was called when the TCP connection opened, before the handshake.",
    },
    'errors.from': {
      err: 'The error to convert.',
    },
    'TLSError.from': {
      err: 'The error to convert.',
    },
  },
  throws: {
    TLSSocket: [
      '`TypeError` — `host` is missing for a client socket while `rejectUnauthorized` is `true`.',
      '`RangeError` — an ALPN protocol name is empty or longer than 255 bytes.',
      '`TypeError` — `host` is set for a client socket, ends in a numeric label, and is not a canonical dotted-decimal IPv4 address, such as `127.1` or `0x7f.0.0.1`. Added in v3.2.0.',
      '`TypeError` — `host` contains a NUL character. Added in v4.1.2.',
    ],
  },
  introNotes: [
    "Built on [BoringSSL](https://boringssl.googlesource.com/boringssl/). Bundles Mozilla's root certificates, so certificate verification works out of the box without passing a `ca` option.",
  ],
  extraSections: [
    {
      heading: 'Aliases',
      body: "### `connect`\n\n```ts\nconnect(opts: TLSSocketOptions & { port: number; host?: string }, onconnect?: () => void): TLSSocket\nconnect(port: number, host?: string, onconnect?: () => void): TLSSocket\n```\n\nAlias of [`createConnection()`](#createconnection), for Node.js compatibility.",
    },
  ],
};

export default layout;

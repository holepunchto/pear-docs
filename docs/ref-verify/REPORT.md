# Reference verification report

Commit `61513317`, 129 page(s), 148 finding(s).

Verdicts: `fail` has a P0–P2 finding; `review` has only P3 items that a person must judge; `pending` was not run or has no verifier yet; `–` does not apply to the page class.

## Verdicts by level

| Level | pass | fail | review | skip | pending |
| --- | --- | --- | --- | --- | --- |
| L0 | 129 | 0 | 0 | 0 | 0 |
| L1 | 78 | 29 | 9 | 8 | 0 |
| L2 | 78 | 13 | 6 | 6 | 26 |
| L3 | 0 | 0 | 0 | 0 | 103 |
| L4 | 0 | 0 | 0 | 1 | 123 |
| L5 | 0 | 0 | 0 | 0 | 30 |

## P0 (0)

None.

## P1 (2)

| Page | Level | Rule | Finding |
| --- | --- | --- | --- |
| p2p/reference/building-blocks/hyperdb | L1 | version-drift | hyperdb 6.11.2, npm latest 7.0.0: major bump 6.x -> 7.x: mint a versioned page, do not just bump the pin |
| p2p/reference/tools/hyperbeam | L1 | version-drift | hyperbeam 3.1.0, npm latest 4.0.1: major bump 3.x -> 4.x: mint a versioned page, do not just bump the pin |

## P2 (104)

| Page | Level | Rule | Finding |
| --- | --- | --- | --- |
| bare/reference/bare/embedder-context | L1 | version-drift | bare 1.38.0, npm latest 1.40.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/bare-apk | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/modules/bare-channel | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/modules/bare-encoding | L1 | version-drift | bare-encoding 1.0.3, npm latest 1.1.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/bare-file-logger | L2 | dependency-drift | matches its committed model, but regenerating at the pin now differs: 6 line(s) only on the page "Alias for `append('debug', ...data)`." "Alias for `append('info', ...data)`." "Alias for `append('warn', ...data)`."; 12 only in the regeneration "Logs `data` at debug level." "Logs `data` at info level." "Logs `data` at warn level." |
| bare/reference/bare/modules/bare-form-data | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/modules/bare-https | L2 | dependency-drift | matches its committed model, but regenerating at the pin now differs: 0 line(s) only on the page ; 4 only in the regeneration "#### `negotiatedGroup: string \| null`" "The key exchange group agreed in the handshake, for example `X25519MLKEM768`, or `null` if no group was agreed." |
| bare/reference/bare/modules/bare-mime | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/modules/bare-module-lexer | L1 | version-drift | bare-module-lexer 1.7.1, npm latest 1.8.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/bare-module-traverse | L1 | version-drift | bare-module-traverse 2.8.0, npm latest 2.9.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/bare-pack | L1 | version-drift | bare-pack 3.2.0, npm latest 3.4.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/bare-pack | L2 | dependency-drift | matches its committed model, but regenerating at the pin now differs: 0 line(s) only on the page ; 1 only in the regeneration "  typeFor?: (url: URL) => number \| undefined" |
| bare/reference/bare/modules/bare-sdl | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/modules/bare-stow | L1 | version-drift | bare-stow 0.3.9, npm latest 0.4.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/bare-stow | L2 | dependency-drift | matches its committed model, but regenerating at the pin now differs: 0 line(s) only on the page ; 2 only in the regeneration "  typeFor?: (url: URL) => number \| undefined" "  typeFor?: (url: URL) => number \| undefined" |
| bare/reference/bare/modules/bare-string-decoder | L1 | version-drift | bare-string-decoder 1.0.1, npm latest 1.1.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/bare-union-bundle | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/modules/bare-url | L1 | version-drift | bare-url 2.5.8, npm latest 2.7.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/modules/ble-swarm | L1 | version-drift | ble-swarm 2.4.0, npm latest 2.5.0: minor bump: re-audit defaults, signatures and new API surface |
| bare/reference/bare/native-hosts/kotlin | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/native-hosts/python | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| bare/reference/bare/native-hosts/swift | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:234) has `bootstraps`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:246) has `ackable`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:254) has `indexedLength`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:262) has `flushing`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:271) has `getSystemKey`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:280) has `getIndexedInfo`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:305) has `export`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:316) has `hintWakeup`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:489) has `setLocal`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:518) has `setWakeup`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:660) has `getBootRecord`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:674) has `flush`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:679) has `advance`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:684) has `recouple`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:851) has `getLastError`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:948) has `isFastForwarding`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:1098) has `decodeValue`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:1102) has `encodeValue`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:1106) has `getLocalKey`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:1252) has `getWriterEncryption`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:1394) has `repair`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:1398) has `forceFastForward`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-member | autobase@7.28.2 (index.js:2015) has `waitForWritable`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-event | autobase@7.28.2 (index.js:486) has event `rotate-local-writer`, which the page never names |
| p2p/reference/building-blocks/autobase | L2 | undocumented-event | autobase@7.28.2 (index.js:1707) has event `reboot`, which the page never names |
| p2p/reference/building-blocks/autobee | L1 | version-drift | autobee 2.15.0, npm latest 2.16.0: minor bump: re-audit defaults, signatures and new API surface |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:208) has `appending`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:218) has `committing`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:227) has `activeWriters`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:235) has `busy`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:257) has `isLocalTrusted`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:320) has `getExternalWriters`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:329) has `getWriterViews`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:398) has `getViewEncryption`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:498) has `openViewAt`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:506) has `openView`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:511) has `openCore`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:653) has `bumpSoon`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:689) has `getLastError`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:1133) has `readOplog`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:1478) has `prepareBatch`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-member | autobee@2.15.0 (index.js:1894) has `replay`, which the page never names |
| p2p/reference/building-blocks/autobee | L2 | undocumented-event | autobee@2.15.0 (index.js:1275) has event `anchor`, which the page never names |
| p2p/reference/building-blocks/hyperbee | L2 | undocumented-member | hyperbee@2.27.3 (index.js:503) has `createRangeIterator`, which the page never names |
| p2p/reference/building-blocks/hyperbee | L2 | undocumented-member | hyperbee@2.27.3 (index.js:711) has `clearUnlinked`, which the page never names |
| p2p/reference/building-blocks/hypercore | L1 | version-drift | hypercore 11.40.4, npm latest 11.41.0: minor bump: re-audit defaults, signatures and new API surface |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:215) has `clearRequests`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:219) has `destroyRequests`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:225) has `treeHashFromStorage`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:680) has `contiguousByteLength`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:701) has `globalCache`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:733) has `transferSession`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:1119) has `undownload`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:1205) has `missingNodes`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:1222) has `applyProof`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:1234) has `generateRemoteProofForTreeNode`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:1243) has `recoverFromRemoteProof`, which the page never names |
| p2p/reference/building-blocks/hypercore | L2 | undocumented-member | hypercore@11.40.4 (index.js:1269) has `recoverTreeNodeFromPeers`, which the page never names |
| p2p/reference/building-blocks/hyperdb | L2 | undocumented-member | hyperdb@6.11.2 (index.js:360) has `traceable`, which the page never names |
| p2p/reference/building-blocks/hyperdb | L2 | undocumented-member | hyperdb@6.11.2 (index.js:369) has `autoClose`, which the page never names |
| p2p/reference/building-blocks/hyperdht | L2 | undocumented-member | hyperdht@6.37.0 (index.js:145) has `validateLocalAddresses`, which the page never names |
| p2p/reference/building-blocks/hyperdht | L2 | undocumented-member | hyperdht@6.37.0 (index.js:207) has `lookupAndUnannounce`, which the page never names |
| p2p/reference/building-blocks/hyperdht | L2 | undocumented-member | hyperdht@6.37.0 (index.js:408) has `onrequest`, which the page never names |
| p2p/reference/building-blocks/hyperdht | L2 | undocumented-member | hyperdht@6.37.0 (index.js:472) has `connectRawStream`, which the page never names |
| p2p/reference/building-blocks/hyperdht | L2 | undocumented-member | hyperdht@6.37.0 (index.js:480) has `createRawStream`, which the page never names |
| p2p/reference/building-blocks/hyperdht | L2 | undocumented-member | hyperdht@6.37.0 (index.js:536) has `register`, which the page never names |
| p2p/reference/building-blocks/hyperdrive | L2 | undocumented-member | hyperdrive@13.3.4 (index.js:60) has `getContentKey`, which the page never names |
| p2p/reference/building-blocks/hyperdrive | L2 | undocumented-member | hyperdrive@13.3.4 (index.js:72) has `getContentManifest`, which the page never names |
| p2p/reference/building-blocks/hyperdrive | L2 | undocumented-member | hyperdrive@13.3.4 (index.js:179) has `setActive`, which the page never names |
| p2p/reference/building-blocks/hyperdrive | L2 | undocumented-member | hyperdrive@13.3.4 (index.js:310) has `closeMonitors`, which the page never names |
| p2p/reference/building-blocks/hyperdrive | L2 | undocumented-member | hyperdrive@13.3.4 (index.js:326) has `putEntry`, which the page never names |
| p2p/reference/building-blocks/hyperdrive | L2 | undocumented-member | hyperdrive@13.3.4 (index.js:672) has `normalizePath`, which the page never names |
| p2p/reference/building-blocks/hyperdrive | L2 | undocumented-event | hyperdrive@13.3.4 (index.js:246) has event `content-key`, which the page never names |
| p2p/reference/building-blocks/hyperswarm | L2 | undocumented-member | hyperswarm@4.17.2 (index.js:586) has `clear`, which the page never names |
| p2p/reference/helpers/blind-peer | L1 | version-drift | blind-peer 3.20.1, npm latest 3.21.0: minor bump: re-audit defaults, signatures and new API surface |
| p2p/reference/helpers/protomux | L2 | undocumented-member | protomux@3.13.1 (index.js:845) has `destroy`, which the page never names |
| p2p/reference/tools/hypertele | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| pear/reference/ci-and-release/desktop-release-npm-scripts | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| pear/reference/ci-and-release/github-actions | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| pear/reference/ci-and-release/pear-ci-action | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| pear/reference/pear/mobile-boot-control | L1 | unpinned | no upstreamVersion frontmatter and no versioned [src] links |
| pear/reference/pear/mobile | L1 | version-drift | pear-mobile 4.3.0, npm latest 4.4.0: minor bump: re-audit defaults, signatures and new API surface |

## P3 (42)

| Page | Level | Rule | Finding |
| --- | --- | --- | --- |
| bare/reference/bare/modules/bare-bluetooth-android | L1 | version-drift | bare-bluetooth-android 0.11.9, npm latest 0.11.10: patch bump: bump the pin; recheck [src] lines if they moved |
| bare/reference/bare/modules/bare-bluetooth-apple | L1 | version-drift | bare-bluetooth-apple 0.8.2, npm latest 0.8.3: patch bump: bump the pin; recheck [src] lines if they moved |
| bare/reference/bare/modules/bare-bluetooth-linux | L1 | version-drift | bare-bluetooth-linux 0.9.2, npm latest 0.9.3: patch bump: bump the pin; recheck [src] lines if they moved |
| bare/reference/bare/modules/bare-bluetooth | L1 | version-drift | bare-bluetooth 0.6.5, npm latest 0.6.8: patch bump: bump the pin; recheck [src] lines if they moved |
| bare/reference/bare/modules/bare-events | L1 | version-drift | bare-events 2.10.2, npm latest 2.10.3: patch bump: bump the pin; recheck [src] lines if they moved |
| bare/reference/bare/modules/bare-timers | L1 | version-drift | bare-timers 3.2.4, npm latest 3.2.5: patch bump: bump the pin; recheck [src] lines if they moved |
| bare/reference/bare/modules/bare-type-stripper | L1 | version-drift | bare-type-stripper 0.1.7, npm latest 0.1.8: patch bump: bump the pin; recheck [src] lines if they moved |
| bare/reference/bare/modules/bare-wasm-abi | L2 | unresolved-member | `instantiate` appears in bare-wasm-abi@0.1.2 but no declaration of it was found |
| p2p/reference/building-blocks/autobase | L2 | unresolved-event | no literal emit of `unwritable` found in autobase@7.28.2 |
| p2p/reference/building-blocks/autobase | L2 | unresolved-event | no literal emit of `writable` found in autobase@7.28.2 |
| p2p/reference/building-blocks/autobee | L2 | unresolved-member | `ready` appears in autobee@2.15.0 but no declaration of it was found |
| p2p/reference/building-blocks/autobee | L2 | unresolved-event | no literal emit of `unwritable` found in autobee@2.15.0 |
| p2p/reference/building-blocks/autobee | L2 | unresolved-event | no literal emit of `writable` found in autobee@2.15.0 |
| p2p/reference/building-blocks/autobee | L2 | default-unconfirmed | line 106 says `optimistic` defaults to `true`; autobee@2.15.0 applies `false` |
| p2p/reference/building-blocks/hypercore | L2 | unresolved-event | no literal emit of `peer-add` found in hypercore@11.40.4 |
| p2p/reference/building-blocks/hypercore | L2 | unresolved-event | no literal emit of `peer-remove` found in hypercore@11.40.4 |
| p2p/reference/building-blocks/hypercore | L2 | default-unconfirmed | line 85 says `storage` defaults to `undefined`; hypercore@11.40.4 applies `null` |
| p2p/reference/building-blocks/hypercore | L2 | default-unconfirmed | line 145 says `signature` defaults to `undefined`; hypercore@11.40.4 applies `null`, `'ed25519'` |
| p2p/reference/building-blocks/hypercore | L2 | default-unconfirmed | line 187 says `maxLength` defaults to `undefined`; hypercore@11.40.4 applies `-1` |
| p2p/reference/building-blocks/hypercore | L2 | default-unconfirmed | line 1410 says `storage` defaults to `false`; hypercore@11.40.4 applies `null` |
| p2p/reference/building-blocks/hyperdb | L2 | unresolved-member | `js` appears in hyperdb@6.11.2 but no declaration of it was found |
| p2p/reference/building-blocks/hyperdb | L2 | unresolved-member | `json` appears in hyperdb@6.11.2 but no declaration of it was found |
| p2p/reference/building-blocks/hyperdht | L2 | unresolved-member | `bootstrapper` appears in hyperdht@6.37.0 but no declaration of it was found |
| p2p/reference/building-blocks/hyperdht | L2 | default-unconfirmed | line 401 says `connectionKeepAlive` defaults to `5000`; hyperdht@6.37.0 applies `0` |
| p2p/reference/building-blocks/hyperdrive | L2 | unresolved-member | `close` appears in hyperdrive@13.3.4 but no declaration of it was found |
| p2p/reference/building-blocks/hyperdrive | L2 | unresolved-member | `ready` appears in hyperdrive@13.3.4 but no declaration of it was found |
| p2p/reference/helpers/blind-peer | L2 | unresolved-member | `close` appears in blind-peer@3.20.1 but no declaration of it was found |
| p2p/reference/helpers/blind-peer | L2 | unresolved-member | `ready` appears in blind-peer@3.20.1 but no declaration of it was found |
| p2p/reference/helpers/corestore | L2 | unresolved-member | `closed` appears in corestore@7.16.1 but no declaration of it was found |
| p2p/reference/helpers/corestore | L2 | unresolved-member | `ready` appears in corestore@7.16.1 but no declaration of it was found |
| p2p/reference/helpers/corestore | L2 | unresolved-option | `since` is in the README of corestore@7.16.1 but not in its code |
| p2p/reference/helpers/hrpc | L2 | nothing-parsed | no members, events or options were recognised on the page, so nothing was compared |
| p2p/reference/helpers/hyperschema | L2 | unresolved-member | `encode` appears in hyperschema@1.26.2 but no declaration of it was found |
| p2p/reference/helpers/hyperschema | L2 | unresolved-member | `getEncoding` appears in hyperschema@1.26.2 but no declaration of it was found |
| p2p/reference/helpers/hyperschema | L2 | unresolved-member | `getEnum` appears in hyperschema@1.26.2 but no declaration of it was found |
| p2p/reference/helpers/hyperschema | L2 | unresolved-member | `getStruct` appears in hyperschema@1.26.2 but no declaration of it was found |
| p2p/reference/helpers/hyperschema | L2 | unresolved-member | `setVersion` appears in hyperschema@1.26.2 but no declaration of it was found |
| p2p/reference/helpers/localdrive | L1 | version-drift | localdrive 2.2.1, npm latest 2.2.2: patch bump: bump the pin; recheck [src] lines if they moved |
| p2p/reference/helpers/protomux | L2 | unresolved-member | `for` appears in protomux@3.13.1 but no declaration of it was found |
| p2p/reference/helpers/secretstream | L2 | unresolved-member | `end` appears in @hyperswarm/secret-stream@6.9.2 but no declaration of it was found |
| p2p/reference/helpers/secretstream | L2 | unresolved-member | `write` appears in @hyperswarm/secret-stream@6.9.2 but no declaration of it was found |
| p2p/reference/tools/drives | L1 | version-drift | drives 3.1.0, npm latest 3.1.1: patch bump: bump the pin; recheck [src] lines if they moved |

## Page matrix

| Page | Class | L0 | L1 | L2 | L3 | L4 | L5 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| bare/reference/bare/bare-kit | D | pass | skip | pending | – | pending | – |
| bare/reference/bare/cli | D | pass | skip | pending | – | pending | – |
| bare/reference/bare/embedder-context | D | pass | **fail** | pending | – | pending | – |
| bare/reference/bare/modules/bare-abort-controller | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-abort | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-addon-resolve | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-ansi-escapes | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-apk | C | pass | **fail** | skip | pending | pending | – |
| bare/reference/bare/modules/bare-assert | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-atomics | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-bluetooth-android | A | pass | review | pass | pending | pending | – |
| bare/reference/bare/modules/bare-bluetooth-apple | A | pass | review | pass | pending | pending | – |
| bare/reference/bare/modules/bare-bluetooth-linux | A | pass | review | pass | pending | pending | – |
| bare/reference/bare/modules/bare-bluetooth | A | pass | review | pass | pending | pending | – |
| bare/reference/bare/modules/bare-broadcast-channel | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-buffer | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-bundle-id | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-bundle | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-channel | C | pass | **fail** | skip | pending | pending | – |
| bare/reference/bare/modules/bare-collabora | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-console | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-crypto | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-dgram | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-directory | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-dns | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-encoding | A | pass | **fail** | pass | pending | pending | – |
| bare/reference/bare/modules/bare-env | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-events | A | pass | review | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-fetch | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-file-logger | A | pass | pass | **fail** | pending | pending | – |
| bare/reference/bare/modules/bare-form-data | C | pass | **fail** | skip | pending | pending | – |
| bare/reference/bare/modules/bare-format | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-fs | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-hrtime | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-http1 | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-https | A | pass | pass | **fail** | pending | pending | – |
| bare/reference/bare/modules/bare-inspect | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-inspector | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-ipc | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-logger | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-make | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-mdns-discovery | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-mime | C | pass | **fail** | skip | pending | pending | – |
| bare/reference/bare/modules/bare-module-lexer | A | pass | **fail** | pass | pending | pending | – |
| bare/reference/bare/modules/bare-module-resolve | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-module-traverse | A | pass | **fail** | pass | pending | pending | – |
| bare/reference/bare/modules/bare-module | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-net | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-os | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-pack | A | pass | **fail** | **fail** | pending | pending | – |
| bare/reference/bare/modules/bare-path | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-pipe | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-posix | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-process | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-prom-client | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-querystring | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-readline | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-realm | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-rpc | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-sdl | C | pass | **fail** | skip | pending | pending | – |
| bare/reference/bare/modules/bare-semver | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-sidecar | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-signals | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-sqlite-vector | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-sqlite | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-stdio | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-stow | A | pass | **fail** | **fail** | pending | pending | – |
| bare/reference/bare/modules/bare-stream | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-string-decoder | A | pass | **fail** | pass | pending | pending | – |
| bare/reference/bare/modules/bare-structured-clone | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-subprocess | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-system-logger | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-tcp | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-timers | A | pass | review | pass | pending | pending | – |
| bare/reference/bare/modules/bare-tls | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-tty | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-type-stripper | A | pass | review | pass | pending | pending | – |
| bare/reference/bare/modules/bare-type | A | pass | pass | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-union-bundle | C | pass | **fail** | skip | pending | pending | – |
| bare/reference/bare/modules/bare-url | A | pass | **fail** | pass | pending | pending | pending |
| bare/reference/bare/modules/bare-vm | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-wasi | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-wasm-abi | A | pass | pass | review | pending | pending | – |
| bare/reference/bare/modules/bare-wasm | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-ws | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/bare-zlib | A | pass | pass | pass | pending | pending | – |
| bare/reference/bare/modules/ble-swarm | A | pass | **fail** | pass | pending | pending | – |
| bare/reference/bare/modules/index | H | pass | – | pass | – | – | – |
| bare/reference/bare/native-hosts/kotlin | E | pass | **fail** | pending | – | pending | – |
| bare/reference/bare/native-hosts/python | E | pass | **fail** | pending | – | pending | – |
| bare/reference/bare/native-hosts/swift | E | pass | **fail** | pending | – | pending | – |
| bare/reference/bare/runtime | D | pass | skip | pending | pending | pending | – |
| bare/reference/index | H | pass | – | pending | – | – | – |
| bare/reference/native-addon-prebuilds | D | pass | skip | pending | – | pending | – |
| p2p/reference/building-blocks/autobase | B | pass | pass | **fail** | pending | pending | pending |
| p2p/reference/building-blocks/autobee | B | pass | **fail** | **fail** | pending | pending | pending |
| p2p/reference/building-blocks/hyperbee | B | pass | pass | **fail** | pending | pending | pending |
| p2p/reference/building-blocks/hypercore | B | pass | **fail** | **fail** | pending | pending | pending |
| p2p/reference/building-blocks/hyperdb | B | pass | **fail** | **fail** | pending | pending | pending |
| p2p/reference/building-blocks/hyperdht | B | pass | pass | **fail** | pending | pending | pending |
| p2p/reference/building-blocks/hyperdrive | B | pass | pass | **fail** | pending | pending | pending |
| p2p/reference/building-blocks/hyperswarm | B | pass | pass | **fail** | pending | pending | pending |
| p2p/reference/helpers/blind-peer | B | pass | **fail** | review | pending | pending | pending |
| p2p/reference/helpers/blind-peering | B | pass | pass | pass | pending | pending | pending |
| p2p/reference/helpers/compact-encoding | B | pass | pass | pass | pending | pending | pending |
| p2p/reference/helpers/corestore | B | pass | pass | review | pending | pending | pending |
| p2p/reference/helpers/hrpc | B | pass | pass | review | pending | pending | pending |
| p2p/reference/helpers/hyperschema | B | pass | pass | review | pending | pending | pending |
| p2p/reference/helpers/localdrive | B | pass | review | pass | pending | pending | pending |
| p2p/reference/helpers/mirrordrive | B | pass | pass | pass | pending | pending | pending |
| p2p/reference/helpers/protomux | B | pass | pass | **fail** | pending | pending | pending |
| p2p/reference/helpers/secretstream | B | pass | pass | review | pending | pending | pending |
| p2p/reference/index | H | pass | – | pending | – | – | – |
| p2p/reference/tools/drives | F | pass | review | pending | – | pending | – |
| p2p/reference/tools/hyperbeam | F | pass | **fail** | pending | – | pending | – |
| p2p/reference/tools/hypershell | F | pass | pass | pending | – | pending | – |
| p2p/reference/tools/hyperssh | F | pass | pass | pending | – | pending | – |
| p2p/reference/tools/hypertele | F | pass | **fail** | pending | – | pending | – |
| pear/reference/ci-and-release/desktop-release-npm-scripts | G | pass | **fail** | pending | – | pending | – |
| pear/reference/ci-and-release/github-actions | G | pass | **fail** | pending | – | pending | – |
| pear/reference/ci-and-release/pear-ci-action | G | pass | **fail** | pending | – | pending | – |
| pear/reference/index | H | pass | – | pending | – | – | – |
| pear/reference/modules/pear-modules | H | pass | – | pending | – | – | – |
| pear/reference/pear/api | G | pass | skip | pending | – | skip | – |
| pear/reference/pear/cli | F | pass | skip | pending | – | pending | – |
| pear/reference/pear/configuration | G | pass | skip | pending | – | pending | – |
| pear/reference/pear/mobile-boot-control | G | pass | **fail** | pending | – | pending | – |
| pear/reference/pear/mobile | G | pass | **fail** | pending | – | pending | – |
| pear/reference/pear/runtime | G | pass | skip | pending | – | pending | – |

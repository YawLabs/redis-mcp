# Changelog

## [Unreleased]

## [0.6.4] — 2026-12-23

### Changed
- **The oam floor is now 0.29.0** (`OAM_MIN` in `bin/redis-mcp.mjs`), the latest
  oam release; the README's floor claims and the launcher tests follow. 0.29.0
  changes no runtime behavior: the v0.28.0..v0.29.0 diff is conformance-harness
  only (`xtask/` -- the #546 watchdog-probe distinction and two HTTP/2 GOAWAY
  cases), with every `crates/` runtime file byte-identical between the tags
  (measured on the local oam checkout), so nothing in the launcher calls
  anything new. Verified on the installed oam 0.29.0 (`oam --version` ->
  "oam 0.29.0") hosted as `oam run dist/index.js`: a full MCP handshake listing
  all 7 tools, typecheck clean, suite green. 0.28.0 and older are now below the
  floor and passed over.
- **The Yaw MCP floor is now 1.2.13** (`YAW_MCP_MIN` in
  `scripts/check-yaw-mcp-floor.mjs`, and the README's "Tested with" line).
  1.2.13 still pins `@yawlabs/mcp-compliance` `0.21.5` exactly, so the
  devDependency and `YAW_MCP_COMPLIANCE_RANGE` are unchanged. 1.2.13's changes
  are the gateway's own oam floor moving to 0.29.0 plus re-measured 0.29.0
  notes: nothing in the server-repo contract changes. Release tooling and docs
  only.

## [0.6.3] — 2026-12-21

### Changed
- **The oam floor moves from 0.27.0 to 0.28.0, so the `redis-mcp` launcher no longer serves on an older oam** (`OAM_MIN` is `[0, 28, 0]`; the README's floor claims and the launcher tests follow). What 0.28.0 changes is runtime and package-manager work outside this server's path: `process.execArgv` includes the eval flag and its source token, `process._eval` carries the eval source, `fork()` strips the inherited eval pair, `Hash#update` on a detached or out-of-bounds view hashes empty, `child_process` reads `windowsVerbatimArguments` once per call, writing through `fs.open` / `openSync` drops the resolver's realpath and package-scope memos, the bytecode-cache sweep keeps the newest-written blob even over the cap and removes a cap-evicted blob's `.seedrej` tombstone, the HTTP pool's idle reaper checks live origins in O(1) (`HashSet` instead of a `Vec` scan per proven origin), `oam update` skips missing optional peers, `oam install` skips and prunes `extraneous: true` lockfile entries, an `OAM_TRUST_FILE` naming a missing file reports `OAM-PKG0007`, and `OAM_STRICT_SCRIPTS` no longer fails a completed `oam remove`; the hostable node-flag tables are byte-identical to 0.27.0. Nothing here uses those surfaces, so no server code changed. Verified on the installed `oam 0.28.0`: `oam run dist/index.js` completed the MCP handshake listing all 7 tools (`redis_scan`, `redis_key_info`, `redis_get`, `redis_command`, `redis_health`, `redis_slowlog`, `redis_advisor`). Under `REDIS_MCP_RUNTIME=auto` a below-floor oam still falls back to Node; under `REDIS_MCP_RUNTIME=oam` it exits with an error naming the floor. Run `oam self-update`.
- **The Yaw MCP floor moves from 1.2.11 to 1.2.12** (`YAW_MCP_MIN`, the README's "Tested with Yaw MCP 1.2.12 or newer"). 1.2.12 still pins `@yawlabs/mcp-compliance` 0.21.5 exactly, so the devDependency and `YAW_MCP_COMPLIANCE_RANGE` are unchanged. 1.2.12's changes are the gateway's own: a `yaw-mcp logs --follow` rotation-gap fix and its oam floor moving to 0.28.0. Release tooling and docs only.
- TypeScript stays `^7.1.2` (7.1.2 installed, unchanged in `package.json` and the lockfile); `tsc --noEmit` is clean and the full suite passes on it, 0.28.0's floor bump included.

## [0.6.2] — 2026-12-21

### Changed
- **The oam floor moves from 0.25.0 to 0.27.0, so the `redis-mcp` launcher no longer runs the server on an older oam**, 0.25.0 and 0.26.x included (`OAM_MIN` is `[0, 27, 0]`; README and the launcher tests follow). What 0.27.0 changes is outside this launcher's path: per-invocation lifecycle-script trust for `oam install`, new hostable node flags (`--enable-source-maps`, `--process-timeout`, `--pending-deprecation`), `process.execArgv` in argv order, `child.unref()`/`ref()`, POSIX `detached` setsid, `windowsVerbatimArguments` on non-shell Windows spawns, a capped bytecode cache, and cheaper `Hash#update` / `new URL()` / resolver lookups. Verified on the installed oam 0.27.0 (aarch64-pc-windows-msvc): `oam run dist/index.js` completed the MCP handshake listing all 7 tools, and `oam check` left the working directory clean. Under `REDIS_MCP_RUNTIME=auto` a below-floor oam falls back to Node; under `REDIS_MCP_RUNTIME=oam` it exits with an error naming the floor. Run `oam self-update`.
- **The Yaw MCP floor moves from 1.2.10 to 1.2.11** (`YAW_MCP_MIN`, the README's "Tested with Yaw MCP 1.2.11 or newer"). 1.2.11 still pins `@yawlabs/mcp-compliance` 0.21.5 exactly, so the devDependency and `YAW_MCP_COMPLIANCE_RANGE` are unchanged. 1.2.11's changes are the gateway's own oam launch surface (its oam floor to 0.27.0, `--pending-deprecation` / `--process-timeout` hostable flags, the Windows `npx` rewrite gated on the host oam version): nothing server-side changes. All 7 tools still carry accurate `readOnlyHint` / `destructiveHint` as recorded at 1.2.10.
- **TypeScript 7.1.2** (devDependency `^6.0.3` -> `^7.1.2`): `tsc --noEmit` clean and the full suite passes unchanged.

## [0.6.1] — 2026-12-16

### Changed
- `release.sh` passes the token to `mcp-publisher login github` in the `MCP_GITHUB_TOKEN` environment variable instead of on the command line (`-token`), so the PAT no longer appears in the process list during the login. Both logins, the first one and the session refresh between publish retries, use it. Release tooling only.
- **The oam floor moves from 0.22.0 to 0.25.0, so the `redis-mcp` launcher no longer runs the server on an older oam**, 0.23.0 and 0.24.0 included. 0.25.0 is the latest oam release, and the one this server is now verified on. oam 0.25.0 is a package-manager release: its changes sit in the `oam add`/`install`/`update`/`remove` commands and the `.npmrc` handling, none of which this server calls, so the `oam run` / `oam compile` / `oam check` paths are unchanged and nothing in the server needed updating for it. Verified on the installed `oam 0.25.0` through the launcher against the local RESP stub: a full MCP handshake listing all 7 tools, `redis_command PING` answering `PONG`, with the startup banner reading `on oam 0.25.0`, in-process under `oam run`, through discovery, and under `REDIS_MCP_SANDBOX=1`; the suite's `rediss://` cases also ran under the real oam 0.25.0. `@yawlabs/mcp-compliance` 0.21.5 grades the launcher A (99%) on Node and on oam 0.25.0. **If the launcher finds only an oam older than 0.25.0, it falls back to Node under the default `REDIS_MCP_RUNTIME=auto`, and exits with an error under `REDIS_MCP_RUNTIME=oam`.** Run `oam self-update`, or set `REDIS_MCP_RUNTIME=node` to make the choice explicit.
- The Yaw MCP floor moves to 1.2.10 (`YAW_MCP_MIN`, the README's "Yaw MCP 1.2.10 or newer"), and the `@yawlabs/mcp-compliance` devDependency moves from `^0.20.4` to an exact `0.21.5`, the grader @yawlabs/mcp 1.2.10 pins. Yaw MCP 1.2.8 reads tool annotations for its policy tiers (`readOnly: true` refuses any tool whose `readOnlyHint` is not exactly true; `confirmDestructive` prompts on `destructiveHint: true`); all 7 tools here already carry `readOnlyHint` and `destructiveHint`, with `redis_command` the one write (`readOnlyHint: false`, `destructiveHint: true`) and the other 6 read-only, so nothing in the server needed changing for 1.2.10. Release tooling and docs only.
- The release pre-flight checks the Yaw MCP floor: `scripts/check-yaw-mcp-floor.mjs` (`npm run check:yaw-mcp-floor`) fails on drift between `YAW_MCP_MIN` 1.2.10, the README's "Yaw MCP 1.2.10 or newer" and the `@yawlabs/mcp-compliance` devDependency (`0.21.5`, the version Yaw MCP 1.2.10 pins), and warns without failing when a newer @yawlabs/mcp is published. Release tooling and docs only.

## [0.6.0] — 2026-11-29

### Added
- **`redis_command` recognises field- and member-level TTL commands.** The hash-field TTL readers `HTTL`, `HPTTL`, `HEXPIRETIME` and `HPEXPIRETIME` (Redis 7.4+, Valkey 9.0+), the set-member TTL readers `STTL`, `SPTTL`, `SEXPIRETIME` and `SPEXPIRETIME` and `BITRANGEINTARRAY` (Redis 8.12) run without `ALLOW_WRITES`; until now the fail-closed gate refused them as unknown. Their setters - `HEXPIRE`, `HPEXPIRE`, `HEXPIREAT`, `HPEXPIREAT`, `HPERSIST`, the 8.0 `HGETDEL` / `HGETEX` / `HSETEX`, and 8.12's `SEXPIRE`, `SPEXPIRE`, `SEXPIREAT`, `SPEXPIREAT` and `SPERSIST` - are now known writes, allowed only with `ALLOW_WRITES=1` like `EXPIRE` and `HSET`. Each is classified from the `command_flags` in redis/redis's `src/commands/*.json` at 8.12.0.

### Changed
- **The oam floor moves from 0.20.2 to 0.22.0, so the `redis-mcp` launcher no longer runs the server on an older oam**, 0.21.0 and 0.21.1 included. 0.22.0 is the latest oam release, the one Yaw MCP 1.1.18 requires, and the one this server is now verified on. It was verified on the installed aarch64-pc-windows-msvc `oam 0.22.0` through the launcher with `REDIS_MCP_RUNTIME=oam` and `OAM_BIN` pointing at it, against the local RESP stub: a full MCP handshake listing all 7 tools, `redis_command PING` answering `PONG` and `redis_health` answering, with the startup banner reading `on oam 0.22.0`. The same run under `REDIS_MCP_SANDBOX=1` gives the same answers. The suite's `rediss://` cases also ran under the real oam 0.22.0: `oam run` on the launcher, discovery, the sandbox, an IPv6 literal, a private CA named by `NODE_EXTRA_CA_CERTS`, reconnecting after a drop and a stalled handshake. `@yawlabs/mcp-compliance` 0.20.4 grades the launcher A on Node and on oam 0.22.0. **If the launcher finds only an oam older than 0.22.0, it falls back to Node under the default `REDIS_MCP_RUNTIME=auto`, and exits with an error under `REDIS_MCP_RUNTIME=oam`.** Run `oam self-update`, or set `REDIS_MCP_RUNTIME=node` to make the choice explicit.
- The Yaw MCP floor moves to 1.1.18 (`YAW_MCP_MIN`, the README's "Yaw MCP 1.1.18 or newer"); the `@yawlabs/mcp-compliance` devDependency stays `^0.20.4`, the range 1.1.18 still pins. Release tooling and docs only.
- The bundled ioredis moves to 5.11.1, a patch release; it is bundled into `dist/index.js`, so it reaches the shipped server. Development-only: @biomejs/biome 2.6.9 (`biome.json` migrated to its schema), @types/node 25.9.12.
- The release pre-flight checks the Yaw MCP floor: `scripts/check-yaw-mcp-floor.mjs` (`npm run check:yaw-mcp-floor`) fails on drift between `YAW_MCP_MIN` 1.1.18, the README's "Yaw MCP 1.1.18 or newer" and the `@yawlabs/mcp-compliance` devDependency (`^0.20.4`, the range Yaw MCP 1.1.18 pins), and warns without failing when a newer @yawlabs/mcp is published. Release tooling and docs only.

### Fixed
- **`REDIS_MCP_SANDBOX=1` pins a protocol-relative `REDIS_URL` (`//cache:6379/2`) to its TCP host and port.** ioredis 5.11.1, the version this release bundles, reads such a URL as `redis://` plus it, where 5.11.0 read it as a unix socket path; the launcher still mirrored 5.11.0, so it would have granted `--allow-net=//cache:6379/2` and the sandbox would have refused the server's connection. The launcher test that checks each grant against a real ioredis client's resolved options now carries protocol-relative URLs, and caught it.

## [0.5.8] — 2026-11-15

### Changed
- **The oam floor moves from 0.19.5 to 0.20.2, so the `redis-mcp` launcher no longer runs the server on an older oam**, 0.19.5, 0.20.0 and 0.20.1 included. 0.20.2 is the latest oam release, the one Yaw MCP 1.1.13 requires, and the one this server is now verified on. It was verified on the installed aarch64-pc-windows-msvc `oam 0.20.2` through the launcher with `REDIS_MCP_RUNTIME=oam` and `OAM_BIN` pointing at it, against the local RESP stub: a full MCP handshake listing all 7 tools, `redis_command PING` answering `PONG` and `redis_health` answering, with the startup banner reading `on oam 0.20.2`. The same run under `REDIS_MCP_SANDBOX=1` gives the same answers. The suite's `rediss://` cases also ran under the real oam 0.20.2: `oam run` on the launcher, discovery, the sandbox, an IPv6 literal, a private CA named by `NODE_EXTRA_CA_CERTS`, reconnecting after a drop and a stalled handshake. `@yawlabs/mcp-compliance` 0.20.4 grades the launcher A on Node and on oam 0.20.2. **If the launcher finds only an oam older than 0.20.2, it falls back to Node under the default `REDIS_MCP_RUNTIME=auto`, and exits with an error under `REDIS_MCP_RUNTIME=oam`.** Run `oam self-update`, or set `REDIS_MCP_RUNTIME=node` to make the choice explicit.
- The development-only `@modelcontextprotocol/sdk` range moves to `^1.32.2`, the range Yaw MCP 1.1.13 pins. It does not ship in the package.

## [0.5.7] — 2026-11-11

### Changed
- **The oam floor moves from 0.19.1 to 0.19.5, so the `redis-mcp` launcher no longer runs the server on an older oam**, 0.19.4 included. 0.19.5 is the latest oam release, and the one this server is now verified on. It was verified on the installed aarch64-pc-windows-msvc `oam 0.19.5` through the launcher with `REDIS_MCP_RUNTIME=oam` and `OAM_BIN` pointing at it, against the local RESP stub: a full MCP handshake listing all 7 tools, `redis_command PING` answering `PONG` and `redis_health` answering, with the startup banner reading `on oam 0.19.5`. The same run under `REDIS_MCP_SANDBOX=1` gives the same answers. The suite's `rediss://` cases also ran under the real oam 0.19.5: the sandbox, an IPv6 literal, a private CA named by `NODE_EXTRA_CA_CERTS`, reconnecting after a drop and a stalled handshake. **If the launcher finds only an oam older than 0.19.5, it falls back to Node under the default `REDIS_MCP_RUNTIME=auto`, and exits with an error under `REDIS_MCP_RUNTIME=oam`.** Run `oam self-update`, or set `REDIS_MCP_RUNTIME=node` to make the choice explicit.

### Security
- **The bundled zod moves to 4.6.7**, which fixes GHSA-mrhx-c7xc-m3w5: validating an oversized constrained collection could exhaust memory. zod is bundled into `dist/index.js`, so this is the one change in this release that reaches the shipped server.
- Development-only dependencies are bumped past their advisories: undici 8.12.4, fast-uri 3.1.9, hono 4.13.18, @hono/node-server 2.1.7, plus body-parser, qs and ip-address. None of them ships in the package.

## [0.5.6] — 2026-10-30

### Changed
- **The oam floor moves from 0.18.0 to 0.19.1, so the `redis-mcp` launcher no longer runs the server on an older oam**, 0.19.0 included. This server is verified on one oam release at a time, and 0.19.1 is the latest. It is verified on the installed aarch64-pc-windows-msvc `oam 0.19.1` through the launcher with `REDIS_MCP_RUNTIME=oam` and `OAM_BIN` pointing at it, against the local RESP stub: a full MCP handshake listing all 7 tools, `redis_command PING` answering `PONG` and `redis_health` answering, with the startup banner reading `on oam 0.19.1`; the same run under `REDIS_MCP_SANDBOX=1` answers the same. The suite's `rediss://` cases under a real oam ran on it too. 0.19.1 is also the oam where a repeated `--allow-net` adds its grant instead of replacing the earlier one; the launcher passes exactly one, and its test now says why a second would widen the grant either way. **If the launcher finds only an oam older than 0.19.1, it falls back to Node under the default `REDIS_MCP_RUNTIME=auto`, and exits with an error under `REDIS_MCP_RUNTIME=oam`**, naming the version it found and the floor. Run `oam self-update`, or set `REDIS_MCP_RUNTIME=node` to make the choice explicit.
- **`REDIS_MCP_SANDBOX` accepts `1` or `true` in any case, with surrounding whitespace trimmed**, and any other non-empty value prints one stderr warning that the server runs without `--permission`. It used to take only an exact `1`, so `true`, or the `1 ` that cmd.exe's `set REDIS_MCP_SANDBOX=1 && ...` leaves, ran the server unsandboxed without a word.
- `ALLOW_WRITES` is trimmed before it is read, so `1 ` enables writes as `1` does. It is otherwise unchanged: exactly `1` or `true`, and anything else keeps the server read-only.

### Fixed
- `scripts/check-oam-floor.mjs` runs when it is invoked through a junctioned or symlinked path. It decided it was the main module by comparing `resolve(process.argv[1])` with its own URL, which Node realpaths while leaving `argv[1]` as typed, so from a linked checkout the check never ran and exited 0 in silence. Both sides are now realpath'd, and a test runs it through a junction. Release tooling only.
- The CHANGELOG's [0.5.5] section no longer carries the merge-conflict markers it was committed with; the [0.5.4] maintenance entry keeps its own heading below it.

## [0.5.5] — 2026-10-11

### Added
- **The server now sends MCP `instructions`: a short, plain-ASCII routing note** (read-only unless `ALLOW_WRITES=1`, start with `redis_health`, enumerate with `redis_scan` and its cursor rather than `KEYS`, `redis_key_info` before `redis_get` on a key of unknown size, `redis_advisor` for "what should I worry about"). Yaw MCP shows an upstream's instructions once per session in its activate/dispatch reply; until now that block was empty. A test holds it under yaw-mcp's 2000-byte ceiling, to ASCII, and to the real tool list.
- **The README tells a Yaw MCP user how to set `REDIS_URL`**: `yaw-mcp set redis env.REDIS_URL --secret` stores it in the vault in one step, and a changed value takes effect after `mcp_connect_deactivate redis`. Yaw MCP does not prompt for it, because `REDIS_URL` is not a credential-shaped name.
- `release.sh` grades the server with `@yawlabs/mcp-compliance` (pinned `^0.20.4`, the line yaw-mcp grades with) under `REDIS_MCP_RUNTIME=node` and again under oam, against a local RESP stub, and stops below grade A or on a required-test failure; a leg that could not run is a warning, never a silent pass (`REDIS_MCP_SKIP_COMPLIANCE=1` skips it deliberately). It also runs `scripts/check-oam-floor.mjs` (ported from aws-mcp): every `npm test` checks that `OAM_MIN`, the README and the launcher test agree on the floor, and the release fails when oam has published a release newer than the floor (`REDIS_MCP_ALLOW_STALE_OAM=1` to release anyway). Before step 4's commit and tag it checks `server.json` against the MCP Registry's limits (description 1-100 code points, the `io.github.YawLabs/redis-mcp` name, the npm identifier and stdio transport), which the registry would otherwise refuse only after the npm publish. Release tooling only.

### Changed
- **`REDIS_MCP_SANDBOX=1` with a unix socket `REDIS_URL` now pins the grant to that socket.** oam 0.18.0 is the first oam that dials a unix socket, and under `--permission` it needs an `--allow-net` entry that is exactly the socket path plus `--allow-fs-read` and `--allow-fs-write` for it. The launcher used to pass a bare `--allow-net` with no filesystem grant and say the network was "left open", while oam refused the dial. An absolute path is now pinned as `--allow-net=<path>` plus read and write on that one path; a relative path, one ending in `/`, or one with a comma cannot be granted, and the launcher now says the sandbox will refuse it instead of claiming the network is open. oam's changelog calls the Unix side of pipes untested off Windows so far, and this grant follows oam's documented rule; it has not been measured end to end on Linux or macOS.
- **The update remedy for an oam that works but is too old is now `oam self-update`**, oam's native, signature-verified updater, in every launcher message -- the fallback note and the old-oam-host handoff used to say "update oam from https://oamjs.org" while the no-Node handoff already said `oam self-update`. Under `REDIS_MCP_RUNTIME=oam`, the exit message now names one remedy per cause it saw (self-update an outdated oam, check one that would not run, fix a missing `OAM_BIN`) and points at oamjs.org only when no oam was found -- and not on linux-arm64, which oam publishes no build for. The server's own TLS-on-old-oam error names `oam self-update` too.
- `redis_get` puts `length` / `field_count` / `cardinality` and `truncated` before the value in every branch. A host that caps a tool result keeps its head -- Yaw MCP keeps the first 100,000 bytes by default, below the 256 KiB `REDIS_MAX_VALUE_BYTES` default -- so a cut used to take exactly the fields that said the value was cut. The values are unchanged; only the key order of the JSON differs.
- On Windows, the `REDIS_URL is not set` hint now says to put `REDIS_URL` in the env block of the MCP client config that launches the server, instead of naming `.mcp.json`, which contradicted the `bundles.json` pointer Yaw MCP appends to the same error.
- The launcher searches `OAM_INSTALL_DIR` first when it is set (oam's installer and `oam self-update` install there), so an oam in a custom directory that is not on `PATH` is found.
- A child the launcher starts from an oam host gets `NODE_OPTIONS` with any inherited `--permission` / `--allow-*` removed. oam 0.18.0 appends its permission flags to every child's `NODE_OPTIONS`, so a Node handoff or a fresh oam would otherwise inherit a sandbox nobody configured for this server; `REDIS_MCP_SANDBOX`'s own flags travel on the spawned oam's command line and are unaffected. On a Node host `NODE_OPTIONS` is passed untouched.

### Fixed
- `scripts/update-manifests.mjs` escapes every value it writes into a Ruby string in the Homebrew formula (CodeQL js/incomplete-sanitization). The `desc` line escaped `"` but not `\`, so a description holding `\"` came out as `\\"`, an escaped backslash and then a closing quote, and it left `#{...}` alone, which Ruby runs as code when brew loads the formula. A new `rubyString()` escapes the backslash first, then `"`, a `#` that starts interpolation (`#{`, `#@`, `#$`; a plain `#` is left as written), CR and LF, and is applied to the description, homepage, version, license, URLs, hashes and command name; a command that does not make a valid Ruby class name is refused. For the current package.json the generated formula and Scoop manifest are byte-identical to before. Release tooling only; the server itself is unchanged.

## [0.5.4] — 2026-10-11

### Changed
- Maintenance release; no changes since v0.5.3.

## [0.5.3] — 2026-10-06

### Security
- **The bundled MCP SDK moves from 1.30.0 to 1.32.1** (GHSA-6qxp-vccf-f47h, high: the SDK's OAuth client could send credentials to an authorization server chosen by the MCP server). esbuild bundles the SDK into `dist/index.js`, so this ships in the package, and the dependency floor is now `^1.32.1`. Its `fast-uri`, also bundled through ajv, moves from 3.1.7 to 3.1.8 (GHSA-hrr3-gc8f-f4qj). Development-scope only, since the bundle is stdio-only and never imports the SDK's express transport: `proxy-addr` 2.0.8 (GHSA-jqcg-44mw-7w3h) and `ip-address` 10.7.3 (GHSA-j6r3-76f7-8jcv, GHSA-h3mg-xc3c-68pw). `npm audit` reports 0 vulnerabilities.

### Changed
- **The oam floor moves from 0.15.3 to 0.18.0, so the `redis-mcp` launcher no longer runs the server on an older oam.** This server is verified on one oam release at a time, and the floor keeps the launcher off anything older than that release. 0.18.0 is verified on the published aarch64-pc-windows-msvc binary, checksum matched against the release SHA256SUMS, through the launcher with `OAM_BIN` pointing at it and no other oam reachable: a full MCP handshake listing all 7 tools (the same 7 as on Node), and `redis_command PING` answering `PONG` over `rediss://` against a self-signed fixture trusted only through `NODE_EXTRA_CA_CERTS`, with the startup banner reading `on oam 0.18.0`. The same run under `REDIS_MCP_SANDBOX=1 REDIS_MCP_RUNTIME=oam` answers the same, inside a sandbox whose net grant is pinned to the fixture's host and port. The README's oam-specific claims were re-measured on it: the full `rediss://` suite under a real oam (the `oam run` host path, default discovery, the sandbox, an IPv6 literal, a dropped connection, a private CA, a stalled handshake) passes, and `--allow-net=::1:6391` admits `::1` port 6391 while denying port 63910 and the bracketed `[::1]:6391` form, as on 0.15.3. One thing changed underneath: oam 0.18.0 refuses an out-of-range port as Node does -- port 70000 throws `ERR_SOCKET_BAD_PORT` and a TLS port 0 fails with `EADDRNOTAVAIL` -- where 0.17.0 (like 0.15.2 and 0.15.3) clamped them, dialling 65535 and 443; the launcher already leaves the grant open for such a port, so nothing here changes. `OAM_TLS_MIN`, the oam below which a host that runs `dist/index.js` directly is refused TLS, stays at 0.15.3, the release that fixed oam's TLS socket: it is no longer tied to the launcher's floor, only kept at or below it. **If the launcher finds only an oam from 0.15.3 to 0.17.x, it now falls back to Node under the default `REDIS_MCP_RUNTIME=auto`, and exits with an error under `REDIS_MCP_RUNTIME=oam`** -- it says so on stderr, naming the version it found and the floor (measured with oam 0.17.0: `is oam 0.17.0, older than 0.18.0; using Node instead`). On Node every tool answers the same; what is lost is `REDIS_MCP_SANDBOX=1`, which needs a fresh oam at the floor, so under `auto` the server then runs without `--permission` and says so. A client that runs `oam run /path/to/redis-mcp/dist/index.js` directly bypasses the launcher and keeps the oam it names. Run `oam self-update`, or set `REDIS_MCP_RUNTIME=node` to make the choice explicit.
- `release.sh` waits up to 600 s, not 300, for npm to serve a new version before the MCP Registry step, and polls npm up to 120 times 5 s apart in its final check, not five times. `scripts/post-publish-smoke.sh` tries its `npm pack` of the new version up to 60 times, 10 s apart, instead of once. On 2026-09-29 the @yawlabs/fetch-mcp 0.8.2 release spent 295 s of its 300 s gate waiting for npm to serve the new version, and `npx` needed 313 s, 24 of its 30 attempts, to install @yawlabs/lemonsqueezy-mcp 1.0.1. Release tooling only; the server itself is unchanged.
- `release.sh` runs every mcp-publisher call to the MCP Registry, each login and each publish attempt, under coreutils `timeout` (`MCP_PUBLISH_TIMEOUT_S`, default 90 s) where one (or Homebrew's `gtimeout`) is on PATH -- without one the call runs unbounded, and a warning says so -- because mcp-publisher waits for the registry's answer with no limit of its own and a registry that never answered would have hung the release. A publish attempt that gets no answer is retried on the same 30, 60 and 90 s clock as the registry's own 429-504: one the limit stopped, which used to hang the step, and one whose connection failed or dropped (the client's `error sending request` or `error reading response`), which used to fail it at once. A login the limit stopped says the registry did not answer; one that failed any other way says how to read mcp-publisher's output (a 401 is the registry refusing the token exchange; a 429, a 5xx or a connection error is the registry or the network) instead of naming token scopes, which never fail a login: the registry reads the org role at login and refuses only at publish. A publish refused with a 403 says what the io.github.YawLabs namespace takes: a YawLabs org Owner whose token can read org roles. Release tooling only; the server itself is unchanged.

## [0.5.2] — 2026-09-29

### Documentation
- **The README's Add to Yaw MCP button now sits directly under the title, and the follow badge links to @YawLabs.** The one-click install button and its one-line caption moved up from further down the page, so they are the first thing under the name on npm and GitHub, and the X badge at the bottom points at [@YawLabs](https://x.com/YawLabs) instead of @TokenLimitNews. npm shows the README from the published package, which is why it takes a release to carry this there; the package's code is unchanged from 0.5.1.

## [0.5.1] — 2026-09-15

### Changed
- **The MCP SDK devDependency moves from `^1.29.0` to `^1.30.0`, and `npm audit` goes from 7 findings (3 high, 2 moderate, 2 low) to 0.** All but one advisory arrived transitively through the SDK, and the refreshed lockfile moves each package past its first patched version: `fast-uri` 3.1.2 to 3.1.7, `hono` 4.12.23 to 4.13.7, `@hono/node-server` 1.19.14 to 2.1.1, `ip-address` 10.2.0 to 10.7.0, `qs` 6.15.2 to 6.16.0 and `body-parser` 2.2.2 to 2.3.0; the one exception, `esbuild`, is a direct devDependency with its own low-severity advisory (arbitrary file read from its dev server on Windows, which this repo never starts) and goes 0.28.0 to 0.28.2. Of these only `fast-uri` (via the SDK's `ajv` validator) is inlined into the published `dist/index.js` — `src/index.ts` imports only `McpServer` and the stdio transport, so esbuild tree-shakes out the SDK's HTTP stack (`hono`, `@hono/node-server`, `express`, `ip-address`, `qs`, `body-parser`), and `esbuild` itself is the build tool. Every release through 0.5.0 carried `fast-uri` 3.1.2 in its bundle, inside the advised range of all six of its high-severity advisories (host confusion and SSRF through URI parsing). Practical exposure was low — `ajv` uses `fast-uri` only to resolve `$id`/`$ref` in the server's own zod-generated schemas and never loads a remote schema — but the package declares no runtime dependencies, so a fresh `npx` install cannot pick up the fix on its own; only a rebuilt release replaces the inlined copy.

## [0.5.0] — 2026-09-15

### Changed
- **The launcher uses oam 0.15.3 or newer, and the server no longer carries its own TLS socket shim.** oam 0.15.3 is the first release whose `tls.TLSSocket` has the `net.Socket` members ioredis needs and closes itself when the server hangs up ([YawLabs/oam#132](https://github.com/YawLabs/oam/issues/132)), which is what the shim added in 0.4.1 supplied, and it reads `NODE_EXTRA_CA_CERTS` ([YawLabs/oam#136](https://github.com/YawLabs/oam/issues/136)). `rediss://` connections are now plain ioredis on either runtime. Verified end to end on the published 0.15.3 — the server answers `PING` over `rediss://` on the `oam run` host path, in the default discovery path, inside the sandbox, over IPv6, after the server drops the connection, and gives up on a stalled handshake at the connect timeout. With only an older oam available, the launcher runs the server on Node instead: in its own process under `npx`, or handed off to Node on `PATH` from an old `oam run` host, which exits when there is no Node on `PATH`, as does `REDIS_MCP_RUNTIME=oam`. A `REDIS_MCP_SANDBOX=1` setup that relied on oam 0.15.2 therefore runs unsandboxed on Node until oam is updated, unless `REDIS_MCP_RUNTIME=oam` is also set; the launcher now says so (see Fixed).
- **Running `dist/index.js` directly under oam now needs oam 0.15.3 for TLS.** That path skips the launcher and its version floor, and it was the one place the shim still engaged. On an older oam the server now refuses a TLS connection before dialling it: every tool call returns an error naming the version to update to, and the same line is written to stderr at startup, where the shim's removal would otherwise have crashed the process on the first `rediss://` tool call.

### Fixed
- **`REDIS_MCP_SANDBOX=1` now applies under `oam run` even when that oam cannot be found by discovery.** A host that bundles its own oam and runs the launcher with it keeps that binary out of the install locations and off `PATH`, so the launcher found no oam to spawn and served in-process, unsandboxed. It now relaunches the oam it is running on with `--permission`. A usable `OAM_BIN` still wins, and the host binary is relaunched only when it answers `--version` as that same oam.
- **Launcher fallbacks say when the sandbox was not applied, and never promise a fallback that does not happen.** Every fallback that runs the server under `REDIS_MCP_SANDBOX=1` now says `without --permission` on stderr — including the one with nothing else to report, which used to be silent, and the handoff to Node from an old oam host, on the line that names the Node. A note that passed over a working oam that is only too old says to update it. A host oam below the floor hands off in a single message written once the launcher knows whether Node is on `PATH`, instead of first announcing "using Node instead" and then exiting because there was none. With no Node there, the error no longer mentions the sandbox, and `REDIS_MCP_RUNTIME=node` on a current oam says it found no Node instead of printing `redis-mcp: , and no Node was found on PATH` and telling you to update an oam that is already up to date.
- **Deleting a test file no longer leaves it running.** `npm run build` compiled into `dist/` without clearing it, so the output of a deleted or renamed source file stayed behind, and `npm test` kept running compiled tests whose source was gone. The build now empties `dist/` first.

### Documentation
- **A private CA is now documented through `NODE_EXTRA_CA_CERTS` on both runtimes.** The README recommends trusting the provider's CA over disabling verification, quotes the certificate errors Node and oam actually print, says `REDIS_TLS_REJECT_UNAUTHORIZED=false` skips the hostname check as well as the chain, and no longer says `NODE_EXTRA_CA_CERTS` works only on Node. Tests verify the fixture's certificate through that variable alone, with verification on, on Node, under `oam run` and inside the sandbox, each against a control that fails on the certificate without it.

## [0.4.2] — 2026-09-14

### Fixed
- **`REDIS_MCP_SANDBOX=1` no longer denies every connection for an IPv6 literal `REDIS_URL`.** The launcher built the network grant from WHATWG `URL#hostname`, which keeps the brackets on an IPv6 address, so `redis://[::1]:6391` became `--allow-net=[::1]:6391`. oam matches a socket grant as a whole string against the bare `host:port` it is checking — `::1:6391`, the address ioredis actually dials — so the grant never matched and every tool call came back `Access to this API has been restricted` ([#14](https://github.com/YawLabs/redis-mcp/issues/14)). The host and port are now resolved the way ioredis resolves them: brackets off the URL's host, a scheme-less DSN such as `127.0.0.1:6379` read as if it began with `redis://` (it used to leave the network open), a bare port number read as that port on `localhost` — with the whitespace or sign ioredis tolerates — a `host` or `port` in the query string used when the URL itself names none (`redis://127.0.0.1?port=6391` used to be granted port 6379, which oam denied), a URL with no host read as `localhost`, and the port read with `parseInt`, so `06391` is `6391`. A test compares the grant with the host and port a real ioredis client resolves, defaults included, across 29 shapes, and checks that every shape ioredis dials as a unix socket gets no pinned grant. Measured on oam 0.15.2: `--allow-net=::1:6391` admits `::1` port 6391 and still denies port 63910. When `REDIS_URL` names no single TCP endpoint the grant can spell — a unix socket path, including a `path` in the query string; a URL that does not parse; an empty host; a host containing a comma, which oam would split into a grant for every port on the first host; or a port outside 1-65535, which Node refuses and oam 0.15.2 clamps (`70000` dials `65535`) — the launcher now says on stderr that the sandbox is leaving network access open, instead of opening it silently; a blank `REDIS_URL` stays quiet, since the server reports that itself. The note never repeats `REDIS_URL`, which can carry a password. The README's `REDIS_MCP_SANDBOX` row drops the "use a hostname" caveat and says the launcher reports an open grant.

## [0.4.1] — 2026-09-14

### Changed
- npm and MCP Registry listing metadata: bugs URL, core keywords, and server.json title/repository/websiteUrl
- `release.sh` writes a `## [x.y.z]` changelog entry for every release — promoting `[Unreleased]` when it has content, otherwise generating one from the commit subjects since the previous tag — keeps the Keep-a-Changelog link references current when the file has them, and takes the GitHub release notes from that entry instead of from `git log` subjects. Before this, the script never touched `CHANGELOG.md` at all: `[Unreleased]` was promoted by hand when someone remembered and not otherwise (0.4.0 below is backfilled), and every GitHub release page showed raw commit subjects.

### Fixed
- **`rediss://` no longer crashes the server under oam.** oam's `tls.TLSSocket` does not extend `net.Socket`, so it has no `setNoDelay`, `setKeepAlive` or `setTimeout` ([YawLabs/oam#132](https://github.com/YawLabs/oam/issues/132)). ioredis calls all three on every connection it opens with this server's options, and the first, `stream.setNoDelay(true)`, threw from a connect callback — an uncaught `TypeError` that killed the process on the first tool call. With the default `REDIS_MCP_RUNTIME=auto` and an oam 0.15.2+ installed, that was every `rediss://` user. The client now opens its sockets through a connector that feature-detects each missing member and supplies it: chainable no-ops for the first two, matching oam's own `net.Socket`, and a real timer for `setTimeout`, so the connect timeout still fires. Two more gaps, not in oam#132 as filed, get the same treatment. The socket has no `connecting` flag, without which ioredis wrote before the handshake and oam answered `TLSSocket: not connected`; the shim supplies one that clears on `secureConnect`. And the socket never closes itself after the server hangs up — it emits `end` and then nothing — so a managed Redis dropping an idle connection would have left the client `ready` on a dead socket, every later command timing out and no reconnect ever attempted; the shim destroys it on `end`, as Node does, and ioredis reconnects. Nothing is keyed on the runtime: a Node socket has everything and is left alone, member by member, so an oam that has these members — oam's main branch does since [YawLabs/oam#141](https://github.com/YawLabs/oam/pull/141), after 0.15.2 — turns the shim off without a change here. The first shimmed socket is noted once on stderr.
- **The startup banner names the runtime** (`... ready (7 tools, read-only) on oam 0.15.2`), since the launcher can end up on oam or Node and which one is serving is the first question when something runtime-specific goes wrong.
- **A numeric env value between `0` and `1` no longer disables the cap it was meant to set.** `REDIS_MAX_VALUE_BYTES`, `REDIS_MAX_KEYS` and `REDIS_SCAN_COUNT` rejected only values at or below `0` and then floored, so `0.5` passed the check and became `0`. A value cap of `0` sent `GETRANGE key 0 -1`, which Redis reads as the whole string, returned it whole and reported `truncated: true`. A key cap of `0` sent `LRANGE key 0 -1` and `ZRANGE key 0 -1` from `redis_get` — the whole list or zset, with `truncated: false` — and made every scan return no keys, flagged `truncated` with a live cursor when the keyspace took more than one `SCAN` page and `truncated: false` when it did not. A `COUNT` of `0` is rejected by Redis with a syntax error, so every `redis_advisor` call and every `redis_scan` call without its own `count` failed. All three now treat anything below `1` like the other invalid inputs and fall back to the default. The README rows for all three say so, and the `REDIS_MAX_VALUE_BYTES` row drops the "at least `1`" caveat.

### Documentation
- **The README no longer says TLS needs Node.** The remaining oam gap is that it does not read `NODE_EXTRA_CA_CERTS` ([YawLabs/oam#136](https://github.com/YawLabs/oam/issues/136)), so a private CA under oam needs `REDIS_TLS_REJECT_UNAUTHORIZED=false` or `REDIS_MCP_RUNTIME=node`; the sandbox row no longer excludes `rediss://`.

## [0.4.0] — 2026-09-13

### Fixed
- **`npm run test:integration` fails when it finds no test files.** The test runner carried a carve-out that treated a zero-file `--integration` run as a successful no-op, left over from before any integration tests were committed — three are. A packaging or glob mistake that dropped every `dist/tools/*.integration.test.js` would have reported exit 0 with nothing run, exactly the shape [#7](https://github.com/YawLabs/redis-mcp/issues/7) describes. Finding no matching files is now an error that exits 1 in both modes, and the message says when the `--integration` filter was on. The header comment in `src/tools/integration-harness.ts`, which credited that no-op for the clean skip, now describes what actually happens: each suite skips itself at the `describe()` level through `skipReason()` when `REDIS_URL` is unset, so a run without one reports 3 suites and 0 tests.

### Changed
- **`release.sh` waits for npm to serve the new version before publishing to the MCP Registry.** `npm publish` returns once the registry accepts the tarball, but the version is not yet readable from npm's CDN-backed read path, and the MCP Registry validates by reading it — so the registry step could fail with `version '<x>' was not found (status: 404)` and need a second run (ssh-mcp 0.15.3 did; aws-mcp did on three consecutive releases). The script now polls the exact URL the registry's npm validator builds, `https://registry.npmjs.org/@yawlabs%2Fredis-mcp/<version>`, with `curl` rather than `npm view` (whose five-minute metadata cache can outlast the wait), and warns rather than fails at the 300s cap so `mcp-publisher` still reports its own precise error. `SKIP_NPM_WAIT=1` bypasses the wait and `NPM_WAIT_TIMEOUT_S` retunes it. Release tooling only; the published package is unchanged.

### Documentation
- README: the X follow badge moved from the top of the page to the bottom, so the description leads on npm and GitHub.

## [0.3.5] — 2026-09-13

### Fixed
- **Serving in-process on oam no longer reports a failure.** The built `dist/index.js` carried a top-level `await` — a dead branch of the version lookup, `true ? "0.3.4" : (await null).createRequire(...)`, that esbuild kept — and oam cannot `import()` a module with top-level await. So when the launcher fell back to serving in-process on an oam 0.15.2 host (`REDIS_MCP_SANDBOX=1` under `auto`, with no fresh oam to spawn), it printed `redis-mcp: fallback to Node failed (oam: dynamic import(...) of a module with top-level await is not supported yet)` and set exit code 1, even though the server went on to serve. The version lookup now uses a static import, and a test parses the built bundle and fails on any top-level `await`.

## [0.3.4] — 2026-09-13

### Fixed
- **The launcher always uses the newest oam, and the minimum is now the latest release, 0.15.2.** It used to take the *first* oam binary it found and only then check its version, so a stale copy in an earlier location hid a current one: with oam 0.9.0 in `~/.oam/bin` and 0.15.2 on `PATH`, it ran 0.9.0. Every oam binary it can see is now asked for its version, and the newest at or above 0.15.2 wins. The higher floor also means `REDIS_MCP_SANDBOX=1` only ever runs on an oam whose `--permission` covers all of `fs` and `child_process` and whose port grant is exact.
- **An oam host older than the floor no longer serves the server itself.** When a client ran `oam run bin/redis-mcp.mjs` with an old oam and no newer one was found, the server ran on that old oam. An old host now hands off, with piped stdio, to the newest usable oam, or to Node on `PATH`, or exits with an error when there is neither. Piping matters: oam before 0.9.0 did not honor `stdio: 'inherit'`, so an inherited handoff from such a host never completed the MCP handshake. Piping, signal forwarding and the exit mirror wait for the child's `spawn` event: a chosen oam that passes its version check but cannot be spawned still emits `close`, and exiting on it would kill the launcher in the middle of its fallback.
- **A bad `OAM_BIN` is reported instead of silently ignored.** A path that does not exist, an oam below the floor, or a binary that will not run is named on stderr, and discovery carries on instead of dropping straight to Node.
- **`REDIS_MCP_RUNTIME=node` now always means Node.** Launched under `oam run`, it hands off to Node on `PATH` rather than staying on oam.
- `REDIS_MCP_SANDBOX=1` still forces a fresh oam on a supported oam host. When no usable oam is found there under `auto`, the server still falls back in-process on the host oam, and a stderr note about what was passed over now says `serving in-process on this oam <version>, without --permission` rather than `using Node instead`.
- Each `oam --version` probe is bounded at 5s, so a wedged binary on `PATH` cannot hang the launch.

### Documentation
- **The README Configuration table now covers every variable the package reads.** `REDIS_MAX_VALUE_BYTES` (the 256 KiB `redis_get` string cap, clamped to 64 MB) and the launcher's `REDIS_MCP_RUNTIME`, `OAM_BIN` and `REDIS_MCP_SANDBOX` were missing. A new Runtime section explains the oam preference, the automatic fallback, the already-on-oam path, and when the sandbox silently does not apply.
- **The README warns that TLS needs Node for now.** Under oam a `rediss://` connection crashes the server on its first command (`stream.setNoDelay is not a function`), and oam does not read `NODE_EXTRA_CA_CERTS`, so with oam installed a TLS instance needs `REDIS_MCP_RUNTIME=node`.

## [0.3.3] — 2026-09-12

### Fixed
- **A launcher already running on oam no longer spawns a second, nested oam.** A host that resolves the `bin` and launches `oam run bin/redis-mcp.mjs` — Yaw MCP does — got one server for the price of two runtime boots, because the launcher discovered and spawned an oam without checking what it was already running on (measured on Windows as `oam.exe` with a nested `oam.exe` + `conhost.exe` underneath). When `process.versions.oam` clears the same 0.9.0 floor a discovered binary must, the server is now imported into the running process. `REDIS_MCP_SANDBOX=1` keeps the discovery path, because `--permission` and the `REDIS_URL`-pinned net grant only apply to a fresh oam — but discovery is not a guaranteed spawn: if it finds no usable oam, `REDIS_MCP_RUNTIME=auto` still falls back in-process *without* `--permission`. Set `REDIS_MCP_RUNTIME=oam` alongside it to make that a hard exit.

## [0.3.1] — 2026-08-23

### Fixed
- **The launcher no longer dies with a raw stack trace when `spawn` fails.** Node throws synchronously rather than emitting `error` for some unexecutable targets — notably a `.cmd`/`.bat` on Windows — and the `error` listener is registered *after* the `spawn` call, so it could never observe that throw. Both failure modes now route through one handler.
- **Windows `PATH` discovery accepts `oam.exe` only**, instead of walking every `PATHEXT` entry and returning an `oam.cmd` Node cannot execute. A skipped shim is still **named** in the diagnostic, so an npm-style install no longer reports as "no oam binary was found".
- **A failing in-process fallback no longer escapes as an unhandled rejection.** `void runInProcess()` discarded the promise, replacing the launcher's own diagnostic with a raw stack trace.
- **Diagnostics that precede `process.exit` are written synchronously.** stderr is async for TTYs and pipes on Windows, so the exit could truncate them. They route through one helper that also handles short writes and macOS `EAGAIN` on a non-blocking piped stderr.
- Removed a literal backspace byte (`U+0008`) from the runtime-discovery comment, which made git treat the file as binary so its diff could not be reviewed.
- **An oam that cannot be *run* is no longer reported as an *outdated* one.** The version probe returns null for several distinct causes — not executable, wrong architecture, a shim Node refuses, deleted since the stat, unparseable `--version` output — and every one produced "older than oam 0.9.0 … run `oam self-update`", pointing at the single cause it definitely was not. The two cases now carry separate wording and remedies, and the outdated message reports the version actually detected.
- **Windows: the launcher no longer hard-kills the server on the first Ctrl-C.** There are no POSIX signals on Windows — `child.kill(sig)` ignores the name and calls `TerminateProcess`, an immediate hard kill (verified: a child with a `SIGTERM` handler never runs it and dies with `code=null`). The launcher forwarded anyway, on the stated assumption that this was a "no-op on Windows", so it aborted the graceful shutdown the console's own Ctrl-C had just started and skipped the server's `process.on("exit")` cleanup. The console already delivers the event to the whole process group, so on Windows the launcher now forwards nothing.
- **A wedged server no longer leaves the launcher hanging.** Forwarding was gated on `child.killed`, which records only that `kill()` was *called* — never that the child is gone — so every signal after the first was swallowed and there was no escape hatch. Escalation is now armed by a timer on the first signal: one press is enough, and a child still alive after a 2s grace window is killed. Using a timer rather than counting signals also stops the ordinary supervisor sequence (`SIGINT` then `SIGTERM` milliseconds apart) from being misread as impatience.

## [0.2.0] — 2026-08-07

### Added
- Runtime launcher at `bin/redis-mcp.mjs`: the published `redis-mcp` command now prefers the [oam](https://oamjs.org) runtime and falls back to Node. `REDIS_MCP_RUNTIME` selects (`auto` / `oam` / `node`) and `OAM_BIN` overrides discovery. Both paths verified against the MCP surface — handshake plus all 7 tools — and behave identically. The fallback does **not** re-exec Node: npm has already started Node to run the launcher, so it is an in-process `import()` with no extra spawn.

### Changed
- `.gitignore` excludes `bin/*` rather than `bin/`, so the launcher can be re-included with a negation. A negation cannot undo a directory-level exclusion — that trap shipped a broken `bin` in postgres-mcp, where the launcher was untracked and absent from every fresh clone.
- `scripts/build-binary.mjs` pins the CLI source entry instead of deriving it from `bin`'s value, which would have resolved to `bin/redis-mcp.ts` once `bin` moved to the launcher — the breakage postgres-mcp shipped in its 0.9.0.

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres
to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - Unreleased

### Added

- `redis_advisor` thresholds (`usedPctWarn`, `forkUsecWarn`, `largeDatasetBytes`)
  are now tunable tool inputs (defaults unchanged). Keys missing a TTL are also
  inferred from the per-database `INFO` keyspace section, not just the sample.
- `redis_health` validates `DBSIZE` as a finite number; non-numeric results
  surface as `null` instead of `NaN`.
- Eager `validateConfig()` at startup: a missing `REDIS_URL` (with the Windows
  `.mcp.json` hint) is now logged and exits before the stdio transport starts.
- `redis_scan` response includes `maxIterations` and a more specific `_note`
  when the iteration cap trips (vs. the key cap).
- `redis_get` collection reads are now bounded: hash uses `HSCAN` and set uses
  `SSCAN` (never materializing a million-field hash in one shot), and all
  collection types report `truncated: total > returned`.

### Changed

- `redis_advisor` now routes its key-sampling SCAN through the shared
  `accumulateScan` loop (same as `redis_scan`); the response surfaces
  `scan_truncated`, `scan_iterations`, `scan_max_iterations`, and a
  `probe_failures` count so an agent can detect when probes errored wholesale
  (e.g. ACL blocking `MEMORY USAGE`) instead of trusting a `0% TTL` finding.
- Big-key findings sort by severity first, then memory/element count --
  critical findings no longer sink below a smaller key.
- `classifyCommand` for multi-word commands with no subcommand returns
  `kind: "incomplete"` (was `"unknown"`), making "verb is known, just give me
  a subcommand" distinguishable from "verb is rejected outright".
- `WAIT` removed from the read-only allowlist (it's a write side-effect).
- `retryStrategy` allows up to 3 reconnects with growing backoff (200/400/800ms)
  instead of 1 -- absorbs brief deploy blips without a process restart.
- `getCommandTimeoutMs` / `getConnectTimeoutMs` floor to integer ms;
  sub-ms values were below network noise and produced spurious timeouts.
- `formatRedisError` prefixes non-generic `err.name` (`ReplyError:`,
  `ConnectionError:`) so an agent can triage error class without parsing the
  message.
- Release script: `lint:fix` runs before `lint` on the plain (non-CI) path,
  matching the pre-commit checklist.

### Notes

- Env-var snapshot semantics: `REDIS_URL`, `REDIS_COMMAND_TIMEOUT_MS`,
  `REDIS_CONNECT_TIMEOUT_MS`, and `REDIS_TLS_REJECT_UNAUTHORIZED` are read
  ONCE at first tool call. Changing them at runtime (e.g. via `.mcp.json`)
  has no effect until the process restarts. `REDIS_MAX_KEYS`,
  `REDIS_SCAN_COUNT`, and `ALLOW_WRITES` are re-read per request and
  take effect immediately.

## [0.1.0] - Unreleased

Initial scaffold.

### Added

- Read-first Redis MCP server modeled on `@yawlabs/postgres-mcp`.
- Command safety gate (`classifyCommand`): a curated read-only allowlist that
  always runs, a curated write allowlist gated behind `ALLOW_WRITES=1`, and
  fail-closed rejection of everything else (including `EVAL`/`FUNCTION`/`SCRIPT`/
  `MULTI`/`MONITOR`/`SHUTDOWN`/`CLUSTER`, which stay blocked even with writes on).
  `KEYS` is explicitly rejected with a `SCAN` nudge.
- Tools:
  - `redis_scan` - cursor-based `SCAN` key enumeration (never `KEYS`), with
    glob `match`, value-`type` filter, resumable `cursor`, and a `REDIS_MAX_KEYS`
    cap plus an iteration cap.
  - `redis_key_info` - per-key type / TTL / encoding / memory footprint / idle
    time without reading the value.
  - `redis_get` - type-aware value read (string/hash/list/set/zset/stream),
    collection reads windowed by `limit`.
  - `redis_command` - gated single-command escape hatch.
  - `redis_health` - `INFO` + `DBSIZE` + `SLOWLOG` rollup.
  - `redis_slowlog` - recent slow commands.
  - `redis_advisor` - big keys, missing TTLs, eviction pressure, and
    fork-latency risk, each with severity + fix; keys SCAN-sampled.
- Unit tests for the pure logic: command allowlist enforcement, SCAN cursor
  paging, INFO/keyspace/SLOWLOG parsing, advisor heuristics, env-var config, and
  schema guards. No live Redis required.
- Single-file esbuild bundle for instant `npx` cold starts.

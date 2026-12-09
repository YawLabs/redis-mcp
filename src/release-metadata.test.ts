import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// Resolve via import.meta.url so this works regardless of process.cwd(). The
// file lives one level below the repo root in both layouts -- src/ under vitest,
// dist/ for the compiled node:test run -- so the same hop reaches the root.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(rel: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(repoRoot, rel), "utf-8")) as Record<string, unknown>;
}

// The source of one top-level shell function in release.sh, from its
// `name() {` line through the closing `}` at column 0.
function shellFunction(releaseSh: string, name: string): string {
  const start = releaseSh.indexOf(`\n${name}() {\n`);
  assert.ok(start !== -1, `release.sh: ${name}() not found`);
  const end = releaseSh.indexOf("\n}\n", start + 1);
  assert.ok(end !== -1, `release.sh: ${name}() has no closing brace`);
  return releaseSh.slice(start + 1, end + 3);
}

// Runs a bash script fed on stdin (no argv quoting to get wrong on Windows)
// and returns its stdout, or null when there is no bash to run it with.
function runBash(script: string): string | null {
  const r = spawnSync("bash", [], { input: script, encoding: "utf-8" });
  if (r.error && (r.error as NodeJS.ErrnoException).code === "ENOENT") return null;
  assert.equal(r.status, 0, `bash exited ${String(r.status)}: ${r.stderr}`);
  return r.stdout;
}

// Quotes a value for bash so it reaches the function verbatim: $'...' when it
// carries a CR or LF, plain single quotes otherwise.
function bashQuote(value: string): string {
  if (/[\r\n]/.test(value)) {
    return `$'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\r/g, "\\r").replace(/\n/g, "\\n")}'`;
  }
  return `'${value.replace(/'/g, "'\\''")}'`;
}

describe("release metadata", () => {
  // server.json is what the Official MCP Registry reads at publish time. It
  // carries the version twice (top-level + packages[].version) and release.sh
  // bumps it separately from package.json. Without this, an edit that updates
  // one but not the other ships a desynced registry entry -- and the failure
  // only surfaces to users, never to the release.
  //
  // Ported from tailscale-mcp, which was the only server that had it. It earned
  // its keep immediately: it caught a version skew during the 0.15.0 release
  // that every other repo would have published silently.
  it("server.json top-level version matches package.json", () => {
    const pkg = readJson("package.json");
    const server = readJson("server.json");
    assert.equal(
      server.version,
      pkg.version,
      `server.json version (${String(server.version)}) must match package.json version (${String(pkg.version)})`,
    );
  });

  it("server.json packages[].version all match package.json", () => {
    const pkg = readJson("package.json");
    const server = readJson("server.json");
    const packages = server.packages as Array<{ version: string; identifier?: string }> | undefined;
    assert.ok(Array.isArray(packages) && packages.length > 0, "server.json must declare at least one package");
    for (const entry of packages ?? []) {
      assert.equal(
        entry.version,
        pkg.version,
        `server.json packages entry (${entry.identifier ?? "<unnamed>"}) version (${entry.version}) must match package.json version (${String(pkg.version)})`,
      );
    }
  });

  it("mcpName in package.json matches server.json name", () => {
    // A different drift mode: the registry keys the package by `name`, the npm
    // consumer reads `mcpName`. Disagreement puts discovery and install on
    // different identifiers.
    const pkg = readJson("package.json");
    const server = readJson("server.json");
    // Both must be present, or the equality below passes vacuously when a
    // refactor drops both fields.
    assert.ok(
      typeof pkg.mcpName === "string" && (pkg.mcpName as string).length > 0,
      "package.json must declare a non-empty `mcpName`",
    );
    assert.ok(
      typeof server.name === "string" && (server.name as string).length > 0,
      "server.json must declare a non-empty `name`",
    );
    assert.equal(pkg.mcpName, server.name, "package.json mcpName must equal server.json name");
  });
});

describe("server.json against the MCP Registry's field limits", () => {
  // The registry checks these at publish (step 7 of release.sh), which runs
  // AFTER the irreversible npm publish in step 5: a violation leaves the
  // version live on npm with no registry entry until a re-run. The numbers come
  // from the 2025-12-11 schema server.json declares; lengths are CODE POINTS,
  // which is what JSON Schema maxLength counts. release.sh runs the same check
  // in step 3, before the bump commit and tag. Ported from yaw-mcp's release.sh
  // guard.
  const pkg = readJson("package.json");
  const server = readJson("server.json");

  it("has a 1-100 code point description", () => {
    const length = typeof server.description === "string" ? [...server.description].length : -1;
    assert.ok(
      length >= 1 && length <= 100,
      `server.json description is ${length} code points; the registry allows 1-100`,
    );
  });

  it("has the registry name this repo publishes under, in the registry's pattern", () => {
    assert.equal(server.name, "io.github.YawLabs/redis-mcp");
    assert.match(String(server.name), /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    const length = [...String(server.name)].length;
    assert.ok(length >= 3 && length <= 200, `name is ${length} code points; the registry allows 3-200`);
  });

  it("declares the npm package by its package.json name, over stdio", () => {
    const packages = server.packages as Array<{ identifier?: string; transport?: { type?: string } }>;
    assert.equal(packages[0]?.identifier, pkg.name);
    assert.equal(packages[0]?.transport?.type, "stdio");
  });
});

describe("release.sh MCP Registry calls", () => {
  const releaseSh = readFileSync(resolve(repoRoot, "release.sh"), "utf-8");

  // mcp-publisher waits for the registry's answer with no limit of its own, so
  // release.sh runs each call to it -- every login and every publish attempt --
  // through mcp_bounded, its time limit. A call added or edited without it
  // would hang the release on a registry that never answers.
  it("runs every mcp-publisher login and publish through mcp_bounded", () => {
    const calls = releaseSh
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("#") && /"\$MP" (login|publish)\b/.test(line));
    assert.ok(
      calls.filter((line) => line.includes('"$MP" login')).length >= 2,
      "release.sh: fewer than two mcp-publisher logins found -- has the call shape changed?",
    );
    assert.ok(
      calls.some((line) => line.includes('"$MP" publish')),
      "release.sh: no mcp-publisher publish found -- has the call shape changed?",
    );
    for (const line of calls) {
      assert.match(
        line,
        /mcp_bounded "\$MP" (login|publish)\b/,
        `release.sh runs mcp-publisher without its time limit: ${line.trim()}`,
      );
    }
  });

  // A first login the limit stopped is the registry not answering, not a bad
  // token: mcp_login_fail says so, where a bare fail would blame the token.
  it("fails a first login through mcp_login_fail", () => {
    assert.match(releaseSh, /^mcp_login_fail\(\) \{$/m);
    assert.match(releaseSh, /mcp_login_fail "mcp-publisher login failed/);
    assert.doesNotMatch(releaseSh, /\bfail "mcp-publisher login failed/);
    // The registry decides the namespace grant at login but refuses only at
    // publish, so a login failure that names a token scope blames something
    // that cannot cause it.
    assert.doesNotMatch(releaseSh, /mcp_login_fail "[^"]*read:org/);
  });

  // A proxy's refusal is matched right after the quoted URL, so a reason
  // phrase with a colon counts and a server's bytes echoed inside Go's quotes
  // do not; and a publish refused with a 403 gets its note, from a flag taken
  // before the publish log is removed.
  it("matches a proxy's refusal after the URL, and notes a 403 on publish", () => {
    assert.ok(releaseSh.includes('error sending request: [A-Z][a-z]+ "[^"]*": ('), "anchored proxy pattern");
    assert.match(releaseSh, /MCP_REFUSED_NAMESPACE=true; fi\n\s*rm -f "\$MCP_PUBLISH_LOG"/);
    assert.ok(releaseSh.includes("A 403 on publish is the registry refusing the io.github.YawLabs namespace"));
  });

  it("the MCP Registry token must be a classic PAT, checked in pre-flight and again at step 7", () => {
    // aws-mcp v2.7.6: `gh auth token` gave a gho_ token, the registry answered
    // 401 "This type of token is not accepted" -- after npm and the GitHub
    // release. The interactive device-flow login cannot publish an org
    // namespace (403), so a classic PAT in MCP_REGISTRY_TOKEN is the one route.
    const preflight = releaseSh.indexOf("if [ -f server.json ]; then\n  resolve_registry_auth\n");
    assert.ok(preflight >= 0, "pre-flight no longer resolves the registry credential");
    assert.ok(releaseSh.indexOf("resolve_registry_auth() {") < preflight, "called before it is defined");
    assert.ok(preflight < releaseSh.indexOf('step 1 "Lint"'), "resolved after step 1");
    assert.match(releaseSh, /if ! registry_token_accepted "\$MCP_REGISTRY_LOGIN_TOKEN"; then/);
    assert.match(releaseSh, /^ {2}\[\[ "\$1" =~ \^ghp_\[A-Za-z0-9\]\+\$ \]\]$/m);
    // Re-resolved at step 7 (house rule: re-read at each step boundary).
    const step7 = releaseSh.indexOf('step 7 "Publish to MCP Registry"');
    assert.ok(releaseSh.indexOf("\n  resolve_registry_auth\n", step7) > step7, "step 7 does not re-resolve");
    // No gh-token fallback: it yields a refused credential.
    assert.doesNotMatch(releaseSh, /=\$\(gh auth token/);
    assert.doesNotMatch(releaseSh, /MCP_REGISTRY_TOKEN:=/);
    assert.doesNotMatch(releaseSh, /^\s*MCP_REGISTRY_TOKEN=/m);
    // Every login, first and on retry, uses the checked token -- handed over in
    // MCP_GITHUB_TOKEN (mcp-publisher reads it when -token is empty), never on
    // the command line, where it would show in the process list.
    const logins = [...releaseSh.matchAll(/^[^\n]*"\$MP" login github[^\n]*/gm)].map((m) => m[0]);
    assert.equal(logins.length, 2);
    for (const login of logins) {
      assert.match(
        login,
        /^\s*MCP_GITHUB_TOKEN="\$MCP_REGISTRY_LOGIN_TOKEN" mcp_bounded "\$MP" login github >\/dev\/null \\$/,
      );
      assert.doesNotMatch(login, /-token/);
    }
  });

  it("registry_token_accepted takes only a whole classic PAT, run in bash", (t) => {
    // A ghp_* glob also passed a bare "ghp_" and a token with a trailing CR
    // (an export line in a CRLF ~/.bash_profile): both cleared pre-flight and
    // then failed at login, after npm and the GitHub release had shipped.
    const realShaped = `ghp_${"A1b2C3d4E5f6G7h8I9j0".repeat(2)}`;
    const cases: Array<[string, string, "accept" | "reject"]> = [
      ["a real-shaped classic PAT", realShaped, "accept"],
      ["a bare ghp_", "ghp_", "reject"],
      ["a classic PAT with a trailing CR", `${realShaped}\r`, "reject"],
      ["a classic PAT with a trailing space", `${realShaped} `, "reject"],
      ["a gho_ OAuth token", `gho_${realShaped.slice(4)}`, "reject"],
      ["a fine-grained github_pat_ token", `github_pat_${realShaped.slice(4)}`, "reject"],
      ["an empty value", "", "reject"],
    ];
    const calls = cases.map(
      ([, token]) => `if registry_token_accepted ${bashQuote(token)}; then echo accept; else echo reject; fi`,
    );
    const out = runBash([shellFunction(releaseSh, "registry_token_accepted"), ...calls].join("\n"));
    if (out === null) return t.skip("no bash on PATH");
    const lines = out.split(/\r?\n/).filter((l) => l !== "");
    assert.equal(lines.length, cases.length);
    cases.forEach(([label, , want], i) => {
      assert.equal(lines[i], want, label);
    });
  });

  // The first mcp_bounded call sets the limit up; a flag inherited from the
  // environment must not stand in for that.
  it("sets the time limit up itself, whatever the environment carries", () => {
    assert.match(releaseSh, /^MCP_TIMEOUT_READY=""$/m);
  });
});

describe("release.sh has no CI mode", () => {
  // The repo has no CI and never will: the workstation run publishes. A CI
  // branch that nothing exercises only hides drift, so none may come back.
  it("carries no IS_CI, GitHub Actions workflow, OIDC or provenance path", () => {
    const releaseSh = readFileSync(resolve(repoRoot, "release.sh"), "utf-8");
    for (const leftover of [
      /IS_CI/,
      /GITHUB_REF_NAME/,
      /release\.yml/,
      /gh run (list|watch)/,
      /--provenance/,
      /OIDC/i,
    ]) {
      assert.doesNotMatch(releaseSh, leftover);
    }
  });
});

describe("release.sh resume after the tag is pushed", () => {
  const releaseSh = readFileSync(resolve(repoRoot, "release.sh"), "utf-8");

  it("needs only origin/main to contain HEAD when the tag is already on origin at HEAD, and skips the push", () => {
    // origin/main moving past the release commit would make a plain "HEAD
    // contains origin/main" check fail, and pulling moves HEAD off the tag, so
    // such a resume could not run at all.
    const body = shellFunction(releaseSh, "assert_up_to_date_with_origin");
    assert.match(
      body,
      /if release_tag_pushed_at_head; then\n {4}if ! git merge-base --is-ancestor HEAD origin\/main; then/,
    );
    assert.ok(
      body.indexOf("release_tag_pushed_at_head") < body.indexOf("git merge-base --is-ancestor origin/main HEAD"),
      "the resume exception must be checked before the plain ancestry check",
    );
    const tagFn = shellFunction(releaseSh, "release_tag_pushed_at_head");
    assert.match(tagFn, /git ls-remote --tags origin "refs\/tags\/v\$\{VERSION\}"/);
    // Called in pre-flight, before step 1.
    const call = releaseSh.indexOf("\nassert_up_to_date_with_origin\n");
    assert.ok(call !== -1 && call < releaseSh.indexOf('step 1 "Lint"'), "not called in pre-flight");
    // Step 4 skips the push in exactly that case.
    const step4 = releaseSh.slice(releaseSh.indexOf('step 4 "Commit, tag, and push"'), releaseSh.indexOf('step 5 "'));
    assert.match(
      step4,
      / && release_tag_pushed_at_head && git merge-base --is-ancestor HEAD origin\/main; then\n {2}info "[^"]*nothing to push"\nelse\n {2}git push origin main --follow-tags\n/,
    );
  });

  it("release_tag_pushed_at_head and assert_up_to_date_with_origin, against a real origin", (t) => {
    const fns = [
      'fail() { echo "refused"; exit 1; }',
      shellFunction(releaseSh, "release_tag_pushed_at_head"),
      shellFunction(releaseSh, "assert_up_to_date_with_origin"),
    ].join("\n");
    const script = `${fns}
set -e
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.com GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.com
ROOT=$(mktemp -d)
trap 'rm -rf "$ROOT"' EXIT
git init -q --bare -b main "$ROOT/origin.git"
git clone -q "$ROOT/origin.git" "$ROOT/work" 2>/dev/null
git clone -q "$ROOT/origin.git" "$ROOT/other" 2>/dev/null
cd "$ROOT/work"
git checkout -q -b main 2>/dev/null || true
git commit -q --allow-empty -m one
git push -q origin main
report() {
  if release_tag_pushed_at_head; then echo "$1 pushed=yes"; else echo "$1 pushed=no"; fi
  if (assert_up_to_date_with_origin >/dev/null); then echo "$1 check=ok"; else echo "$1 check=refused"; fi
}
VERSION=1.0.0
report fresh
git tag -a v1.0.0 -m v1.0.0
report tag-local-only
git push -q origin main --follow-tags
(cd "$ROOT/other" && git pull -q origin main && git commit -q --allow-empty -m two && git push -q origin main)
report resume-origin-moved-on
VERSION=1.0.1
report next-release-behind
git pull -q --ff-only origin main
git commit -q --allow-empty -m three
git tag -a v2.0.0 -m v2.0.0
git push -q origin refs/tags/v2.0.0
VERSION=2.0.0
report tag-pushed-commit-not-on-main
`;
    const out = runBash(script);
    if (out === null) return t.skip("no bash on PATH");
    assert.deepEqual(
      out.split(/\r?\n/).filter((l) => l !== ""),
      [
        "fresh pushed=no",
        "fresh check=ok",
        // Tagged locally, not pushed: an ordinary run, HEAD contains origin/main.
        "tag-local-only pushed=no",
        "tag-local-only check=ok",
        // The resume: tag on origin at HEAD, origin/main moved on past it.
        "resume-origin-moved-on pushed=yes",
        "resume-origin-moved-on check=ok",
        // No such tag: origin/main moved on, so HEAD is behind -- refused.
        "next-release-behind pushed=no",
        "next-release-behind check=refused",
        // Tag on origin at HEAD, but the commit never reached origin/main.
        "tag-pushed-commit-not-on-main pushed=yes",
        "tag-pushed-commit-not-on-main check=refused",
      ],
    );
  });
});

describe("release.sh mcp-publisher pin", () => {
  const releaseSh = readFileSync(resolve(repoRoot, "release.sh"), "utf-8");

  // The official v1.8.23 release tarball hashes (registry_1.8.23_checksums.txt).
  const PINNED: Record<string, string> = {
    darwin_amd64: "6f322f40c026617fa52d12fc759a180cb39a1b5faa4f6952d214985cb5dbb734",
    darwin_arm64: "8de65360d7f6334132f71418459eed525932f57f664bfaf1b9923b9df35c3a00",
    linux_amd64: "d338561760933e87af6dfce4673b0b9e76d2bb7b954f8d090a9285a77a2d449c",
    linux_arm64: "e51a5525015dafba9ec38a5a2efc624b9a224c0a5f6263332656b6e7ed53edf8",
    windows_amd64: "69addf31645af2fb8f2ca488efb5176237441f4b18e36f4fd55f9520a8980bcc",
    windows_arm64: "fb9ca557dcdcf13936b50f1ad06049c728d26c0682d99ce1ffc186bdcb2bbdd6",
  };

  it("pins mcp-publisher 1.8.23 and downloads that release, never latest", () => {
    assert.match(releaseSh, /^ {2}MCP_PUBLISHER_VERSION=1\.8\.23$/m);
    assert.match(
      releaseSh,
      /releases\/download\/v\$\{MCP_PUBLISHER_VERSION\}\/mcp-publisher_\$\{OS\}_\$\{ARCH\}\.tar\.gz/,
      "the download URL does not name the pinned version",
    );
    assert.doesNotMatch(releaseSh, /releases\/latest\/download/);
    // --fail, so an HTTP error page is never saved as the tarball.
    assert.match(releaseSh, /curl -fsSL --retry 2 -o "\$MP_TMP\/mp\.tar\.gz"/);
  });

  it("embeds the official SHA-256 for each of the six platforms, and nothing else", () => {
    const found: Record<string, string> = {};
    for (const m of releaseSh.matchAll(/^ {4}([a-z]+_[a-z0-9]+)\) +MP_SHA256=([0-9a-f]+) ;;$/gm)) {
      found[m[1] as string] = m[2] as string;
    }
    assert.deepEqual(found, PINNED);
    // Any other os/arch fails closed, unless MCP_PUBLISHER names a binary.
    assert.match(releaseSh, /^ {4}\*\) MP_SHA256="" ;;$/m);
    assert.match(
      releaseSh,
      /\[ -n "\$MP_SHA256" \] \|\| fail "No pinned mcp-publisher checksum for \$\{OS\}\/\$\{ARCH\} -- set MCP_PUBLISHER/,
      "an unknown os/arch does not fail closed",
    );
  });

  it("verifies the tarball hash before installing, and fails closed on a mismatch", () => {
    const check = releaseSh.indexOf('if [ "$MP_GOT_SHA" != "$MP_SHA256" ]; then');
    assert.ok(check !== -1, "no tarball hash check");
    const refuse = releaseSh.indexOf("-- refusing to install it", check);
    const extract = releaseSh.indexOf('tar xzf "$MP_TMP/mp.tar.gz"');
    assert.ok(refuse !== -1 && refuse < extract, "the tarball is extracted before the hash check refuses it");
    // The sidecar is written only after the hash check passed.
    assert.ok(check < releaseSh.indexOf('> "$MP_SIDECAR"'), "the sidecar is written before the hash check");
  });

  it("caches per version AND os/arch, reusing a binary only with a sidecar naming the pinned hash", () => {
    assert.match(
      releaseSh,
      /MP="\$HOME\/\.local\/bin\/mcp-publisher-v\$\{MCP_PUBLISHER_VERSION\}-\$\{OS\}_\$\{ARCH\}"/,
    );
    assert.match(releaseSh, /MP_SIDECAR="\$\{MP\}\.sha256"/);
    assert.match(releaseSh, /\[ "\$\(sed -n 's\/\^tarball=\/\/p' "\$MP_SIDECAR"\)" = "\$MP_SHA256" \]/);
    assert.match(releaseSh, /\[ "\$\(sed -n 's\/\^binary=\/\/p' "\$MP_SIDECAR"\)" = "\$\(mp_sha256 "\$MP"\)" \]/);
    assert.match(
      releaseSh,
      /printf 'tarball=%s\\nbinary=%s\\n' "\$MP_SHA256" "\$\(mp_sha256 "\$MP"\)" > "\$MP_SIDECAR"/,
    );
    // The old unversioned cache path is gone.
    assert.doesNotMatch(releaseSh, /\$HOME\/\.local\/bin\/mcp-publisher\}/);
    // Cached or fresh, the binary must report the pinned version.
    assert.match(releaseSh, /\*"mcp-publisher \$\{MCP_PUBLISHER_VERSION\} "\*\) ;;/);
  });

  it("takes ARCH from mcp_publisher_arch, not a bare uname -m", () => {
    assert.doesNotMatch(releaseSh, /^ *ARCH=\$\(uname -m/m);
    assert.match(
      releaseSh,
      /ARCH=\$\(mcp_publisher_arch "\$OS" "\$\(uname -m\)" "\$\{PROCESSOR_ARCHITEW6432:-\}" "\$\{PROCESSOR_ARCHITECTURE:-\}" "\$\{PROCESSOR_IDENTIFIER:-\}"\)/,
    );
  });

  it("mcp_publisher_arch maps each host to its release asset arch", (t) => {
    const cases: Array<[string, string[], string]> = [
      // x64 Git Bash under emulation on ARM64 Windows: uname -m says x86_64 and
      // PROCESSOR_ARCHITECTURE says AMD64; only PROCESSOR_IDENTIFIER says ARMv8.
      ["x64 Git Bash on ARM64 Windows", ["windows", "x86_64", "", "AMD64", "ARMv8 (64-bit) Family 8 Model 1"], "arm64"],
      ["native ARM64 Windows", ["windows", "x86_64", "", "ARM64", "ARMv8 (64-bit)"], "arm64"],
      ["WOW64 on ARM64 Windows", ["windows", "i686", "ARM64", "x86", "ARMv8 (64-bit)"], "arm64"],
      ["x64 Windows", ["windows", "x86_64", "", "AMD64", "Intel64 Family 6 Model 154"], "amd64"],
      ["linux aarch64", ["linux", "aarch64", "", "", ""], "arm64"],
      ["linux x86_64", ["linux", "x86_64", "", "", ""], "amd64"],
      ["darwin arm64", ["darwin", "arm64", "", "", ""], "arm64"],
      ["darwin x86_64", ["darwin", "x86_64", "", "", ""], "amd64"],
      // Only Windows reads the PROCESSOR_* variables.
      ["linux ignores PROCESSOR_IDENTIFIER", ["linux", "x86_64", "", "", "ARMv8 (64-bit)"], "amd64"],
    ];
    const calls = cases.map(([, args]) => `mcp_publisher_arch ${args.map(bashQuote).join(" ")}`);
    const out = runBash([shellFunction(releaseSh, "mcp_publisher_arch"), ...calls].join("\n"));
    if (out === null) return t.skip("no bash on PATH");
    const lines = out.split(/\r?\n/).filter((l) => l !== "");
    assert.equal(lines.length, cases.length);
    cases.forEach(([label, , want], i) => {
      assert.equal(lines[i], want, label);
    });
  });
});

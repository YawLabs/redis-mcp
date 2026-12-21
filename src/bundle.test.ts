import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import * as tsAst from "typescript/ast";
import { API as TsApi } from "typescript/sync";

// Resolve via import.meta.url so this works regardless of process.cwd(). The
// compiled file lives in dist/, one level below the repo root, exactly like
// release-metadata.test.ts.
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUNDLE = resolve(REPO_ROOT, "dist", "index.js");

// TypeScript 7 no longer exposes the classic in-process compiler API: the
// `typescript` root export is a version stub, and parsing moved to a worker
// reached through `typescript/sync` (AST node handles are proxies walked with
// `typescript/ast`'s `getChildren`). One API session is opened for the whole
// test file and closed in `after`, so the calls below share the one worker
// start.
const tsApi = new TsApi({ cwd: REPO_ROOT });
after(() => tsApi.close());

/** 1-based line and column for a UTF-16 offset in `source`. */
function lineCol(source: string, offset: number): { line: number; column: number } {
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < offset; i++) {
    if (source.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }
  return { line, column: offset - lastNewline };
}

/**
 * Every top-level `await` in `source`, as "line:col: text". Top-level means not
 * inside any function body, where oam refuses a module: an `await` expression,
 * or a `for await` loop.
 *
 * A parse, not a grep: the bundle holds thousands of `await`s inside async
 * functions, and the one that broke oam sat mid-expression in a dead ternary
 * branch (`true ? "0.3.3" : (await null).createRequire(...)`), which no
 * line-shaped pattern separates from those.
 */
function topLevelAwaits(source: string, fileName = "index.js"): string[] {
  const retained = tsApi.createSourceFile(fileName, source, { scriptKind: tsAst.ScriptKind.JS });
  const found: string[] = [];
  const visit = (node: tsAst.Node): void => {
    // A function boundary ends top level: an await below it is an ordinary one.
    if (tsAst.isFunctionLike(node)) return;
    const isAwait =
      tsAst.isAwaitExpression(node) || (tsAst.isForOfStatement(node) && node.awaitModifier !== undefined);
    if (isAwait) {
      const { line, column } = lineCol(source, node.getStart(retained.sourceFile));
      found.push(`${line}:${column}: ${node.getText(retained.sourceFile).slice(0, 120)}`);
    }
    for (const child of tsAst.getChildren(node)) visit(child);
  };
  try {
    visit(retained.sourceFile);
  } finally {
    retained.dispose();
  }
  return found;
}

describe("built bundle", () => {
  // Controls first, so the real assertion below cannot pass vacuously -- a
  // walker that never recognises an await would report the bundle clean.
  it("control: the scan finds the shape that shipped, and ignores awaits inside functions", () => {
    const shipped = [
      'import { createRequire } from "node:module";',
      'var version2 = true ? "0.3.3" : (await null).createRequire(import.meta.url)("../package.json").version;',
      "for await (const x of []) {}",
    ].join("\n");
    assert.equal(topLevelAwaits(shipped).length, 2, "both top-level forms must be found");

    const nested = [
      'import { readFile } from "node:fs/promises";',
      'async function a() { return await readFile("x"); }',
      "const b = async () => { for await (const x of []) {} };",
      "class C { async m() { await null; } }",
    ].join("\n");
    assert.deepEqual(topLevelAwaits(nested), []);
  });

  // oam cannot `import()` a module with top-level await. The launcher serves
  // in-process by importing dist/index.js, so one such await made every
  // in-process fallback on an oam host print "fallback to Node failed" and set
  // exit code 1, even though the server went on to serve.
  it("dist/index.js has no top-level await", () => {
    assert.ok(existsSync(BUNDLE), `${BUNDLE} is not built -- run \`npm test\`, which builds first`);
    const found = topLevelAwaits(readFileSync(BUNDLE, "utf-8"));
    assert.deepEqual(found, [], `top-level await in dist/index.js:\n${found.join("\n")}`);
  });
});

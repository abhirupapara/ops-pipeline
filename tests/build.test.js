/**
 * docs/index.html is committed, because that is what GitHub Pages serves and
 * what the portfolio iframes. A committed artifact goes stale silently, so CI
 * rebuilds it and fails if the result differs.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { render } from "../scripts/build.mjs";
import { PLATFORMS, SYSTEMS } from "../src/data.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const built = readFileSync(join(ROOT, "docs", "index.html"), "utf8");
const readme = readFileSync(join(ROOT, "README.md"), "utf8");

test("docs/index.html is up to date", () => {
  assert.equal(built, render(), "run: npm run build");
});

test("no placeholders survive the build", () => {
  assert.ok(!built.includes("<!--STYLES-->"));
  assert.ok(!built.includes("<!--SCRIPT-->"));
});

test("the module syntax is stripped so a classic script can run it", () => {
  // data.js is an ES module for the tests. A stray `export` inside a plain
  // <script> is a syntax error that blanks the whole page.
  assert.ok(!/^export /m.test(built), "an export statement reached the artifact");
  assert.ok(!/^import /m.test(built));
});

test("the artifact loads nothing from the network", () => {
  // It has to work from a file:// double-click and inside a sandboxed iframe.
  assert.ok(!/<script[^>]+\ssrc=/i.test(built), "an external script is referenced");
  assert.ok(!/<link[^>]+stylesheet/i.test(built), "an external stylesheet is referenced");
  assert.ok(!/<img[^>]+src=/i.test(built), "an external image is referenced");
});

test("it is one file small enough to embed", () => {
  assert.ok(built.length < 120_000, `${built.length} bytes is heavier than it should be`);
});

test("every glyph reached the artifact", () => {
  // The build inlines data.js as source, so the glyph appears there the way it
  // is written: a JSON string literal, quotes escaped.
  for (const p of PLATFORMS) {
    assert.ok(
      built.includes(JSON.stringify(p.glyph)),
      `${p.id} glyph is missing from docs/index.html`
    );
  }
});

test("the README quotes the real system count", () => {
  assert.ok(
    readme.includes(`${SYSTEMS.length} systems`),
    `README should say "${SYSTEMS.length} systems"`
  );
});

test("the synthetic-data notice is on the page itself, not only in the README", () => {
  assert.ok(/invented/i.test(built));
  assert.ok(/no customer/i.test(built));
});

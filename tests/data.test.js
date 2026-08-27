/**
 * The page is generated entirely from src/data.js, so a typo there does not
 * throw — it quietly draws a dead node, a band with no name, or a lane marker
 * under a platform the system never talks to. These tests turn each of those
 * into a build failure instead.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { FAMILIES, PLATFORMS, PRACTICE, SCENARIOS, SYSTEMS, gateOf } from "../src/data.js";

const ids = (list) => new Set(list.map((x) => x.id));

const SYSTEM_IDS = ids(SYSTEMS);
const PLATFORM_IDS = ids(PLATFORMS);
const FAMILY_IDS = ids(FAMILIES);

const everyStep = SCENARIOS.flatMap((s) =>
  s.steps.map((step, i) => ({ ...step, at: `${s.id}[${i}] ${step.label}` }))
);

test("ids are unique in every list", () => {
  for (const [name, list] of Object.entries({ SYSTEMS, PLATFORMS, FAMILIES, SCENARIOS })) {
    assert.equal(ids(list).size, list.length, `${name} has a duplicate id`);
  }
});

test("every system belongs to a family that exists", () => {
  for (const s of SYSTEMS) {
    assert.ok(FAMILY_IDS.has(s.family), `${s.id} claims family "${s.family}"`);
  }
});

test("every system names platforms that exist", () => {
  for (const s of SYSTEMS) {
    for (const p of s.platforms) {
      assert.ok(PLATFORM_IDS.has(p), `${s.id} claims platform "${p}"`);
    }
  }
});

test("every step is handled by a system that exists", () => {
  for (const step of everyStep) {
    assert.ok(SYSTEM_IDS.has(step.system), `${step.at} names system "${step.system}"`);
  }
});

test("every step touches platforms that exist", () => {
  for (const step of everyStep) {
    for (const p of step.touches) {
      assert.ok(PLATFORM_IDS.has(p), `${step.at} touches platform "${p}"`);
    }
  }
});

test("a step never touches a platform its system does not use", () => {
  // The lane markers are drawn from `touches`. Without this, a scenario could
  // draw a system calling something it has no connection to, which is the kind
  // of detail that gets picked apart in an interview.
  const declared = new Map(SYSTEMS.map((s) => [s.id, new Set(s.platforms)]));
  for (const step of everyStep) {
    for (const p of step.touches) {
      assert.ok(
        declared.get(step.system).has(p),
        `${step.at} touches ${p}, but ${step.system} does not list it`
      );
    }
  }
});

test("every family has at least one system", () => {
  for (const f of FAMILIES) {
    assert.ok(
      SYSTEMS.some((s) => s.family === f.id),
      `family "${f.id}" has no systems, so it renders as an empty column`
    );
  }
});

test("every platform is used by at least one system", () => {
  for (const p of PLATFORMS) {
    assert.ok(
      SYSTEMS.some((s) => s.platforms.includes(p.id)),
      `platform "${p.id}" is never used, so its lane is always dead`
    );
  }
});

test("every system explains what it does and what was decided", () => {
  for (const s of SYSTEMS) {
    assert.ok(s.name.length > 3, `${s.id} has no readable name`);
    assert.ok(s.does.length > 40, `${s.id} does not say what it does`);
    assert.ok(s.decision.length > 40, `${s.id} does not say what call was made`);
  }
});

test("every scenario is long enough to be a journey", () => {
  for (const s of SCENARIOS) {
    assert.ok(s.title.length > 5, `${s.id} has no title`);
    assert.ok(s.blurb.length > 60, `${s.id} does not say why it matters`);
    assert.ok(s.steps.length >= 4, `${s.id} has only ${s.steps.length} steps`);
  }
});

test("every step opens with a command line and prints something", () => {
  for (const step of everyStep) {
    assert.ok(step.label.length > 2, `${step.at} has no label`);
    assert.ok(step.console.length >= 3, `${step.at} prints almost nothing`);
    assert.ok(step.console[0].startsWith("> "), `${step.at} does not open with a command`);
  }
});

test("every console line is a command, a field or a marker", () => {
  // Indentation carries meaning here: nothing at the margin, fields at four,
  // results at two. Without the convention there is no way to tell a field
  // called "form" from a marker called "ok", and the colouring guesses.
  for (const step of everyStep) {
    for (const line of step.console) {
      if (line === "") continue;
      assert.ok(
        /^> \S/.test(line) || /^ {4}\S/.test(line) || /^ {2}\S/.test(line),
        `${step.at} has a line at an indent that means nothing: "${line}"`
      );
    }
  }
});

test("console output only uses the markers the page can colour", () => {
  // src/app.js maps the opening word of a result line to a colour. Anything
  // else renders as plain body text, which reads as an oversight.
  const known = new Set(["ok", "note", "decision", "BLOCKED", "HELD"]);
  for (const step of everyStep) {
    for (const line of step.console) {
      if (!/^ {2}\S/.test(line)) continue;
      const word = line.trim().split(/\s+/)[0];
      assert.ok(known.has(word), `${step.at} uses unknown marker "${word}"`);
    }
  }
});

test("no console line is wider than the panel", () => {
  // The console renders pre-formatted so the columns line up, which means a
  // long line does not wrap, it disappears off the right edge. The width is
  // set in CSS against this number.
  for (const step of everyStep) {
    for (const line of step.console) {
      assert.ok(line.length <= 52, `${step.at} has a ${line.length} char line: "${line}"`);
    }
  }
});

test("every journey ends somewhere a person can see", () => {
  // The whole operating rule is that nothing reaches a customer unattended.
  // If a journey ever stops saying so, the claim on the page stops being true.
  for (const s of SCENARIOS) {
    const text = s.steps.flatMap((step) => step.console).join("\n");
    assert.ok(
      /HELD|drafted|draft|BLOCKED|internal note/i.test(text),
      `${s.id} never shows a person in the loop`
    );
  }
});

test("every platform carries a description and a glyph", () => {
  for (const p of PLATFORMS) {
    assert.ok(p.role.length > 5, `${p.id} has no role`);
    assert.ok(p.does.length > 60, `${p.id} does not say what it holds`);
    assert.ok(p.glyph && p.glyph.length > 40, `${p.id} has no glyph`);
  }
});

test("glyphs are self-contained and sized by the page, not by themselves", () => {
  // They are dropped into a 24x24 wrapper the renderer owns. Its own viewBox
  // would silently override that, and anything reaching out to a URL breaks the
  // no-network guarantee the whole artifact rests on. (width= is fine here: it
  // belongs to a rect, not to a wrapper the glyph does not get to declare.)
  for (const p of PLATFORMS) {
    for (const banned of ["<svg", "viewBox", "href", "url(", "<image", "<script", "<style", "class="]) {
      assert.ok(!p.glyph.includes(banned), `${p.id} glyph contains "${banned}"`);
    }
    assert.ok(p.glyph.startsWith("<g "), `${p.id} glyph should be one group`);
    assert.ok(p.glyph.trimEnd().endsWith("</g>"), `${p.id} glyph is not closed`);
    assert.ok(p.glyph.includes("currentColor"), `${p.id} glyph will not inherit colour`);
  }
});

test("every journey has a line to land on", () => {
  // The end card is the only place most people will read a design decision.
  // Without this it shows an empty box at the moment it has their attention.
  for (const s of SCENARIOS) {
    assert.ok(s.outcome && s.outcome.length > 60, `${s.id} has no outcome sentence`);
    assert.ok(!/\d/.test(s.outcome), `${s.id} outcome hardcodes a number the page counts itself`);
  }
});

test("every system says what starts it off, from a fixed set", () => {
  // The atlas renders this as a column, so it has to be a category. Free prose
  // there stops being comparable across thirteen rows.
  const allowed = new Set([
    "a ticket",
    "an intake form",
    "an emailed document",
    "a schedule",
    "a missed call",
  ]);
  for (const s of SYSTEMS) {
    assert.ok(allowed.has(s.trigger), `${s.id} has trigger "${s.trigger}"`);
  }
});

test("every step is one of the three kinds of gate", () => {
  for (const step of everyStep) {
    assert.ok(
      ["auto", "decision", "hold"].includes(gateOf(step)),
      `${step.at} has no gate`
    );
  }
});

test("the gate is derived from the console, so the two cannot disagree", () => {
  // This is why gateOf reads the markers instead of a stored field: the ledger
  // and the console are the same claim shown twice, and a second field would
  // eventually drift out of step with the first.
  for (const step of everyStep) {
    const text = step.console.join("\n");
    const gate = gateOf(step);
    assert.equal(gate === "hold", /^ {2}(HELD|BLOCKED)/m.test(text), `${step.at} hold`);
    if (gate === "decision") assert.ok(/^ {2}decision/m.test(text), `${step.at} decision`);
  }
});

test("every journey stops for a person at least once", () => {
  for (const s of SCENARIOS) {
    assert.ok(
      s.steps.some((st) => gateOf(st) === "hold"),
      `${s.id} never holds, which contradicts the headline on the page`
    );
  }
});

test("judgement calls are actually marked, not just claimed", () => {
  // The marker existed on exactly one step once, which undersold the thing it
  // was there to show. The ledger makes that visible, so it is worth pinning.
  const calls = everyStep.filter((st) => gateOf(st) === "decision");
  assert.ok(calls.length >= 4, `only ${calls.length} steps state a judgement call`);
});

test("the atlas adds up the same way in both directions", () => {
  const bySystem = SYSTEMS.reduce((n, s) => n + s.platforms.length, 0);
  const byPlatform = PLATFORMS.reduce(
    (n, p) => n + SYSTEMS.filter((s) => s.platforms.includes(p.id)).length,
    0
  );
  assert.equal(bySystem, byPlatform, "the row totals and column totals disagree");
});

test("the release rules are stated", () => {
  assert.ok(PRACTICE.length >= 3);
  for (const rule of PRACTICE) assert.ok(rule.length > 30, `"${rule}" says too little`);
});

test("the system count matches what the page claims", () => {
  // The header reads this at runtime, but the README quotes it as prose.
  assert.equal(SYSTEMS.length, 13);
});

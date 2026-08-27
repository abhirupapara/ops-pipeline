/* global PLATFORMS, FAMILIES, SYSTEMS, PRACTICE, SCENARIOS */

/**
 * The player.
 *
 * This file is a fragment: the data symbols above come from src/data.js, which
 * the build concatenates ahead of it into a single classic script. That is
 * deliberate. data.js stays a real ES module so the tests can import it, and
 * the artifact stays one file that opens from disk with no server.
 */

(function () {
  "use strict";

  var SYSTEM = index(SYSTEMS);
  var PLATFORM = index(PLATFORMS);
  var FAMILY = index(FAMILIES);

  var STAGGER = 55; // ms between console lines
  var DWELL = 1150; // ms to sit on a finished step before advancing

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = { scenario: 0, step: 0, playing: false, watched: {} };
  var timers = [];

  var el = {};
  [
    "tabs", "blurb", "stage", "track", "bands", "steps", "lanes",
    "prev", "play", "next", "counter",
    "cmd", "out", "console-title", "console-sys", "console-sys-name",
    "fams", "practice",
    "sheet", "sheet-x", "sheet-fam", "sheet-name", "sheet-plats",
    "sheet-does", "sheet-decision", "sheet-in", "say",
    "sheet-glyph", "sheet-does-k", "sheet-call-k",
    "ending", "ending-out", "ending-count", "ending-call", "ending-next", "ending-replay",
    "ledger", "ledger-k", "ledger-rows", "sheet-trig", "stat-links", "go-atlas", "go-ledger",
    "play-icon", "play-text", "stat-systems", "stat-platforms",
  ].forEach(function (id) {
    el[id] = document.getElementById(id);
  });

  // ------------------------------------------------------------ utilities

  function index(list) {
    var map = {};
    list.forEach(function (item) { map[item.id] = item; });
    return map;
  }

  function make(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  var SVGNS = "http://www.w3.org/2000/svg";

  /**
   * Build a platform glyph. The markup lives in data.js and is drawn by hand,
   * because the page is not allowed to fetch anything and none of these may be
   * a reproduction of the real trademark.
   */
  function glyphFor(id, px) {
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", px || 16);
    svg.setAttribute("height", px || 16);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "glyph");
    svg.innerHTML = PLATFORM[id].glyph;
    return svg;
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  /** Colour a console line by the word it opens with. */
  var TONE = {
    ok: "ln ln--ok",
    note: "ln ln--note",
    BLOCKED: "ln ln--stop",
    HELD: "ln ln--stop",
    decision: "ln ln--call",
  };

  function lineClass(text) {
    var t = text.trim();
    if (t.charAt(0) === ">") return "ln ln--cmd";
    return TONE[t.split(/\s+/)[0]] || "ln";
  }

  var LEDGER_WORD = {
    auto: "ran on its own",
    decision: "a judgement call",
    hold: "held for a person",
  };

  function scenario() { return SCENARIOS[state.scenario]; }
  function step() { return scenario().steps[state.step]; }

  // ---------------------------------------------------------- static parts

  function buildTabs() {
    SCENARIOS.forEach(function (s, i) {
      var b = make("button", "tab", s.title);
      b.type = "button";
      b.setAttribute("role", "tab");
      // state.playing is read before select() runs, which is the point: a tab
      // click used to route through goTo(0, false) and silently pause.
      b.addEventListener("click", function () { select(i, state.playing); });
      el.tabs.appendChild(b);
    });
    el.tabs.setAttribute("role", "tablist");

    // A tablist owns its own arrow keys. Without this the document handler
    // below swallows them and Tab-then-arrow does nothing.
    el.tabs.addEventListener("keydown", function (e) {
      var move = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!move) return;
      e.preventDefault();
      e.stopPropagation();
      var n = el.tabs.children.length;
      var next = (state.scenario + move + n) % n;
      select(next, state.playing);
      el.tabs.children[next].focus();
    });
  }

  /**
   * Every system against every platform, rather than a list of names.
   *
   * A journey shows one path. This shows the shape: two platforms of record
   * carry most of the operation and three are single-purpose edges, which is
   * not inferable from watching four playthroughs. The marginal totals are the
   * point of it, so they stay even though they crowd the row.
   */
  function buildAtlas() {
    var row = function (cls) {
      var r = make("div", cls);
      r.style.display = "grid";
      r.style.gridTemplateColumns = "var(--atlas-cols)";
      return r;
    };

    var head = row("atlas__head");
    head.appendChild(make("span"));
    PLATFORMS.forEach(function (p) {
      var cell = make("button", "atlas__col");
      cell.type = "button";
      cell.appendChild(glyphFor(p.id, 15));
      cell.appendChild(make("span", null, p.name));
      cell.addEventListener("click", function () { openPlatform(p.id); });
      cell.addEventListener("mouseenter", function () { brush("platform", p.id); });
      cell.addEventListener("mouseleave", function () { brush(null, null); });
      head.appendChild(cell);
    });
    head.appendChild(make("span", "atlas__fanout-k", "links"));
    el.fams.appendChild(head);

    FAMILIES.forEach(function (fam) {
      var members = SYSTEMS.filter(function (s) { return s.family === fam.id; });
      if (!members.length) return;

      el.fams.appendChild(make("p", "atlas__fam", fam.name));

      members.forEach(function (sys) {
        var r = row("srow");
        var btn = make("button", "srow__btn");
        btn.type = "button";
        btn.dataset.system = sys.id;

        var name = make("span", "srow__name");
        name.appendChild(make("span", "srow__title", sys.name));
        name.appendChild(make("span", "srow__trig", "starts with " + sys.trigger));
        btn.appendChild(name);

        PLATFORMS.forEach(function (p) {
          var cell = make("span", "mark");
          if (sys.platforms.indexOf(p.id) !== -1) cell.classList.add("is-on");
          btn.appendChild(cell);
        });

        btn.appendChild(make("span", "fanout", String(sys.platforms.length)));
        btn.addEventListener("click", function () { openSheet(sys.id); });
        btn.addEventListener("mouseenter", function () { brush("system", sys.id); });
        btn.addEventListener("mouseleave", function () { brush(null, null); });
        btn.addEventListener("focus", function () { brush("system", sys.id); });
        btn.addEventListener("blur", function () { brush(null, null); });

        r.appendChild(btn);
        r.dataset.system = sys.id;
        el.fams.appendChild(r);
      });
    });

    var tot = row("atlas__tot");
    tot.appendChild(make("span", null, "systems on each platform"));
    var links = 0;
    PLATFORMS.forEach(function (p) {
      var n = SYSTEMS.filter(function (s) { return s.platforms.indexOf(p.id) !== -1; }).length;
      links += n;
      tot.appendChild(make("span", null, String(n)));
    });
    tot.appendChild(make("span", "fanout", String(links)));
    el.fams.appendChild(tot);
  }

  function buildLedger() {
    var counts = { auto: 0, decision: 0, hold: 0 };
    var steps = 0;

    SCENARIOS.forEach(function (s, j) {
      var group = make("div", "lgroup");
      group.dataset.j = String(j);
      s.steps.forEach(function (st, i) {
        var gate = gateOf(st);
        counts[gate] += 1;
        steps += 1;

        var m = make("button", "gmark gmark--" + gate);
        m.type = "button";
        m.dataset.j = String(j);
        m.dataset.i = String(i);
        m.title = s.title + "  ·  " + st.label + "  ·  " + LEDGER_WORD[gate];
        m.setAttribute("aria-label", m.title);
        m.addEventListener("click", function () {
          select(j, false);
          goTo(i, false);
        });
        group.appendChild(m);
      });
      el["ledger-rows"].appendChild(group);
    });

    el["ledger-k"].textContent = [
      counts.hold + " held for a person",
      counts.decision + " judgement calls",
      steps + " steps",
    ].join("  ·  ");
  }

  function buildPractice() {
    PRACTICE.forEach(function (rule) {
      el.practice.appendChild(make("li", null, rule));
    });
  }

  // -------------------------------------------------------------- the track

  /** Contiguous steps handled by the same system become one labelled band. */
  function bandsFor(steps) {
    var out = [];
    steps.forEach(function (s, i) {
      var last = out[out.length - 1];
      if (last && last.system === s.system) last.span += 1;
      else out.push({ system: s.system, start: i, span: 1 });
    });
    return out;
  }

  function buildTrack() {
    var steps = scenario().steps;
    el.track.style.setProperty("--cols", steps.length);

    el.bands.textContent = "";
    bandsFor(steps).forEach(function (band) {
      var sys = SYSTEM[band.system];
      var b = make("button", "band", sys.name);
      b.type = "button";
      b.style.gridColumn = (band.start + 2) + " / span " + band.span;
      b.dataset.system = sys.id;
      b.dataset.start = String(band.start);
      b.dataset.span = String(band.span);
      b.title = sys.name;
      b.addEventListener("click", function () { openSheet(sys.id); });
      b.addEventListener("mouseenter", function () { brush("system", sys.id); });
      b.addEventListener("mouseleave", function () { brush(null, null); });
      el.bands.appendChild(b);
    });

    el.steps.textContent = "";
    el.steps.appendChild(make("div", "steps__gutter", "sequence"));
    steps.forEach(function (s, i) {
      var cell = make("div", "step");
      cell.appendChild(make("div", "step__rail"));

      var node = make("button", "node");
      node.type = "button";
      node.appendChild(make("span", "node__dot", pad(i + 1)));
      node.appendChild(make("span", "node__label", s.label));
      var tag = make("span", "node__tag");
      if (s.touches.length) {
        s.touches.forEach(function (p) {
          tag.appendChild(glyphFor(p, 13));
        });
      } else {
        tag.appendChild(make("span", "node__tag-none", "no external call"));
      }
      node.appendChild(tag);
      node.title = s.label + (s.touches.length
        ? " — " + s.touches.map(function (p) { return PLATFORM[p].name; }).join(", ")
        : " — no external call");
      node.addEventListener("click", function () { goTo(i, false); });

      cell.dataset.i = String(i);
      if (i === steps.length - 1) cell.classList.add("is-last");
      // The rail of cell i runs from node i to node i+1, so filling it over the
      // step's own duration is a playhead rather than a decoration.
      cell.style.setProperty("--dur", runtimeOf(s) + "ms");

      cell.appendChild(node);
      el.steps.appendChild(cell);
    });

    el.lanes.textContent = "";
    PLATFORMS.forEach(function (p) {
      var row = make("div", "lanes__row");
      row.dataset.platform = p.id;
      var name = make("button", "lanes__name");
      name.type = "button";
      name.appendChild(glyphFor(p.id));
      name.appendChild(make("span", null, p.name));
      name.addEventListener("click", function () { openPlatform(p.id); });
      name.addEventListener("mouseenter", function () { brush("platform", p.id); });
      name.addEventListener("focus", function () { brush("platform", p.id); });
      row.appendChild(name);
      steps.forEach(function (s, i) {
        var cell = make("div", "cell");
        cell.dataset.i = String(i);
        if (s.touches.indexOf(p.id) !== -1) cell.classList.add("is-hit");
        cell.appendChild(make("span", "cell__hit"));
        row.appendChild(cell);
      });
      row.addEventListener("mouseleave", function () { brush(null, null); });
      el.lanes.appendChild(row);
    });
  }

  /**
   * Hovering anything highlights everything related to it, in every one of the
   * four views at once. Without this they are four diagrams a reader has to
   * cross-reference by eye; with it they are one instrument.
   */
  function brush(kind, id) {
    var steps = scenario().steps;
    var lit = !!id;

    var stepOn = function (s) {
      if (!lit) return false;
      return kind === "platform" ? s.touches.indexOf(id) !== -1 : s.system === id;
    };
    var systemOn = function (sid) {
      if (!lit) return false;
      return kind === "system" ? sid === id : SYSTEM[sid].platforms.indexOf(id) !== -1;
    };
    var platformOn = function (pid) {
      if (!lit) return false;
      return kind === "platform" ? pid === id : SYSTEM[id].platforms.indexOf(pid) !== -1;
    };

    Array.prototype.forEach.call(el.steps.querySelectorAll(".step"), function (cell) {
      cell.classList.toggle("is-brushed", stepOn(steps[Number(cell.dataset.i)]));
    });

    Array.prototype.forEach.call(el.bands.children, function (band) {
      band.classList.toggle("is-brushed", systemOn(band.dataset.system));
    });

    Array.prototype.forEach.call(el.lanes.children, function (row) {
      row.classList.toggle("is-brushed", platformOn(row.dataset.platform));
    });

    Array.prototype.forEach.call(el.fams.querySelectorAll(".srow"), function (r) {
      r.classList.toggle("is-brushed", systemOn(r.dataset.system));
    });
    Array.prototype.forEach.call(el.fams.querySelectorAll(".atlas__col"), function (col, n) {
      col.classList.toggle("is-brushed", platformOn(PLATFORMS[n].id));
    });

    el.stage.classList.toggle("is-brushing", lit);
    el.fams.classList.toggle("is-brushing", lit);
  }

  // --------------------------------------------------------------- painting

  /**
   * On a narrow screen the track is wider than the panel and scrolls. Nothing
   * would otherwise tell you that, so the live step is centred as it changes.
   * On a wide screen there is no overflow and this does nothing.
   */
  function keepInView(cell) {
    var box = el.stage;
    if (!cell || box.scrollWidth <= box.clientWidth + 4) return;
    var c = cell.getBoundingClientRect();
    var b = box.getBoundingClientRect();
    var delta = c.left + c.width / 2 - (b.left + b.width / 2);
    box.scrollTo({ left: box.scrollLeft + delta, behavior: calm ? "auto" : "smooth" });
  }

  function paint() {
    var steps = scenario().steps;
    var here = state.step;
    var current = step();

    // Read the index off the element rather than its position among siblings.
    // Position arithmetic silently shifts the moment anything is inserted.
    Array.prototype.forEach.call(el.steps.children, function (cell) {
      if (!cell.classList.contains("step")) return;
      var idx = Number(cell.dataset.i);
      cell.classList.toggle("is-past", idx < here);
      cell.classList.toggle("is-live", idx === here);
      if (idx === here) keepInView(cell);
    });

    Array.prototype.forEach.call(el.bands.children, function (band) {
      var start = Number(band.dataset.start);
      var span = Number(band.dataset.span);
      band.classList.toggle("is-live", here >= start && here < start + span);
    });

    Array.prototype.forEach.call(el.lanes.children, function (row) {
      var pid = row.dataset.platform;
      var used = steps.some(function (s) { return s.touches.indexOf(pid) !== -1; });
      row.classList.toggle("is-used", used);
      row.classList.toggle("is-live", current.touches.indexOf(pid) !== -1);

      Array.prototype.forEach.call(row.children, function (cell) {
        if (!cell.classList.contains("cell")) return;
        var idx = Number(cell.dataset.i);
        cell.classList.toggle("is-past", idx < here);
        cell.classList.toggle("is-live", idx === here);
      });
    });

    var sys = SYSTEM[current.system];
    Array.prototype.forEach.call(el.fams.querySelectorAll(".srow"), function (r) {
      var id = r.dataset.system;
      var used = steps.some(function (s) { return s.system === id; });
      r.classList.toggle("is-on", used);
      r.classList.toggle("is-live", id === sys.id);
    });

    Array.prototype.forEach.call(el["ledger-rows"].children, function (group) {
      var here = Number(group.dataset.j) === state.scenario;
      group.classList.toggle("is-here", here);
      Array.prototype.forEach.call(group.children, function (m) {
        m.classList.toggle("is-live", here && Number(m.dataset.i) === state.step);
      });
    });

    el.steps.classList.toggle("is-running", state.playing && !calm);
    el.counter.textContent = (here + 1) + " / " + steps.length;
    writeHash();
    el["console-title"].textContent = "ops run --journey " + scenario().id;
    el["console-sys-name"].textContent = sys.name;
    el["console-sys"].dataset.system = sys.id;
  }

  function typeConsole() {
    var current = step();

    // The console is decorative to a screen reader: forty monospaced lines a
    // journey, streamed. It announces one sentence instead, from a live region
    // that is not the console itself.
    el.say.textContent =
      "Step " + (state.step + 1) + " of " + scenario().steps.length + ", " +
      current.label + ", handled by " + SYSTEM[current.system].name + ".";

    el.cmd.textContent = "step " + pad(state.step + 1) + "  " + current.label.toLowerCase();
    el.out.textContent = "";

    current.console.forEach(function (text, i) {
      var line = make("div", lineClass(text), text || " ");
      line.style.animationDelay = (calm ? 0 : i * STAGGER) + "ms";
      el.out.appendChild(line);
    });
  }

  function runtimeOf(s) {
    return (calm ? 0 : s.console.length * STAGGER) + DWELL;
  }

  // ---------------------------------------------------------------- driving

  function goTo(i, keepPlaying) {
    clearTimers();
    hideEnding();
    state.step = i;
    paint();
    typeConsole();

    if (!keepPlaying) pause();
    else later(advance, runtimeOf(step()));
  }

  function advance() {
    var steps = scenario().steps;
    if (state.step + 1 < steps.length) {
      goTo(state.step + 1, true);
      return;
    }
    // The end used to be silence, which is where three quarters of the content
    // was losing people. It offers the next journey instead.
    pause();
    showEnding();
  }

  function heldCount(s) {
    return s.steps.filter(function (st) {
      return st.console.some(function (l) { return /^ {2}(HELD|BLOCKED)\b/.test(l); });
    }).length;
  }

  function showEnding() {
    var s = scenario();
    var systems = {};
    var platforms = {};
    s.steps.forEach(function (st) {
      systems[st.system] = 1;
      st.touches.forEach(function (p) { platforms[p] = 1; });
    });

    var held = heldCount(s);
    el["ending-out"].textContent = s.outcome;
    el["ending-count"].textContent = [
      s.steps.length + " steps",
      Object.keys(systems).length + (Object.keys(systems).length === 1 ? " system" : " systems"),
      Object.keys(platforms).length + " platforms",
      held + (held === 1 ? " step held for a person" : " steps held for a person"),
    ].join("  ·  ");
    el["ending-call"].textContent = SYSTEM[s.steps[s.steps.length - 1].system].decision;

    state.watched[s.id] = 1;
    var next = (state.scenario + 1) % SCENARIOS.length;
    var seenAll = SCENARIOS.every(function (x) { return state.watched[x.id]; });
    el["ending-next"].textContent =
      (seenAll ? "Start again: " : "Next: ") + SCENARIOS[next].title + "  \u2192";
    el["ending-next"].dataset.go = String(next);

    el.ending.hidden = false;
  }

  function hideEnding() {
    el.ending.hidden = true;
  }

  function play() {
    if (state.playing) return;
    state.playing = true;
    el["play-icon"].innerHTML = "&#10073;&#10073;";
    el["play-text"].textContent = "Pause";
    el.play.setAttribute("aria-label", "Pause");

    // Restarting from the end is what somebody pressing play there means.
    if (state.step >= scenario().steps.length - 1) { goTo(0, true); return; }

    // Restart the rail animation with the timer, or the bar is out of step.
    var live = el.steps.querySelector(".step.is-live");
    if (live) {
      live.classList.remove("is-live");
      void live.offsetWidth;
      live.classList.add("is-live");
    }
    el.steps.classList.toggle("is-running", !calm);
    later(advance, runtimeOf(step()));
  }

  function pause() {
    clearTimers();
    state.playing = false;
    el.steps.classList.remove("is-running");
    el["play-icon"].innerHTML = "&#9654;";
    el["play-text"].textContent = "Play";
    el.play.setAttribute("aria-label", "Play");
  }

  function select(i, andPlay) {
    state.scenario = i;
    Array.prototype.forEach.call(el.tabs.children, function (tab, n) {
      var on = n === i;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    hideEnding();
    el.blurb.textContent = scenario().blurb;
    buildTrack();
    goTo(0, false);
    if (andPlay) play();
  }

  // ----------------------------------------------------------------- sheet

  function fillSheet(opts) {
    pause();
    el["sheet-glyph"].textContent = "";
    if (opts.glyph) el["sheet-glyph"].appendChild(glyphFor(opts.glyph, 26));
    el["sheet-glyph"].hidden = !opts.glyph;
    el["sheet-fam"].textContent = opts.kicker;
    el["sheet-name"].textContent = opts.name;
    el["sheet-plats"].textContent = opts.meta;
    el["sheet-does-k"].textContent = opts.doesLabel;
    el["sheet-does"].textContent = opts.does;
    el["sheet-call-k"].textContent = opts.callLabel;
    el["sheet-decision"].textContent = opts.call;
    el["sheet-in"].textContent = "";
    el["sheet-in"].className = "";
    el["sheet-trig"].textContent = opts.trigger || "";
    el["sheet-trig"].hidden = !opts.trigger;
  }

  /** A platform is a thing on this page too, not just a lane label. */
  function openPlatform(id) {
    var p = PLATFORM[id];
    var users = SYSTEMS.filter(function (s) { return s.platforms.indexOf(id) !== -1; });

    fillSheet({
      glyph: id,
      kicker: "system of record",
      name: p.name,
      meta: p.role,
      doesLabel: "What it holds",
      does: p.does,
      callLabel: "How much of the operation touches it",
      call: users.length + " of the " + SYSTEMS.length + " systems read or write here.",
    });

    el["sheet-in"].className = "sheet__in";
    el["sheet-in"].appendChild(make("span", "sheet__in-k", "the systems that use it"));
    users.forEach(function (s) {
      var b = make("button", "jump", s.name);
      b.type = "button";
      b.addEventListener("click", function () { openSheet(s.id); });
      el["sheet-in"].appendChild(b);
    });

    el.sheet.showModal();
    el.sheet.focus();
  }

  function openSheet(id) {
    var sys = SYSTEM[id];

    fillSheet({
      glyph: null,
      kicker: FAMILY[sys.family].name,
      name: sys.name,
      meta: sys.platforms.length
        ? sys.platforms.map(function (p) { return PLATFORM[p].name; }).join("  ·  ")
        : "no external platform",
      doesLabel: "What it does",
      does: sys.does,
      callLabel: "The call I made",
      call: sys.decision,
      trigger: "Starts with " + sys.trigger + ".",
    });

    var appears = SCENARIOS.filter(function (s) {
      return s.steps.some(function (st) { return st.system === id; });
    });
    if (appears.length) {
      el["sheet-in"].className = "sheet__in";
      el["sheet-in"].appendChild(make("span", "sheet__in-k", "see it run"));
      appears.forEach(function (s) {
        var b = make("button", "jump", s.title);
        b.type = "button";
        b.addEventListener("click", function () {
          el.sheet.close();
          select(SCENARIOS.indexOf(s));
          var at = s.steps.findIndex(function (st) { return st.system === id; });
          goTo(at < 0 ? 0 : at, false);
        });
        el["sheet-in"].appendChild(b);
      });
    } else {
      // Six of the thirteen are not order-shaped, so they appear in none of the
      // four journeys. Saying so beats ending the panel on an empty box.
      el["sheet-in"].className = "sheet__in";
      el["sheet-in"].appendChild(make(
        "span",
        "sheet__in-none",
        "Not on one of the four journeys here. It starts from " + sys.trigger + "."
      ));
    }

    el.sheet.showModal();
    el.sheet.focus();
  }

  // ------------------------------------------------------------------ wire

  function wire() {
    el.play.addEventListener("click", function () {
      if (state.playing) pause(); else play();
    });
    el.prev.addEventListener("click", function () {
      goTo(Math.max(0, state.step - 1), false);
    });
    el.next.addEventListener("click", function () {
      goTo(Math.min(scenario().steps.length - 1, state.step + 1), false);
    });
    el["go-atlas"].addEventListener("click", function () {
      el.fams.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    });
    el["go-ledger"].addEventListener("click", function () {
      el.ledger.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
      // Point at the answer rather than just scrolling near it.
      var holds = el["ledger-rows"].querySelectorAll(".gmark--hold");
      Array.prototype.forEach.call(holds, function (m) {
        m.classList.remove("is-flash");
        void m.offsetWidth;
        m.classList.add("is-flash");
      });
    });
    el["ending-next"].addEventListener("click", function () {
      select(Number(el["ending-next"].dataset.go), true);
    });
    el["ending-replay"].addEventListener("click", function () { goTo(0, true); play(); });
    el["console-sys"].addEventListener("click", function () {
      openSheet(el["console-sys"].dataset.system);
    });
    el["sheet-x"].addEventListener("click", function () { el.sheet.close(); });
    el.sheet.addEventListener("click", function (e) {
      // A click outside the dialog box is a backdrop click. Comparing the
      // event target is not enough: the dialog has padding, so clicks near
      // its edge also target the dialog itself.
      var r = el.sheet.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right
        && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) el.sheet.close();
    });

    document.addEventListener("keydown", function (e) {
      if (el.sheet.open) return;
      if (el.tabs.contains(e.target)) return; // the tab strip handles its own
      if (e.key === "ArrowRight") { e.preventDefault(); el.next.click(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); el.prev.click(); }
      else if (e.key === " " && e.target === document.body) { e.preventDefault(); el.play.click(); }
    });
  }

  /**
   * #po opens that journey, #po/4 opens it at that step. Written back as you
   * move, so the smallest citable unit is a step rather than the whole page.
   */
  function requested() {
    var parts = (window.location.hash || "").replace("#", "").split("/");
    var at = SCENARIOS.findIndex(function (s) { return s.id === parts[0]; });
    if (at < 0) return { scenario: 0, step: 0 };
    var n = parseInt(parts[1], 10);
    var last = SCENARIOS[at].steps.length - 1;
    return { scenario: at, step: isNaN(n) ? 0 : Math.min(Math.max(n - 1, 0), last) };
  }

  function writeHash() {
    var want = "#" + scenario().id + "/" + (state.step + 1);
    if (window.location.hash === want) return;
    try {
      // replaceState, not assignment: a step should not add a history entry,
      // and inside an iframe it must not touch the parent's history at all.
      window.history.replaceState(null, "", want);
    } catch (e) {
      /* file:// in some browsers refuses this; the page works without it */
    }
  }

  function start() {
    el["stat-systems"].textContent = SYSTEMS.length;
    el["stat-platforms"].textContent = PLATFORMS.length;
    el["stat-links"].textContent = SYSTEMS.reduce(function (n, s) {
      return n + s.platforms.length;
    }, 0);

    buildTabs();
    buildAtlas();
    buildLedger();
    buildPractice();
    wire();

    var want = requested();
    select(want.scenario);
    if (want.step) goTo(want.step, false);

    if (calm) return;

    // Embedded in a page, it should begin when it is actually on screen.
    if (!("IntersectionObserver" in window)) { play(); return; }
    var seen = false;
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || seen) return;
        seen = true;
        watcher.disconnect();
        play();
      });
    }, { threshold: 0.25 });
    watcher.observe(el.track);
  }

  start();
})();

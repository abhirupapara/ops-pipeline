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

  var state = { scenario: 0, step: 0, playing: false };
  var timers = [];

  var el = {};
  [
    "tabs", "blurb", "stage", "track", "bands", "steps", "lanes",
    "prev", "play", "next", "counter",
    "cmd", "out", "console-title", "console-sys", "console-sys-name",
    "fams", "practice",
    "sheet", "sheet-x", "sheet-fam", "sheet-name", "sheet-plats",
    "sheet-does", "sheet-decision", "sheet-in",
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

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  /** Colour a console line by the word it opens with. */
  var TONE = {
    ok: "ln ln--ok",
    note: "ln ln--note",
    BLOCKED: "ln ln--stop",
    HELD: "ln ln--stop",
    decision: "ln ln--stop",
  };

  function lineClass(text) {
    var t = text.trim();
    if (t.charAt(0) === ">") return "ln ln--cmd";
    return TONE[t.split(/\s+/)[0]] || "ln";
  }

  function scenario() { return SCENARIOS[state.scenario]; }
  function step() { return scenario().steps[state.step]; }

  // ---------------------------------------------------------- static parts

  function buildTabs() {
    SCENARIOS.forEach(function (s, i) {
      var b = make("button", "tab", s.title);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.addEventListener("click", function () { select(i); });
      el.tabs.appendChild(b);
    });
    el.tabs.setAttribute("role", "tablist");
  }

  function buildFamilies() {
    FAMILIES.forEach(function (fam) {
      var members = SYSTEMS.filter(function (s) { return s.family === fam.id; });
      if (!members.length) return;

      var group = make("div", "fam");
      group.appendChild(make("p", "fam__name", fam.name));

      members.forEach(function (sys) {
        var chip = make("button", "chip", sys.name);
        chip.type = "button";
        chip.dataset.system = sys.id;
        chip.addEventListener("click", function () { openSheet(sys.id); });
        group.appendChild(chip);
      });

      el.fams.appendChild(group);
    });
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
      b.dataset.start = String(band.start);
      b.dataset.span = String(band.span);
      b.title = sys.name;
      b.addEventListener("click", function () { openSheet(sys.id); });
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
      node.appendChild(make(
        "span",
        "node__tag",
        s.touches.length ? s.touches.map(function (p) { return PLATFORM[p].name; }).join(" + ")
          : "no external call"
      ));
      node.addEventListener("click", function () { goTo(i, false); });

      if (i === 0) cell.classList.add("is-first");
      if (i === steps.length - 1) cell.classList.add("is-last");

      cell.appendChild(node);
      el.steps.appendChild(cell);
    });

    el.lanes.textContent = "";
    PLATFORMS.forEach(function (p) {
      var row = make("div", "lanes__row");
      row.dataset.platform = p.id;
      row.appendChild(make("div", "lanes__name", p.name));
      steps.forEach(function (s) {
        var cell = make("div", "cell");
        if (s.touches.indexOf(p.id) !== -1) cell.classList.add("is-hit");
        cell.appendChild(make("span", "cell__hit"));
        row.appendChild(cell);
      });
      el.lanes.appendChild(row);
    });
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

    Array.prototype.forEach.call(el.steps.children, function (cell, i) {
      if (!cell.classList.contains("step")) return;
      var idx = i - 1; // the gutter holds the first slot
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

      Array.prototype.forEach.call(row.children, function (cell, i) {
        if (!cell.classList.contains("cell")) return;
        var idx = i - 1;
        cell.classList.toggle("is-past", idx < here);
        cell.classList.toggle("is-live", idx === here);
      });
    });

    var sys = SYSTEM[current.system];
    Array.prototype.forEach.call(el.fams.querySelectorAll(".chip"), function (chip) {
      var id = chip.dataset.system;
      var used = steps.some(function (s) { return s.system === id; });
      chip.classList.toggle("is-on", used);
      chip.classList.toggle("is-live", id === sys.id);
    });

    el.counter.textContent = (here + 1) + " / " + steps.length;
    el["console-title"].textContent = "ops run --journey " + scenario().id;
    el["console-sys-name"].textContent = sys.name;
    el["console-sys"].dataset.system = sys.id;
  }

  function typeConsole() {
    var current = step();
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
    } else {
      pause(); // stop at the end rather than looping into confusion
    }
  }

  function play() {
    if (state.playing) return;
    state.playing = true;
    el["play-icon"].innerHTML = "&#10073;&#10073;";
    el["play-text"].textContent = "Pause";
    el.play.setAttribute("aria-label", "Pause");

    // Restarting from the end is what somebody pressing play there means.
    if (state.step >= scenario().steps.length - 1) goTo(0, true);
    else later(advance, runtimeOf(step()));
  }

  function pause() {
    clearTimers();
    state.playing = false;
    el["play-icon"].innerHTML = "&#9654;";
    el["play-text"].textContent = "Play";
    el.play.setAttribute("aria-label", "Play");
  }

  function select(i, andPlay) {
    state.scenario = i;
    Array.prototype.forEach.call(el.tabs.children, function (tab, n) {
      tab.setAttribute("aria-selected", n === i ? "true" : "false");
    });
    el.blurb.textContent = scenario().blurb;
    buildTrack();
    goTo(0, false);
    if (andPlay) play();
  }

  // ----------------------------------------------------------------- sheet

  function openSheet(id) {
    var sys = SYSTEM[id];
    pause();

    el["sheet-fam"].textContent = FAMILY[sys.family].name;
    el["sheet-name"].textContent = sys.name;
    el["sheet-plats"].textContent = sys.platforms.length
      ? sys.platforms.map(function (p) { return PLATFORM[p].name; }).join("  ·  ")
      : "no external platform";
    el["sheet-does"].textContent = sys.does;
    el["sheet-decision"].textContent = sys.decision;

    el["sheet-in"].textContent = "";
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
      el["sheet-in"].className = "";
    }

    el.sheet.showModal();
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
      if (e.key === "ArrowRight") { e.preventDefault(); el.next.click(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); el.prev.click(); }
      else if (e.key === " " && e.target === document.body) { e.preventDefault(); el.play.click(); }
    });
  }

  /** #po opens on that journey, so a link can point at one of them. */
  function requested() {
    var want = (window.location.hash || "").replace("#", "");
    var at = SCENARIOS.findIndex(function (s) { return s.id === want; });
    return at < 0 ? 0 : at;
  }

  function start() {
    el["stat-systems"].textContent = SYSTEMS.length;
    el["stat-platforms"].textContent = PLATFORMS.length;

    buildTabs();
    buildFamilies();
    buildPractice();
    wire();
    select(requested());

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

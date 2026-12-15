// The register's one figure: a number line with the nominal value, the
// permitted edges, the forbidden zones, the sample and its marks.
// HTML rather than SVG, so every label keeps its type size on a phone, and
// colours come from the stylesheet's classes, so dark mode needs no script.
//
// UE.line(host, spec) draws into an element and redraws it when the page
// is resized. spec:
//   lo, hi      the axis range, in the entry's own unit
//   height      px of the field above the axis (default 96)
//   lanes       number of horizontal lanes the dots stack in (default 1)
//   ticks       [{ v, label, minor }]; labels that would touch are dropped,
//               the first and last kept
//   unit        the axis caption, set under the ticks at the right
//   bands       [{ from, to, strong }]: forbidden zones, tinted stamp red
//   edges       [{ at, label, dash }]: permitted edges, stamp red
//   nominal     { at, label, dash }: the nominal value, ink
//   spans       [{ from, to, edge }]: an allowance, a grey bar on the axis;
//               with edge, a red outline (a window the average must fall in)
//   marks       [{ at, label }]: the sample's statistic (an average), pen blue
//   dots        [{ v, bad, filled, lane }]: one per item sampled
//   r           dot radius in px (default 5); shrinks if a stack runs out of room
"use strict";

const UE = (() => {
  const drawn = new Map();

  function node(tag, cls, parent, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.append(e);
    return e;
  }

  // Top labels sit on as many lines as they need so that none touch.
  function settle(row, items) {
    const lines = [];
    const edge = row.getBoundingClientRect();
    for (const it of items) {
      let box = it.getBoundingClientRect();
      if (box.left < edge.left) { it.style.transform = "none"; it.style.left = "0"; }
      else if (box.right > edge.right) { it.style.transform = "translateX(-100%)"; it.style.left = "100%"; }
      box = it.getBoundingClientRect();
      let k = 0;
      while (lines[k] && lines[k].some((b) => box.left < b.right + 6 && box.right > b.left - 6)) k++;
      (lines[k] = lines[k] || []).push(box);
      it.style.top = k * 17 + "px";
    }
    row.style.height = Math.max(1, lines.length) * 17 + 2 + "px";
  }

  function line(host, spec) {
    drawn.set(host, spec);
    const { lo, hi } = spec;
    const H = spec.height || 96;
    const lanes = spec.lanes || 1;
    const clamp = (v) => Math.min(hi, Math.max(lo, v));
    const f = (v) => (clamp(v) - lo) / (hi - lo);
    const pc = (v) => (100 * f(v)).toFixed(3) + "%";
    host.replaceChildren();
    host.classList.add("nl");
    const width = host.clientWidth || 600;

    // Labels above the field: edges and nominal.
    const top = node("div", "nl-top", host);
    const tops = [];
    const label = (at, text, cls, anchor) => {
      const s = node("span", "nl-tl " + cls, top, text);
      s.style.left = pc(at);
      const a = anchor || (f(at) > 0.6 ? "end" : "start");
      s.classList.add(a);
      tops.push(s);
    };

    const field = node("div", "nl-field", host);
    field.style.height = H + "px";
    for (const b of spec.bands || []) {
      const z = node("i", "nl-band" + (b.strong ? " strong" : ""), field);
      z.style.left = pc(b.from); z.style.width = `calc(${pc(b.to)} - ${pc(b.from)})`;
    }
    if (spec.nominal) {
      const n = spec.nominal;
      node("i", "nl-nom" + (n.dash ? " dash" : ""), field).style.left = pc(n.at);
      if (n.label) label(n.at, n.label, "k", n.anchor);
    }
    for (const e of spec.edges || []) {
      node("i", "nl-edge" + (e.dash ? " dash" : ""), field).style.left = pc(e.at);
      if (e.label) label(e.at, e.label, "r", e.anchor);
    }
    for (const s of spec.spans || []) {
      const z = node("i", "nl-span" + (s.edge ? " edge" : ""), field);
      z.style.left = pc(s.from); z.style.width = `calc(${pc(s.to)} - ${pc(s.from)})`;
    }

    // Dots: binned by pixel column so stacks never overlap, each lane
    // stacking up from its own floor.
    const dots = spec.dots || [];
    if (dots.length) {
      const laneH = H / lanes;
      let r = spec.r || 5;
      const step = Math.max(2 * r + 1, 4);
      const binOf = (v) => Math.round((f(v) * width) / step);
      const counts = new Map();
      for (const d of dots) {
        const key = (d.lane || 0) + ":" + binOf(d.v);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const tallest = Math.max(...counts.values());
      const room = laneH - 8;
      let pitch = 2 * r + 2;
      if (tallest * pitch > room) {
        pitch = room / tallest;
        r = Math.max(1, Math.min(r, pitch / 2 - 0.2));
      }
      const used = new Map();
      for (const d of [...dots].sort((a, b) => a.v - b.v)) {
        const lane = d.lane || 0, bin = binOf(d.v), key = lane + ":" + bin;
        const k = used.get(key) || 0;
        used.set(key, k + 1);
        const dot = node("i", "nl-dot" + (d.bad ? " bad" : d.filled ? " fill" : ""), field);
        dot.style.width = dot.style.height = (2 * r).toFixed(1) + "px";
        dot.style.left = Math.min(width - r, Math.max(r, bin * step)) - r + "px";
        dot.style.bottom = (H - (lane + 1) * laneH + 4 + k * pitch).toFixed(1) + "px";
        if (r < 2.5) dot.classList.add("thin");
      }
    }

    for (const m of spec.marks || []) node("i", "nl-mark", field).style.left = pc(m.at);

    // Axis: tick marks, tick labels, then labels for marks and spans.
    const ax = node("div", "nl-axis", host);
    for (const t of spec.ticks || []) node("i", t.minor ? "minor" : "", ax).style.left = pc(t.v);
    const tl = node("div", "nl-ticks", host);
    const shown = [];
    const ticks = (spec.ticks || []).filter((t) => t.label != null);
    ticks.forEach((t, i) => {
      const s = node("span", "", tl, t.label);
      s.style.left = pc(t.v);
      if (i === 0 && f(t.v) < 0.04) s.classList.add("start");
      if (i === ticks.length - 1 && f(t.v) > 0.96) s.classList.add("end");
      shown.push(s);
    });
    const low = node("div", "nl-low", host);
    for (const m of spec.marks || []) {
      if (!m.label) continue;
      const s = node("span", "pen", low, m.label);
      s.style.left = pc(m.at);
    }
    const unit = spec.unit ? node("span", "nl-unit", low, spec.unit) : null;

    // Drop tick labels that would touch their neighbour (keep the ends).
    const boxes = shown.map((s) => s.getBoundingClientRect());
    const vis = [];
    shown.forEach((s, i) => {
      if (i === shown.length - 1) return;
      const p = vis[vis.length - 1];
      if (p != null && boxes[i].left < boxes[p].right + 6) s.style.visibility = "hidden";
      else vis.push(i);
    });
    const z = shown.length - 1;
    while (z > 0 && vis.length && boxes[z].left < boxes[vis[vis.length - 1]].right + 6) {
      shown[vis.pop()].style.visibility = "hidden";
    }
    settle(top, tops);
    // A mark's label that would touch the axis caption pushes the caption down.
    if (unit) {
      const u = unit.getBoundingClientRect();
      for (const m of low.querySelectorAll(".pen")) {
        const b = m.getBoundingClientRect();
        if (b.right + 6 > u.left && b.left < u.right + 6) { unit.style.top = "18px"; low.style.height = "36px"; }
      }
    }
  }

  let pending = 0;
  addEventListener("resize", () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => { for (const [h, s] of drawn) line(h, s); });
  });

  return { line };
})();

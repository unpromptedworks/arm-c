// Two marks: one filling line, one lot of 200 jars labeled 454 g, inspected
// under the US rule (NIST Handbook 133, Category A, lot 12 to 250) and under
// the European e-mark reference test (UK Packaged Goods Regulations 2006,
// Schedules 2 and 3, from Directive 76/211/EEC; batch of 100 to 500).
"use strict";

const LABEL = 454;

const US = { n: 12, mav: 19.9, scf: 0.635, allowed: 0 };
// TNE: 3% of 454 g = 13.62 g, rounded up to the next 0.1 g (Schedule 3).
const EU = { nCount: 50, nMean: 30, tne: 13.7, scf: 0.503, accept: 3 };
const US_LOW = +(LABEL - US.mav).toFixed(1);       // 434.1
const T1 = +(LABEL - EU.tne).toFixed(1);           // 440.3
const T2 = +(LABEL - 2 * EU.tne).toFixed(1);       // 426.6

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";

function normal() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}
const draw = (mu, sd, n) => Array.from({ length: n }, () => mu + sd * normal());

function meanSd(a) {
  const m = a.reduce((x, y) => x + y, 0) / a.length;
  const s = Math.sqrt(a.reduce((t, w) => t + (w - m) ** 2, 0) / (a.length - 1));
  return [m, s];
}

function inspectUS(jars) {
  const bad = jars.filter((w) => w < US_LOW).length;
  const [mean, s] = meanSd(jars);
  const limit = LABEL - US.scf * s;
  const avgOk = mean >= limit;
  const countOk = bad <= US.allowed;
  return { bad, mean, s, limit, avgOk, countOk, pass: avgOk && countOk };
}

// Schedule 2, para 2.9: the mean sample (30) is drawn from the count sample (50).
function inspectEU(jars) {
  const bad = jars.filter((w) => w < T1).length;
  const t2 = jars.filter((w) => w < T2).length;
  const [mean, s] = meanSd(jars.slice(0, EU.nMean));
  const limit = LABEL - EU.scf * s;
  const avgOk = mean >= limit;
  const countOk = bad <= EU.accept;
  const t2Ok = t2 === 0;
  return { bad, t2, mean, s, limit, avgOk, countOk, t2Ok, pass: avgOk && countOk && t2Ok };
}

function rates(mu, sd, runs) {
  let u = 0, e = 0;
  for (let k = 0; k < runs; k++) {
    if (inspectUS(draw(mu, sd, US.n)).pass) u++;
    if (inspectEU(draw(mu, sd, EU.nCount)).pass) e++;
  }
  return [u / runs, e / runs];
}

function el(name, attrs, text) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  return e;
}

// Draw each SVG at its own pixel width, so its text keeps its size on phones.
function canvas(id, h) {
  const svg = $(id);
  const w = Math.max(280, Math.round(svg.parentNode.clientWidth));
  svg.setAttribute("viewBox", "0 0 " + w + " " + h);
  svg.setAttribute("width", w);
  svg.setAttribute("height", h);
  svg.replaceChildren();
  return w;
}

function colors() {
  const css = getComputedStyle(document.documentElement);
  const g = (v) => css.getPropertyValue(v).trim();
  return { ink: g("--ink"), hair: g("--hair"), pen: g("--pen"), stamp: g("--stamp") };
}

const state = () => ({ mu: +$("mu").value, sd: +$("sd").value });
const sgn = (x, d = 2) => (x < 0 ? "−" : "+") + Math.abs(x).toFixed(d);

function showControls() {
  const { mu, sd } = state();
  $("muOut").textContent = mu.toFixed(1) + " g";
  $("sdOut").textContent = sd.toFixed(1) + " g";
  const give = mu - LABEL;
  $("manyOut").innerHTML = "Your line " + (give >= 0 ? "gives away " : "keeps back ") +
    '<span class="pen mono">' + Math.abs(give).toFixed(1) + " g</span> per jar, on average.";
}

// One strip per rule: 420 to 470 g.
const X0 = 420, X1 = 470;

function drawStrip(id, jars, r, rule) {
  const c = colors();
  const H = rule === "us" ? 124 : 150;
  const W = canvas(id, H);
  const svg = $(id);
  const L = 12, R = W - 12;
  const xs = (w) => L + ((Math.min(Math.max(w, X0), X1) - X0) / (X1 - X0)) * (R - L);
  const base = H - 34;
  const step = W < 460 ? 10 : 5;

  svg.append(el("line", { x1: L, x2: R, y1: base, y2: base, stroke: c.ink }));
  for (let g = X0; g <= X1; g += step) {
    svg.append(el("line", { x1: xs(g), x2: xs(g), y1: base, y2: base + 5, stroke: c.ink }));
    svg.append(el("text", { x: xs(g), y: base + 19, "text-anchor": g === X0 ? "start" : g === X1 ? "end" : "middle" }, String(g)));
  }

  const edges = rule === "us"
    ? [[US_LOW, "MAV " + US_LOW, 1]]
    : [[T1, "T1 " + T1, 1], [T2, "T2 " + T2, 2]];
  edges.forEach(([v, label, k]) => {
    svg.append(el("rect", { x: L, y: 18, width: xs(v) - L, height: base - 18, fill: c.stamp, opacity: 0.07 }));
    svg.append(el("line", { x1: xs(v), x2: xs(v), y1: 16, y2: base, stroke: c.stamp, "stroke-dasharray": k === 1 ? "4 3" : "none" }));
    svg.append(el("text", { x: xs(v) + (k === 2 ? -4 : 4), y: k === 2 ? 26 : 12, "text-anchor": k === 2 ? "end" : "start", style: "fill:" + c.stamp }, label));
  });
  svg.append(el("line", { x1: xs(LABEL), x2: xs(LABEL), y1: 16, y2: base, stroke: c.ink, "stroke-width": 2 }));
  svg.append(el("text", { x: xs(LABEL) + 4, y: 12 }, "454 label"));

  if (!jars) return;

  // The average limit, and the mean sample's average.
  if (r.mean < LABEL) {
    svg.append(el("rect", { x: xs(r.limit), y: base - 10, width: Math.max(1, xs(LABEL) - xs(r.limit)), height: 7, fill: c.hair }));
  }
  svg.append(el("line", { x1: xs(r.mean), x2: xs(r.mean), y1: base - 16, y2: base + 4, stroke: c.pen, "stroke-width": 3 }));
  svg.append(el("text", { x: xs(r.mean), y: base + 32, "text-anchor": "middle", style: "fill:" + c.pen }, "avg"));

  const rows = rule === "us" ? 6 : 10;
  const top = 34, gap = (base - 18 - top) / (rows - 1);
  const sorted = jars.map((w, i) => ({ w, i })).sort((a, b) => a.w - b.w);
  sorted.forEach(({ w, i }, k) => {
    const bad = w < (rule === "us" ? US_LOW : T1);
    const inMean = rule === "us" || i < EU.nMean;
    const col = bad ? c.stamp : c.pen;
    svg.append(el("circle", {
      cx: xs(w), cy: top + (k % rows) * gap, r: rule === "us" ? 5 : 4,
      fill: bad ? c.stamp : inMean && rule === "eu" ? c.pen : "none",
      "fill-opacity": bad ? 1 : 0.35, stroke: col, "stroke-width": 1.6,
    }));
  });
}

function showUS(r) {
  $("u1").textContent = String(r.bad) + " of 12";
  $("u2").textContent = sgn(r.mean - LABEL) + " g";
  $("u3").textContent = (r.limit - LABEL).toFixed(2).replace("-", "−") + " g";
  const st = $("usStamp");
  st.className = "stamp " + (r.pass ? "pass" : "fail");
  st.textContent = r.pass ? "Pass" : "Fail";
  let why;
  if (!r.countOk) why = r.bad + (r.bad === 1 ? " jar is" : " jars are") + " below " + US_LOW + " g; none is allowed.";
  else if (!r.avgOk) why = "Average " + Math.abs(r.mean - LABEL).toFixed(2) + " g short, past the limit of " + (LABEL - r.limit).toFixed(2) + " g.";
  else if (r.mean < LABEL) why = "Average " + Math.abs(r.mean - LABEL).toFixed(2) + " g short, inside the limit of " + (LABEL - r.limit).toFixed(2) + " g.";
  else why = "At or over the label on average, and no jar below " + US_LOW + " g.";
  $("usWhy").textContent = why;
}

function showEU(r) {
  $("e1").textContent = String(r.bad) + " of 50";
  $("e2").textContent = sgn(r.mean - LABEL) + " g";
  $("e3").textContent = (r.limit - LABEL).toFixed(2).replace("-", "−") + " g";
  const st = $("euStamp");
  st.className = "stamp " + (r.pass ? "pass" : "fail");
  st.textContent = r.pass ? "Pass" : "Fail";
  let why;
  if (!r.t2Ok) why = r.t2 + (r.t2 === 1 ? " jar is" : " jars are") + " below " + T2 + " g, which no package may be.";
  else if (!r.countOk) why = r.bad + " jars below " + T1 + " g; at most 3 in 50 are allowed.";
  else if (!r.avgOk) why = "Average of 30 is " + Math.abs(r.mean - LABEL).toFixed(2) + " g short, past the limit of " + (LABEL - r.limit).toFixed(2) + " g.";
  else if (r.mean < LABEL) why = "Average of 30 is " + Math.abs(r.mean - LABEL).toFixed(2) + " g short, inside the limit of " + (LABEL - r.limit).toFixed(2) + " g.";
  else why = "At or over the label on average, and " + r.bad + " of 3 allowed jars below " + T1 + " g.";
  $("euWhy").textContent = why;
}

let last = null;

function shuffle(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function pullOne() {
  const { mu, sd } = state();
  // One lot of 200 jars; each inspector draws its own sample from it.
  const lot = draw(mu, sd, 200);
  const us = shuffle(lot).slice(0, US.n);
  const eu = shuffle(lot).slice(0, EU.nCount);
  last = { us, eu, ru: inspectUS(us), re: inspectEU(eu) };
  paintSamples();
}

function paintSamples() {
  if (!last) { drawStrip("usStrip", null, null, "us"); drawStrip("euStrip", null, null, "eu"); return; }
  drawStrip("usStrip", last.us, last.ru, "us");
  drawStrip("euStrip", last.eu, last.re, "eu");
  showUS(last.ru);
  showEU(last.re);
}

function pullMany() {
  const { mu, sd } = state();
  const [u, e] = rates(mu, sd, 1000);
  showControls();
  $("manyOut").innerHTML += " Of 1,000 lots, <b class=\"pen mono\">" + Math.round(u * 1000).toLocaleString("en-US") +
    "</b> passed the US inspection and <b class=\"pen mono\">" + Math.round(e * 1000).toLocaleString("en-US") + "</b> the European one.";
}

// Two maps of pass probability, one per rule.
const MU = [], SD = [];
for (let m = 449; m <= 457.001; m += 0.5) MU.push(+m.toFixed(1));
for (let s = 0.5; s <= 10.001; s += 0.5) SD.push(+s.toFixed(1));
let grid = null;

function computeGrid() {
  grid = SD.map((sd) => MU.map((mu) => rates(mu, sd, 300)));
}

function drawMap(id, k) {
  const c = colors();
  const H = 284;
  const W = canvas(id, H);
  const svg = $(id);
  const L = 46, T = 8, RW = 46;
  const CW = (W - L - RW) / MU.length, CH = (H - T - 52) / SD.length;
  const { mu, sd } = state();

  SD.forEach((s, j) => {
    MU.forEach((m, i) => {
      const p = grid[j][i][k];
      const rect = el("rect", {
        x: L + i * CW, y: T + (SD.length - 1 - j) * CH, width: CW - 1, height: CH - 1,
        fill: c.ink, "fill-opacity": (0.04 + 0.86 * p).toFixed(3),
      });
      rect.append(el("title", {}, m + " g, spread " + s + " g: " + Math.round(p * 100) + "% pass"));
      svg.append(rect);
    });
    if (s % 2 === 0 || s === 0.5) {
      svg.append(el("text", { x: L - 6, y: T + (SD.length - 1 - j) * CH + CH / 2 + 4, "text-anchor": "end" }, s.toFixed(s % 1 ? 1 : 0)));
    }
  });
  MU.forEach((m, i) => {
    if (m % 2 === 1) svg.append(el("text", { x: L + i * CW + CW / 2, y: T + SD.length * CH + 15, "text-anchor": "middle" }, String(m)));
  });
  const xl = L + MU.indexOf(LABEL) * CW + CW / 2;
  svg.append(el("line", { x1: xl, x2: xl, y1: T - 4, y2: T + SD.length * CH + 2, stroke: c.stamp, "stroke-width": 2 }));
  svg.append(el("text", { x: L + (MU.length * CW) / 2, y: T + SD.length * CH + 32, "text-anchor": "middle" }, "average fill, g (red: the 454 g label)"));
  svg.append(el("text", { x: 12, y: T + (SD.length * CH) / 2, transform: "rotate(-90 12 " + (T + (SD.length * CH) / 2) + ")", "text-anchor": "middle" }, "spread, g"));

  const lx = L + MU.length * CW + 8;
  [0, 0.5, 1].forEach((p, n) => {
    svg.append(el("rect", { x: lx, y: T + n * 20, width: 12, height: 12, fill: c.ink, "fill-opacity": (0.04 + 0.86 * p).toFixed(3) }));
    svg.append(el("text", { x: lx + 16, y: T + n * 20 + 10 }, Math.round(p * 100) + "%"));
  });

  const i = MU.indexOf(mu), j = SD.indexOf(sd);
  if (i >= 0 && j >= 0) {
    svg.append(el("rect", {
      x: L + i * CW - 2, y: T + (SD.length - 1 - j) * CH - 2, width: CW + 3, height: CH + 3,
      fill: "none", stroke: c.pen, "stroke-width": 3,
    }));
  }
}

function paintMaps() {
  if (!grid) return;
  drawMap("usMap", 0);
  drawMap("euMap", 1);
}

$("mu").addEventListener("input", () => { showControls(); paintMaps(); });
$("sd").addEventListener("input", () => { showControls(); paintMaps(); });
$("one").addEventListener("click", pullOne);
$("many").addEventListener("click", pullMany);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { paintMaps(); paintSamples(); });
let rz = 0;
addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { paintMaps(); paintSamples(); }, 150); });

showControls();
pullOne();
computeGrid();
paintMaps();

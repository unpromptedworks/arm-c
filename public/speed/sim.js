// The needle and the camera: a car's speedometer, allowed by UN Regulation
// No. 39 to read high but never low, passes a German speed camera whose
// error limit is taken off its reading before the speed is counted.
"use strict";

// UN R39 (Revision 1, OJ L 120, 13.5.2010): 0 <= V1 - V2 <= 0.1 V2 + c,
// V1 indicated, V2 true. c = 4 km/h at type approval (para. 5.3);
// 6 km/h for cars and lorries in conformity of production (Annex 3).
const METERS = {
  exact: { a: 0, c: 0, name: "an exact speedometer" },
  approval: { a: 0.1, c: 4, name: "a speedometer at the approval edge" },
  production: { a: 0.1, c: 6, name: "a speedometer at the production edge" },
};

// PTB (2016): error limit +/-3 km/h up to a calibrated reading of 100 km/h,
// 3 % of the reading above. The whole limit is deducted.
const deduction = (m) => (m <= 100 ? 3 : 0.03 * m);

// PTB (2016) measured a typical device against its reference on 5,136
// passes: it truncates the decimals (mean -0.5 km/h) and the differences
// have a standard deviation of 0.30 km/h. Truncation alone gives 0.29, so
// the device's own scatter here is about 0.08 km/h.
const SCATTER = 0.08;

function normal() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

const trueFromNeedle = (n, m) => (n - m.c) / (1 + m.a);
const needleFromTrue = (v, m) => (1 + m.a) * v + m.c;

// The lowest whole-number camera reading that counts as over the limit.
function firstCharged(limit) {
  let r = limit;
  while (r - deduction(r) <= limit) r++;
  return r;
}

if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const fmt = (x, d = 1) => x.toFixed(d).replace("-", "−");
  const limitEl = $("limit"), needleEl = $("needle");

  const meter = () => METERS[document.querySelector('input[name="meter"]:checked').value];
  const lim = () => parseInt(limitEl.value, 10);

  function setNeedleRange() {
    const L = lim();
    needleEl.min = L - 5;
    needleEl.max = L + 20;
  }

  function place(id, v, lo, span) {
    const p = Math.max(0, Math.min(100, ((v - lo) / span) * 100));
    $(id).style.left = p + "%";
    $(id).classList.toggle("off", v < lo || v > lo + span);
  }

  function draw() {
    const L = lim(), n = parseFloat(needleEl.value), m = meter();
    $("needleOut").textContent = n + " km/h";
    const lo = L - 10, span = 30;
    // ticks
    $("ticks").innerHTML = [0, 5, 10, 15, 20, 25, 30]
      .map((k, i) => `<span style="left:${(k / span) * 100}%">${lo + k}${i === 6 ? "&nbsp;km/h" : ""}</span>`)
      .join("");
    for (const id of ["nN", "nT", "nC", "nK"]) $(id).style.left = (10 / span) * 100 + "%";

    const v = trueFromNeedle(n, m);
    const reading = Math.floor(v + SCATTER * normal());
    const counted = reading - deduction(reading);
    const over = counted > L;

    // band of true speeds the rule allows behind this needle (production edge to exact)
    const vlo = trueFromNeedle(n, METERS.production);
    const a = Math.max(0, ((vlo - lo) / span) * 100), b = Math.min(100, ((n - lo) / span) * 100);
    $("band").style.left = a + "%";
    $("band").style.width = Math.max(0, b - a) + "%";

    place("fN", n, lo, span);
    place("fT", v, lo, span);
    place("fC", reading, lo, span);
    place("fK", counted, lo, span);
    $("vN").textContent = n + " km/h";
    $("vT").textContent = fmt(v) + " km/h";
    $("vC").textContent = reading + " km/h";
    $("vK").textContent = fmt(counted, counted % 1 ? 2 : 0) + " km/h";
    $("bandLab").textContent = fmt(vlo) + " to " + n;
    $("dedLab").textContent = reading <= 100 ? "3 km/h" : "3% of " + reading + ", " + fmt(deduction(reading), 2) + " km/h";

    const st = $("stK");
    st.className = "stamp " + (over ? "fail" : "pass");
    st.textContent = over ? "Over" : "Not over";
    const fc = firstCharged(L);
    $("verdict").textContent = over
      ? "Counted at " + fmt(counted, counted % 1 ? 2 : 0) + " km/h in a " + L + " zone: over the limit by " + fmt(counted - L, counted % 1 ? 2 : 0) + " km/h."
      : "Counted at " + fmt(counted, counted % 1 ? 2 : 0) + " km/h in a " + L + " zone: not over. The camera counts a car as over only from a reading of " + fc + " km/h; with " + m.name + ", that is a needle of about " + fmt(needleFromTrue(fc, m)) + ".";
    $("stN").className = "stamp " + (n > L ? "fail" : "pass");
    $("stN").textContent = n > L ? "Over" : "Not over";
  }

  function table() {
    $("edges").innerHTML = [30, 50, 70, 100, 120]
      .map((L) => {
        const fc = firstCharged(L);
        return `<tr${L === lim() ? ' class="this"' : ""}><td class="num">${L}</td>` +
          `<td class="num">${fmt(trueFromNeedle(L, METERS.approval))}</td>` +
          `<td class="num">${fmt(trueFromNeedle(L, METERS.production))}</td>` +
          `<td class="num">${fc}</td>` +
          `<td class="num">${fmt(needleFromTrue(fc, METERS.approval))}</td>` +
          `<td class="num">${fmt(needleFromTrue(fc, METERS.production))}</td></tr>`;
      })
      .join("");
  }

  limitEl.addEventListener("change", () => {
    const L = lim();
    setNeedleRange();
    needleEl.value = L + 14;
    table();
    draw();
  });
  needleEl.addEventListener("input", draw);
  for (const r of document.querySelectorAll('input[name="meter"]')) r.addEventListener("change", draw);
  $("again").addEventListener("click", draw);
  setNeedleRange();
  table();
  draw();
}

if (typeof module !== "undefined") module.exports = { METERS, deduction, firstCharged, trueFromNeedle, needleFromTrue };

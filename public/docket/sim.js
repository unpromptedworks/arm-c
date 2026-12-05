// Form UE-4: step through the docket's dated entries and show the distance
// window in force after each, for three rules from the same code.
// Values from the sources in box 8.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var AX = 6; // axis runs from -6% to +6%

  function taxi(y, worn) {
    if (y < 1965) return { lo: -4, hi: worn ? 1 : 0,
      note: worn ? "Worn tires, road test: up to 1% too much distance, 4% too little." : "Tires not worn: no error the cab's way at all; 4% the passenger's way.",
      who: "Officials, 1929 or earlier" };
    return { lo: -4, hi: 1, note: "1% too much on any tires, 4% too little. Unchanged since 1965.",
      who: "Adopted 1965, no debate on record" };
  }
  function odo(y, worn) {
    if (y < 1930) return null;
    if (y < 1963) return { lo: -4, hi: worn ? 1 : 0, note: "The taximeter's window, adopted for odometers in 1930.", who: "Officials" };
    if (y < 1964) return { lo: -4, hi: 2, note: "4% too little, 2% too much: the committee's 6% band, where the carmakers had said 5% would do.", who: "Committee, over the carmakers' request to wait" };
    return { lo: -3.75, hi: 3.75, note: "3.75% either way, any tires (as printed through 1971; later editions not traced here).", who: "Bureau and carmakers, jointly" };
  }
  function app(y) {
    if (y < 2017) return null;
    return { lo: -2.5, hi: 2.5, note: "2.5% either way. Tentative: not intended to be enforced.", who: "Work group with Uber and Lyft" };
  }

  // What each docket entry changed, row by row.
  var CHANGED = {
    1929: { taxi: "First printed" },
    1930: { odo: "New code" },
    1955: {},
    1962: {},
    1963: { odo: "Changed" },
    1964: { odo: "Changed" },
    1965: { taxi: "Changed" },
    2017: { app: "New code" }
  };
  var SUMMARY = {
    1929: "The taximeter code as first printed.",
    1930: "Odometers get a code, with the taximeter's tolerances.",
    1955: "No window changes. The code defines a worn tire.",
    1962: "No window changes. The officials give their reason for the lean.",
    1963: "The odometer gets its own window; the taximeter's is kept.",
    1964: "The odometer's window is centred and widened.",
    1965: "The taximeter's 1% becomes general.",
    2017: "Ride-hail apps get a tentative code."
  };

  var items = document.querySelectorAll("#docket li");
  var years = [];
  for (var i = 0; i < items.length; i++) years.push(+items[i].getAttribute("data-y"));
  var stops = document.querySelectorAll(".stops button");
  var idx = years.indexOf(1962);

  function pos(v) { return ((v + AX) / (2 * AX)) * 100; }
  function fmt(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + "%"; }

  function draw(key, r, emptyNote, flag) {
    var win = $(key + "Win"), f = $(key + "Flag");
    f.textContent = flag || "Unchanged";
    f.className = "flag" + (flag ? " on" : "");
    if (!r) {
      win.style.display = "none";
      $(key + "Note").textContent = emptyNote;
      $(key + "V").textContent = "no code";
      $(key + "W").textContent = "";
      f.textContent = "";
      return;
    }
    win.style.display = "";
    win.style.left = pos(r.lo) + "%";
    win.style.width = (pos(r.hi) - pos(r.lo)) + "%";
    win.classList.toggle("shut", r.hi === 0);
    $(key + "Note").textContent = r.note;
    $(key + "V").textContent = fmt(r.lo) + " to " + fmt(r.hi);
    $(key + "W").textContent = r.who;
  }

  function update() {
    var y = years[idx], worn = $("worn").checked, ch = CHANGED[y] || {};
    $("yearOut").textContent = y;
    $("yearSum").textContent = SUMMARY[y] || "";
    draw("taxi", taxi(y, worn), "", ch.taxi);
    draw("odo", odo(y, worn), "No odometer code until 1930.", ch.odo);
    draw("app", app(y), "No code for ride-hail apps until 2017.", ch.app);
    for (var i = 0; i < items.length; i++) items[i].classList.toggle("now", i === idx);
    for (var j = 0; j < stops.length; j++) stops[j].setAttribute("aria-pressed", String(+stops[j].getAttribute("data-y") === y));
    $("prev").disabled = idx === 0;
    $("next").disabled = idx === years.length - 1;
  }

  $("worn").addEventListener("change", update);
  $("prev").addEventListener("click", function () { if (idx > 0) { idx--; update(); } });
  $("next").addEventListener("click", function () { if (idx < years.length - 1) { idx++; update(); } });
  for (var k = 0; k < stops.length; k++) {
    stops[k].addEventListener("click", function () {
      idx = years.indexOf(+this.getAttribute("data-y"));
      update();
    });
  }
  update();
})();

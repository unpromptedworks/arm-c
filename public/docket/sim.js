// Form UE-4: the distance window in force in a chosen year, for three
// rules from the same code. Values from the sources in box 8.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var AX = 6; // axis runs from -6% to +6%

  // Each rule: list of periods {from, to, lo, hi(worn?), note, who}.
  function taxi(y, worn) {
    if (y < 1965) return { lo: -4, hi: worn ? 1 : 0,
      note: worn ? "Worn tires: up to 1% too much distance, 4% too little." : "New tires: no error the cab's way at all; 4% the passenger's way.",
      who: "Officials, 1929 or earlier" };
    return { lo: -4, hi: 1, note: "1% too much on any tires, 4% too little. Unchanged since 1965.",
      who: "Adopted 1965, no debate on record" };
  }
  function odo(y, worn) {
    if (y < 1930) return null;
    if (y < 1963) return { lo: -4, hi: worn ? 1 : 0, note: "The taximeter's window, since 1930.", who: "Officials" };
    if (y < 1964) return { lo: -4, hi: 2, note: "4% too little, 2% too much: the committee's band, wider than the carmakers asked.", who: "Committee, over the carmakers' request to wait" };
    if (y <= 1971) return { lo: -3.75, hi: 3.75, note: "3.75% either way, any tires.", who: "Bureau and carmakers, jointly" };
    return { lo: -3.75, hi: 3.75, note: "3.75% either way (as in 1971; later editions not traced here).", who: "Bureau and carmakers, jointly", faint: true };
  }
  function app(y) {
    if (y < 2017) return null;
    return { lo: -2.5, hi: 2.5, note: "2.5% either way. Tentative: not intended to be enforced.", who: "Work group with Uber and Lyft" };
  }

  function pos(v) { return ((v + AX) / (2 * AX)) * 100; }
  function fmt(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + "%"; }

  function draw(key, r, emptyNote) {
    var win = $(key + "Win");
    if (!r) {
      win.style.display = "none";
      $(key + "Note").textContent = emptyNote;
      $(key + "V").textContent = "no code";
      $(key + "W").textContent = "";
      return;
    }
    win.style.display = "";
    win.style.left = pos(r.lo) + "%";
    win.style.width = (pos(r.hi) - pos(r.lo)) + "%";
    win.style.opacity = r.faint ? "0.4" : "";
    win.classList.toggle("shut", r.hi === 0);
    $(key + "Note").textContent = r.note;
    $(key + "V").textContent = fmt(r.lo) + " to " + fmt(r.hi);
    $(key + "W").textContent = r.who;
  }

  function update() {
    var y = +$("year").value, worn = $("worn").checked;
    $("yearOut").textContent = y;
    draw("taxi", taxi(y, worn), "");
    draw("odo", odo(y, worn), "No odometer code until 1930.");
    draw("app", app(y), "No code for ride-hail apps until 2017.");
    var items = document.querySelectorAll("#docket li"), cur = null;
    for (var i = 0; i < items.length; i++) {
      var iy = +items[i].getAttribute("data-y");
      items[i].classList.remove("now");
      if (iy <= y) cur = items[i];
    }
    if (cur) cur.classList.add("now");
  }

  $("year").addEventListener("input", update);
  $("worn").addEventListener("change", update);
  var bs = document.querySelectorAll("button[data-y]");
  for (var j = 0; j < bs.length; j++) {
    bs[j].addEventListener("click", function () {
      $("year").value = this.getAttribute("data-y");
      update();
    });
  }
  update();
})();

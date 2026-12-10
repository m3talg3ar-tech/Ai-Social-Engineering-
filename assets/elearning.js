// e-Learning player: CyberBOT 2.0 (work sample). No external dependencies.
(function () {
  "use strict";
  var screens = Array.prototype.slice.call(document.querySelectorAll(".screen"));
  var arcItems = Array.prototype.slice.call(document.querySelectorAll("#arc li"));
  var stageOrder = arcItems.map(function (li) { return li.dataset.stage; });
  var bar = document.getElementById("bar");
  var back = document.getElementById("back");
  var next = document.getElementById("next");
  var count = document.getElementById("count");
  var gates = {}; // gate name -> true when satisfied
  var current = 0;
  var STORE = "aiSE-elearning-v1";

  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function save(patch) {
    var data = load();
    for (var k in patch) data[k] = patch[k];
    try { localStorage.setItem(STORE, JSON.stringify(data)); } catch (e) { /* storage unavailable: fine */ }
  }

  function show(i, focus) {
    current = Math.max(0, Math.min(screens.length - 1, i));
    screens.forEach(function (s, n) { s.classList.toggle("active", n === current); });
    var stage = screens[current].dataset.stage;
    var idx = stageOrder.indexOf(stage);
    arcItems.forEach(function (li, n) {
      li.classList.toggle("now", n === idx);
      li.classList.toggle("done", idx > -1 && n < idx);
      if (n === idx) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    bar.style.width = Math.round((current / (screens.length - 1)) * 100) + "%";
    count.textContent = "Screen " + (current + 1) + " of " + screens.length;
    back.disabled = current === 0;
    next.hidden = current === screens.length - 1;
    updateGate();
    if (current === screens.length - 1) {
      document.getElementById("doneBadge").hidden = false;
      save({ completed: true });
    }
    save({ screen: current });
    if (focus) {
      var h = screens[current].querySelector("h2");
      if (h) h.focus();
      window.scrollTo({ top: 0 });
    }
  }

  function updateGate() {
    var g = screens[current].dataset.gate;
    var open = !g || gates[g];
    next.disabled = !open;
    next.title = open ? "" : "Complete the activity on this screen to continue";
  }

  back.addEventListener("click", function () { show(current - 1, true); });
  next.addEventListener("click", function () { show(current + 1, true); });
  document.querySelectorAll("[data-next]").forEach(function (b) {
    b.addEventListener("click", function () { show(current + 1, true); });
  });

  // OSINT sources
  var srcs = document.querySelectorAll("#sources .src");
  var srcCount = document.getElementById("srcCount");
  srcs.forEach(function (b) {
    b.addEventListener("click", function () {
      b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") === "true" ? "false" : "true");
      b.dataset.seen = "1";
      var seen = document.querySelectorAll('#sources .src[data-seen="1"]').length;
      srcCount.textContent = "(" + seen + " of " + srcs.length + " explored)";
    });
  });

  // Decisions: any choice can be explored; the best one unlocks Next
  document.querySelectorAll(".choices").forEach(function (group) {
    var fb = group.parentElement.querySelector(".feedback");
    var name = group.dataset.decision;
    group.querySelectorAll(".choice").forEach(function (c) {
      c.addEventListener("click", function () {
        group.querySelectorAll(".choice").forEach(function (o) {
          o.classList.remove("picked-good", "picked-mid", "picked-bad");
          o.setAttribute("aria-pressed", "false");
        });
        var grade = c.dataset.grade;
        c.classList.add("picked-" + grade);
        c.setAttribute("aria-pressed", "true");
        var label = grade === "good" ? "Best choice. " : grade === "mid" ? "Close, but not quite. " : "Not safe. ";
        var cls = grade === "good" ? "good" : grade === "mid" ? "" : "bad";
        fb.innerHTML = "";
        var box = document.createElement("div");
        box.className = "callout " + cls;
        var p = document.createElement("p");
        var strong = document.createElement("strong");
        strong.textContent = label;
        p.appendChild(strong);
        p.appendChild(document.createTextNode(c.dataset.fb.replace(/^Not safe\. /, "")));
        box.appendChild(p);
        if (grade !== "good") {
          var p2 = document.createElement("p");
          p2.className = "small";
          p2.textContent = "Try another option to find the safest move.";
          box.appendChild(p2);
        }
        fb.appendChild(box);
        if (grade === "good") { gates[name] = true; updateGate(); }
        var picks = load().picks || {};
        if (!picks[name]) { picks[name] = grade; save({ picks: picks }); } // first answer, for evaluation
      });
    });
  });

  // Consequence tabs (keyboard: arrow keys)
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(t) {
    tabs.forEach(function (o) {
      var on = o === t;
      o.setAttribute("aria-selected", on ? "true" : "false");
      o.tabIndex = on ? 0 : -1;
      document.getElementById(o.getAttribute("aria-controls")).hidden = !on;
    });
    t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        selectTab(tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]);
      }
    });
  });

  // PAUSE cards
  document.querySelectorAll("#pause .pcard").forEach(function (b) {
    b.addEventListener("click", function () {
      b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") === "true" ? "false" : "true");
    });
  });

  // Sort activity
  var items = Array.prototype.slice.call(document.querySelectorAll("#sort .sort-item"));
  var sortCount = document.getElementById("sortCount");
  var sortDone = document.getElementById("sortDone");
  items.forEach(function (it) {
    it.querySelectorAll("[data-pick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var right = b.dataset.pick === it.dataset.answer;
        it.classList.add("answered");
        it.classList.toggle("right", right);
        it.classList.toggle("wrong", !right);
        var why = it.querySelector(".why");
        why.textContent = (right ? "✓ Correct. " : "✗ Not quite. ") + why.textContent.replace(/^[✓✗] (Correct|Not quite)\. /, "");
        it.querySelectorAll("[data-pick]").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        var answered = items.filter(function (x) { return x.classList.contains("answered"); }).length;
        var correct = items.filter(function (x) { return x.classList.contains("right"); }).length;
        sortCount.textContent = "(" + answered + " of " + items.length + " answered)";
        if (answered === items.length) {
          gates.sort = true; updateGate();
          sortDone.innerHTML = "";
          var box = document.createElement("div");
          box.className = "callout " + (correct === items.length ? "good" : "navy");
          box.innerHTML = "<p><strong>" + correct + " of " + items.length + " correct.</strong> Notice the pattern: everything that <em>looks</em> authentic can be faked. The red flags are about <em>pressure and process</em>.</p>";
          sortDone.appendChild(box);
          save({ sortScore: correct });
        }
      });
    });
  });

  // Quiz
  var quiz = document.getElementById("quiz");
  quiz.addEventListener("submit", function (e) {
    e.preventDefault();
    var qs = quiz.querySelectorAll(".q");
    var answered = 0, right = 0;
    qs.forEach(function (q, i) {
      var pick = quiz.querySelector('input[name="q' + (i + 1) + '"]:checked');
      var fb = q.querySelector(".qfb");
      fb.innerHTML = "";
      if (!pick) return;
      answered++;
      var ok = pick.value === q.dataset.correct;
      if (ok) right++;
      var div = document.createElement("div");
      div.className = "callout " + (ok ? "good" : "bad");
      div.innerHTML = "<p><strong>" + (ok ? "Correct." : "Not quite.") + "</strong> </p>";
      div.firstChild.appendChild(document.createTextNode(q.dataset.fb));
      fb.appendChild(div);
    });
    var score = document.getElementById("score");
    if (answered < qs.length) {
      score.textContent = "Answer all " + qs.length + " questions (" + answered + " done).";
      return;
    }
    score.textContent = "Score: " + right + " / " + qs.length + (right >= 4 ? " · Passed" : " · Review the feedback and try again");
    if (right >= 4) { gates.quiz = true; updateGate(); }
    save({ quizScore: right });
  });

  // Reflection (saved locally in this browser)
  var saved = load();
  document.querySelectorAll("[data-save]").forEach(function (t) {
    var key = t.dataset.save;
    if (saved.reflection && saved.reflection[key]) t.value = saved.reflection[key];
    t.addEventListener("input", function () {
      var r = load().reflection || {};
      r[key] = t.value;
      save({ reflection: r });
    });
  });

  // Keyboard shortcuts: Alt+→ / Alt+← for next/back
  document.addEventListener("keydown", function (e) {
    if (!e.altKey) return;
    if (e.key === "ArrowRight" && !next.disabled && !next.hidden) { show(current + 1, true); }
    if (e.key === "ArrowLeft" && !back.disabled) { show(current - 1, true); }
  });

  show(0, false);
})();

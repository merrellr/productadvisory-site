/* The six PM framework toolkits: the page (rice-scoring, moscow-prioritization, kano-model, aarrr-funnel,
   jobs-to-be-done, swot-analysis). One script draws any of them from its definition in pm-kits-core.js; the page
   says which with <div id="pmkit" data-kit="rice">.

   Saving works like a ticket tracker: results update as you type, and the work is saved when you leave a field
   (blur), when you add or remove a row, or after a short pause. The status beside the title says Saving, Saved or
   Couldn't save with a Retry button. On the public page it is kept in this browser; inside Product Advisory
   Learning (embedded) each change is handed to Learning, which saves it to the person's account (save.js). */
(function () {
  "use strict";
  var C = window.PMKitsCore, root = document.getElementById("pmkit");
  if (!C || !root) return;
  var KIT = root.getAttribute("data-kit"), kit = C.KITS[KIT];
  if (!kit) return;
  var KEY = "pa_pmkit_" + KIT, EMBED = !!(window.PASave && PASave.embedded);
  var $ = function (sel) { return root.querySelector(sel); };
  var state, dirty = false, saveTimer = 0, paintTimer = 0;

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function track(name, extra) {
    var p = Object.assign({ tool: KIT }, extra || {});
    try { if (window.gtag) window.gtag("event", name, p); } catch (e) { /* no analytics */ }
    if (window.PAEvent) window.PAEvent(name, p);
  }
  function fmt(n) { return n == null ? "" : Number(n).toLocaleString(undefined, { maximumFractionDigits: 1 }); }

  /* ---------------------------------------------------------------- saving: Saving, Saved, Couldn't save (Retry) */
  function store(v) { return window.PASave ? PASave.store(KEY, v) : null; }
  function setStatus(s, text) {
    var el = $("#pk-status");
    if (!el) return;
    el.setAttribute("data-s", s);
    $("#pk-status-text").textContent = text;
    $("#pk-retry").hidden = s !== "error";
  }
  function persist() {
    clearTimeout(saveTimer);
    if (!dirty) return;
    setStatus("saving", "Saving…");
    var data = JSON.stringify(state);
    if (window.PASave) PASave.changed(KIT, function () { return { data: C.encode(state), title: state.title, summary: C.summary(state) }; });
    if (EMBED) { dirty = false; setStatus("saved", "Saved"); return; }
    var ok = true;
    try { localStorage.setItem(KEY, data); ok = localStorage.getItem(KEY) === data; } catch (e) { ok = false; }
    if (ok) { dirty = false; setTimeout(function () { if (!dirty) setStatus("saved", "Saved in this browser"); }, 250); }
    else setStatus("error", "Couldn't save in this browser");
  }
  // typing: mark it, and save after a pause in case they never leave the field; leaving a field saves at once
  function touched(now) {
    dirty = true;
    clearTimeout(saveTimer);
    if (now) persist();
    else { setStatus("editing", "Editing"); saveTimer = setTimeout(persist, 2500); }
  }

  function usePick(pick) {
    state = C.blank(KIT); state.title = pick.title; state.d.sayNo = pick.sayNo;
    dirty = true; persist(); track("pmkit_from_selector");
  }
  function offerPick(pick) {
    var box = document.createElement("div");
    box.className = "card pk-pick"; box.id = "pk-pick"; box.setAttribute("role", "region"); box.setAttribute("aria-label", "Answers from the framework selector");
    box.innerHTML = "<p><b>You came from the framework selector" + (pick.title ? " with " + esc(pick.title) : "") + ".</b> You already have a " + esc(kit.noun) + " in this browser.</p>" +
      '<div class="btn-row"><button type="button" class="btn sm" data-pk="pick-new">Start a new one with my answers</button><button type="button" class="btn sm ghost" data-pk="pick-keep">Keep the one I have</button></div>';
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.getAttribute("data-pk") === "pick-new") { if (window.PASave) PASave.forget(KIT); usePick(pick); paintAll(); $("#pk-title").focus(); }
      box.remove();
    });
    root.insertBefore(box, root.firstChild);
  }

  /* ---------------------------------------------------------------- load: a shared link, else this browser, else blank */
  function load() {
    var h = window.PASave ? PASave.readHash("k") : null, shared = h ? C.decode(KIT, h.data) : null, saved = null;
    try { var raw = store(); saved = raw ? C.normalize(KIT, JSON.parse(raw)) : null; } catch (e) { saved = null; }
    if (shared) {
      history.replaceState(null, "", location.pathname + location.search);
      if (!saved || !C.hasWork(saved) || window.confirm("Open the shared " + kit.noun + "? It replaces the one saved in this browser.")) {
        state = shared; dirty = true; persist();
        if (window.PASave) { PASave.remember(KIT, h.doc); PASave.noteShared(root, '[data-pk="save"]', h.doc); }
        track("pmkit_open_shared"); return;
      }
    }
    // from the Question First selector: a new one, with its name and the say no note filled in
    var qh = !shared && window.PASave ? PASave.readHash("q") : null, pick = qh && window.PMSelectorCore ? PMSelectorCore.readHandoff(qh.data) : null;
    if (qh) history.replaceState(null, "", location.pathname + location.search);
    if (pick && (!saved || !C.hasWork(saved))) { usePick(pick); return; }
    if (pick) offerPick(pick);   // work is already here: ask on the page, not in a dialog
    state = saved || (window.PASave && PASave.start === "example" ? C.fromExample(KIT) : C.blank(KIT));
    setStatus(saved ? "saved" : "idle", saved ? (EMBED ? "Saved" : "Saved in this browser") : "Saves as you go");
  }

  /* ---------------------------------------------------------------- the editor, drawn from the definition */
  function control(col, value, attrs, label) {
    var a = Object.keys(attrs).map(function (k) { return " " + k + '="' + esc(attrs[k]) + '"'; }).join("");
    if (col.type === "select") {
      var opts = (col.blank != null ? '<option value="">' + esc(col.blank) + "</option>" : "") +
        col.opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("");
      return "<select" + a + ' aria-label="' + esc(label) + '">' + opts + "</select>";
    }
    if (col.type === "area") return "<textarea rows=\"2\"" + a + ' maxlength="' + (col.max || 300) + '" aria-label="' + esc(label) + '"' + (col.ph ? ' placeholder="' + esc(col.ph) + '"' : "") + ">" + esc(value) + "</textarea>";
    var type = col.type === "number" ? "number" : col.type === "date" ? "date" : "text";
    var extra = col.type === "number" ? ' inputmode="decimal" min="' + (col.min == null ? 0 : col.min) + '" max="' + (col.max == null ? "" : col.max) + '" step="' + (col.step || "any") + '"' : col.max ? ' maxlength="' + col.max + '"' : "";
    return '<input type="' + type + '"' + a + extra + ' value="' + esc(value == null ? "" : value) + '" aria-label="' + esc(label) + '"' + (col.ph ? ' placeholder="' + esc(col.ph) + '"' : "") + ">";
  }
  function fieldHtml(col, value, scope) {
    var id = "pk-" + scope + "-" + col.k;
    return '<div class="field pk-field' + (col.type === "area" ? " pk-wide" : "") + '"><label for="' + id + '">' + esc(col.label) + "</label>" +
      control(col, value, { id: id, "data-scope": scope, "data-k": col.k }, col.label).replace(/ aria-label="[^"]*"/, "") + "</div>";
  }
  function paintFields() {
    var box = $("#pk-fields");
    box.innerHTML = kit.fields.map(function (c) { return fieldHtml(c, state.f[c.k], "f"); }).join("");
  }
  function rowName(L, r, i) {
    if (L.fixed) return L.fixed[i][1];
    var first = L.cols[0], v = r[first.k];
    if (first.type === "select") { var o = first.opts.filter(function (x) { return String(x[0]) === String(v); })[0]; return (L.label.replace(/s$/, "") + " " + (i + 1)) + (o ? ": " + o[1] : ""); }
    return v ? v : L.label.replace(/ and .*$/, "").replace(/ies$/, "y").replace(/s$/, "") + " " + (i + 1);
  }
  function paintList(L) {
    var box = root.querySelector('[data-list-box="' + L.k + '"]'), rows = state.l[L.k];
    var html = rows.map(function (r, i) {
      var name = rowName(L, r, i);
      return '<div class="pk-row" role="group" aria-label="' + esc(name) + '">' +
        (L.fixed ? '<h4 class="pk-row-h">' + esc(name) + "</h4>" : "") +
        L.cols.map(function (c) {
          return '<label class="pk-cell' + (c.wide ? " pk-wide" : "") + '"><span class="pk-lbl">' + esc(c.label) + "</span>" +
            control(c, r[c.k], { "data-list": L.k, "data-i": i, "data-k": c.k }, c.label + ", " + name).replace(/ aria-label="[^"]*"/, "") + "</label>";
        }).join("") +
        (L.fixed ? "" : '<button type="button" class="pk-x" data-rm="' + L.k + '" data-i="' + i + '" aria-label="Remove ' + esc(name) + '">×</button>') + "</div>";
    }).join("");
    box.innerHTML = html || '<p class="muted">Nothing here yet.</p>';
    var add = root.querySelector('[data-add="' + L.k + '"]');
    if (add) add.disabled = rows.length >= L.max;
  }
  // each list: its heading, the Kano answer helper above the Kano counts, the rows and an Add button
  function buildLists() {
    $("#pk-lists").innerHTML = kit.lists.map(function (L) {
      return '<h3 class="pk-list-h">' + esc(L.label) + "</h3>" + (KIT === "kano" ? '<div class="pk-kano card tint" id="pk-kano" role="group" aria-label="Count one answer"></div>' : "") +
        '<div class="pk-rows" data-list-box="' + L.k + '"></div>' +
        (L.add ? '<div class="btn-row"><button type="button" class="btn sm ghost" data-add="' + L.k + '">+ ' + esc(L.add) + "</button></div>" : "");
    }).join("");
  }
  function paintLists() { kit.lists.forEach(paintList); }
  function paintDecision() { $("#pk-decision").innerHTML = C.DECISION.map(function (c) { return fieldHtml(c, state.d[c.k], "d"); }).join(""); }
  function paintKanoHelper() {
    var box = $("#pk-kano");
    if (!box) return;
    var feats = state.l.features.map(function (f, i) { return [i, f.name || "Feature " + (i + 1)]; });
    var sel = function (id, opts, label) { return '<label class="pk-cell"><span class="pk-lbl">' + esc(label) + '</span><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + "</option>"; }).join("") + "</select></label>"; };
    box.innerHTML = '<div class="pk-row pk-kano-row">' + sel("pk-kf", feats, "Feature") +
      sel("pk-kyes", C.KANO_ANS, "If it has this feature, they said") + sel("pk-kno", C.KANO_ANS, "If it does not, they said") +
      '<button type="button" class="btn sm" data-pk="kano-add">Count this answer</button></div><p class="form-status" id="pk-kano-out" role="status"></p>';
  }

  /* ---------------------------------------------------------------- results, one view per toolkit */
  function bar(w, cls) { return '<span class="pk-bar"><span class="' + (cls || "") + '" style="width:' + Math.max(0, Math.min(100, w)) + '%"></span></span>'; }
  var VIEWS = {
    rice: function (r) {
      if (!r.rows.length) return '<p class="muted">Give an initiative all four numbers to rank it.</p>';
      var top = r.rows[0].score || 1;
      return '<ol class="pk-rank">' + r.rows.map(function (x) {
        return '<li><span class="sc-rank" aria-label="Rank ' + x.rank + '">' + x.rank + '</span><div class="pk-rank-main"><div class="pk-rank-line"><b>' + esc(x.name) + '</b><span class="pk-score">' + fmt(x.score) + "</span></div>" +
          bar(x.score / top * 100) + '<small class="muted">Reach ' + fmt(x.it.reach) + " · Impact " + x.it.impact + " · " + x.it.confidence + "% confidence · " + fmt(x.it.effort) + " person months</small></div></li>";
      }).join("") + "</ol>" + (r.close ? '<p class="pk-note">Close call: the top two are within 10%.</p>' : "");
    },
    moscow: function (r) {
      var cap = r.capacity, lanes = C.LANES;
      var seg = cap ? lanes.slice(0, 3).map(function (l) { var w = r.lanes[l[0]].effort / Math.max(cap, r.planned) * 100; return w > 0 ? '<span class="pk-lane-' + l[0] + '" style="width:' + w + '%" title="' + esc(l[1]) + '"></span>' : ""; }).join("") : "";
      return (cap ? '<div class="pk-stack" role="img" aria-label="Planned work against capacity: ' + fmt(r.planned) + " of " + fmt(cap) + '">' + seg + (r.planned > cap ? '<i class="pk-cap" style="left:' + (cap / r.planned * 100) + '%"></i>' : "") + "</div>" +
        '<p class="muted pk-small">' + fmt(r.planned) + " of " + fmt(cap) + " planned, excluding won't have" + (r.mustShare != null ? ". Musts use " + r.mustShare + "%." : ".") + "</p>" : '<p class="muted">Set your capacity to see whether the lanes fit.</p>') +
        '<ul class="pk-lanes">' + lanes.map(function (l) {
          var names = state.l.items.filter(function (it) { return it.lane === l[0] && it.name; }).map(function (it) { return esc(it.name); });
          return '<li class="pk-lane-' + l[0] + '"><b>' + esc(l[1]) + "</b> <span class=\"muted\">" + r.lanes[l[0]].n + " · " + fmt(r.lanes[l[0]].effort) + " " + esc(state.f.unit || "") + "</span>" + (names.length ? "<small>" + names.join(", ") + "</small>" : "") + "</li>";
        }).join("") + "</ul>";
    },
    kano: function (r) {
      if (!r.rows.length) return '<p class="muted">Add answer counts for a feature to classify it.</p>';
      return '<div class="pk-table-wrap"><table class="pk-table"><thead><tr><th scope="col">Feature</th><th scope="col">Class</th><th scope="col" title="How much satisfaction rises when it is there, 0 to 1">Lift if present</th><th scope="col" title="How much satisfaction falls when it is missing, 0 to 1">Drop if absent</th></tr></thead><tbody>' +
        r.rows.map(function (x) { return '<tr><th scope="row">' + esc(x.name) + '<small class="muted"> ' + x.total + " answers</small></th><td><span class=\"pk-tag pk-k-" + x.cat + '">' + esc(x.catName) + "</span></td><td>" + (x.better == null ? "" : x.better.toFixed(2)) + "</td><td>" + (x.worse == null ? "" : x.worse.toFixed(2)) + "</td></tr>"; }).join("") +
        "</tbody></table></div><p class=\"muted pk-small\">Lift and drop run from 0 to 1. A high drop means people will be unhappy without it; a high lift means it wins them over.</p>";
    },
    aarrr: function (r) {
      if (r.steps[0].count == null) return '<p class="muted">Count the people at each stage to see the funnel.</p>';
      return '<ol class="pk-funnel">' + r.steps.map(function (x) {
        var big = r.biggest && r.biggest.id === x.id;
        return '<li class="' + (big ? "is-leak" : "") + '"><div class="pk-rank-line"><b>' + esc(x.name) + "</b><span>" + (x.count == null ? "Not counted" : fmt(x.count)) + "</span></div>" + bar(x.ofTop || 0, big ? "is-leak" : "") +
          '<small class="muted">' + (x.rate == null ? (x.id === "acquisition" ? "The top of the funnel" : "") : x.rate + "% carry on" + (x.target != null ? " (target " + x.target + "%)" : "")) + (big ? " · Biggest leak" : "") + "</small></li>";
      }).join("") + "</ol>" + '<p class="muted pk-small">Referral and revenue are measured against retained people.</p>';
    },
    jtbd: function (r) {
      var f = r.forces, force = function (k, t) { return '<li><b>' + f[k] + "</b> " + esc(t) + "</li>"; };
      return (r.statement ? '<blockquote class="pk-job">' + esc(r.statement) + "</blockquote>" : '<p class="muted">Fill in when, I want to and so I can to write the job.</p>') +
        '<div class="pk-forces"><div><h4>For switching</h4><ul>' + force("push", "push") + force("pull", "pull") + '</ul></div><div><h4>Against switching</h4><ul>' + force("anxiety", "anxiety") + force("habit", "habit") + "</ul></div></div>" +
        (r.outcomes.length ? '<h4 class="pk-sub">Outcomes by opportunity</h4><ol class="pk-rank">' + r.outcomes.map(function (o, i) {
          return '<li><span class="sc-rank">' + (i + 1) + '</span><div class="pk-rank-main"><div class="pk-rank-line"><b>' + esc(o.statement) + '</b><span class="pk-score">' + o.score + "</span></div>" + bar(o.score / 9 * 100) + '<small class="muted">Importance ' + o.importance + " · satisfied today " + o.satisfaction + "</small></div></li>";
        }).join("") + '</ol><p class="muted pk-small">Opportunity runs from 1 to 9: importance, plus the gap between importance and how satisfied people are today.</p>' : "");
    },
    swot: function (r) {
      var box = function (k, t) { return '<div class="pk-q pk-q-' + k + '"><h4>' + t + "</h4>" + (r.quads[k].length ? "<ul>" + r.quads[k].map(function (x) { return "<li>" + esc(x.text) + "</li>"; }).join("") + "</ul>" : '<p class="muted">None yet</p>') + "</div>"; };
      var strat = state.l.strategies.filter(function (x) { return x.action; });
      return '<div class="pk-swot">' + box("s", "Strengths") + box("w", "Weaknesses") + box("o", "Opportunities") + box("t", "Threats") + "</div>" +
        (strat.length ? '<h4 class="pk-sub">Strategies</h4><ul class="pk-strat">' + strat.map(function (x) { return "<li><span class=\"pk-tag\">" + esc(x.pair.toUpperCase()) + "</span> " + esc(x.action) + (x.owner ? ' <small class="muted">' + esc(x.owner) + "</small>" : "") + "</li>"; }).join("") + "</ul>" : "");
    }
  };
  function paintResults() {
    clearTimeout(paintTimer);
    var r = C.compute(state), g = C.rubric(state, r), c = C.checks(state, r);
    $("#pk-results").innerHTML = VIEWS[KIT](r);
    $("#pk-level").textContent = g.level + " · " + g.total + " of " + g.max;
    $("#pk-level").setAttribute("data-level", g.level.toLowerCase());
    $("#pk-rubric").innerHTML = g.rows.map(function (x) {
      return '<li class="pk-crit s' + x.score + '"><span class="pk-dots" aria-hidden="true">' + (x.score >= 1 ? '<i class="on"></i>' : "<i></i>") + (x.score >= 2 ? '<i class="on"></i>' : "<i></i>") + '</span><div><b>' + esc(x.label) + '</b><span class="sr-only">: ' + x.score + " of 2</span>" + (x.score < 2 ? "<small>" + esc(x.tip) + "</small>" : "") + "</div></li>";
    }).join("");
    var list = $("#pk-checks");
    list.innerHTML = c.length ? c.map(function (x) { return '<li class="is-' + x.level + '">' + esc(x.text) + "</li>"; }).join("") : '<li class="muted">' + (C.hasWork(state) ? "Nothing to flag." : "Start filling it in to see the checks.") + "</li>";
  }
  function paintAll() { $("#pk-title").value = state.title; paintFields(); paintLists(); paintDecision(); paintKanoHelper(); paintResults(); }

  /* ---------------------------------------------------------------- edits */
  function setValue(t) {
    var k = t.getAttribute("data-k"), scope = t.getAttribute("data-scope"), list = t.getAttribute("data-list"), v = t.value;
    if (t.id === "pk-title") { state.title = v.slice(0, 100); return true; }
    if (scope === "f") { state.f[k] = v; state.f = C.normalize(KIT, state).f; return true; }
    if (scope === "d") { state.d[k] = v; return true; }
    if (list) {
      var row = state.l[list][+t.getAttribute("data-i")];
      if (!row) return false;
      row[k] = v;
      var n = C.normalize(KIT, state); state.l = n.l; state.f = n.f;
      return true;
    }
    return false;
  }
  root.addEventListener("input", function (e) {
    if (!setValue(e.target)) return;
    touched(false);
    clearTimeout(paintTimer); paintTimer = setTimeout(paintResults, 150);
  });
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.closest("#pk-kano") || !setValue(t)) return;
    paintResults();
    // a renamed row or a changed first column renames the group and the Kano picker
    if (t.getAttribute("data-list")) { var g = t.closest(".pk-row"), L = kit.lists.filter(function (x) { return x.k === t.getAttribute("data-list"); })[0], i = +t.getAttribute("data-i");
      if (g && L) { var name = rowName(L, state.l[L.k][i], i); g.setAttribute("aria-label", name); var x = g.querySelector(".pk-x"); if (x) x.setAttribute("aria-label", "Remove " + name); }
      if (KIT === "kano") paintKanoHelper(); }
    touched(true);
  });
  // leaving a field saves it, even when nothing fired a change (a paste then Tab)
  root.addEventListener("focusout", function () { if (dirty) persist(); });

  function download(text, type, name) {
    var blob = new Blob([text], { type: type }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function copy(text, out, done) {
    var say = function (ok) { out.textContent = ok ? done : "Your browser blocked copying. Use a download instead."; };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say(true); }, function () { say(false); }); else say(false);
  }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    if (b.id === "pk-retry") { dirty = true; persist(); return; }
    if (b.hasAttribute("data-add")) {
      var L = kit.lists.filter(function (x) { return x.k === b.getAttribute("data-add"); })[0];
      if (!L || state.l[L.k].length >= L.max) return;
      state.l[L.k].push(C.blankRow(L)); paintList(L); paintKanoHelper(); paintResults(); touched(true);
      var rows = root.querySelectorAll('[data-list-box="' + L.k + '"] .pk-row'), last = rows[rows.length - 1];
      if (last) last.querySelector("input, select, textarea").focus();
      return;
    }
    if (b.hasAttribute("data-rm")) {
      var L2 = kit.lists.filter(function (x) { return x.k === b.getAttribute("data-rm"); })[0], i = +b.getAttribute("data-i");
      state.l[L2.k].splice(i, 1); paintList(L2); paintKanoHelper(); paintResults(); touched(true);
      var left = root.querySelectorAll('[data-list-box="' + L2.k + '"] .pk-x');
      (left[Math.min(i, left.length - 1)] || root.querySelector('[data-add="' + L2.k + '"]')).focus();
      return;
    }
    var act = b.getAttribute("data-pk"), out = $("#pk-out");
    if (act === "kano-add") {
      var fi = +$("#pk-kf").value, cat = C.kanoClassify($("#pk-kyes").value, $("#pk-kno").value), f = state.l.features[fi];
      if (!f || !cat) return;
      f[cat] = (f[cat] || 0) + 1; paintList(kit.lists[0]); paintResults(); touched(true);
      $("#pk-kano-out").textContent = "That answer counts as " + C.KANO_CAT.filter(function (c) { return c[0] === cat; })[0][1] + " for " + (f.name || "Feature " + (fi + 1)) + ".";
      return;
    }
    if (act === "example") {
      if (C.hasWork(state) && !window.confirm("Replace your " + kit.noun + " with the worked example?")) return;
      if (window.PASave) PASave.forget(KIT);
      state = C.fromExample(KIT); paintAll(); touched(true); track("pmkit_example"); $("#pk-title").focus(); return;
    }
    if (act === "reset") {
      if (!window.confirm("Start over with a blank " + kit.noun + "? This clears the one saved in this browser.")) return;
      if (window.PASave) PASave.forget(KIT);
      state = C.blank(KIT); paintAll(); touched(true); $("#pk-title").focus(); return;
    }
    if (act === "save") { persist(); if (window.PASave) PASave.go(KIT, C.encode(state), state.title, C.summary(state)); return; }
    if (act === "share") {
      var url = location.origin + location.pathname + "#k=" + C.encode(state), box = $("#pk-share"), input = $("#pk-share-url");
      input.value = url; box.hidden = false; input.select();
      copy(url, $("#pk-share-status"), "Link copied. Anyone who opens it gets their own copy.");
      track("pmkit_share"); return;
    }
    if (act === "json") { download(C.toJSON(state), "application/json", C.fileName(state, "json")); track("pmkit_export", { format: "json" }); return; }
    if (act === "csv") { download("\ufeff" + C.toCSV(state), "text/csv;charset=utf-8", C.fileName(state, "csv")); track("pmkit_export", { format: "csv" }); return; }
    if (act === "md") { download(C.toMarkdown(state), "text/markdown;charset=utf-8", C.fileName(state, "md")); track("pmkit_export", { format: "md" }); return; }
    if (act === "copy-md") { copy(C.toMarkdown(state), out, "Markdown copied. Paste it into a doc, a ticket or a chat."); track("pmkit_export", { format: "copy" }); return; }
    if (act === "import") { $("#pk-file").click(); return; }
    if (act === "print") { track("pmkit_print"); window.print(); return; }
    if (act === "draft" || act === "critique") {
      copy(act === "draft" ? C.draftPrompt(state) : C.critiquePrompt(state), $("#pk-ai-out"),
        (act === "draft" ? "Drafting prompt copied." : "Critique prompt copied.") + " Paste it into Compass in Product Advisory Learning, or any AI assistant you use.");
      track("pmkit_ai", { kind: act }); return;
    }
  });
  var file = $("#pk-file");
  if (file) file.addEventListener("change", function () {
    var f = file.files && file.files[0];
    if (!f) return;
    if (f.size > 200000) { $("#pk-out").textContent = "That file is too large to be one of these exports."; return; }
    var rd = new FileReader();
    rd.onload = function () {
      var s = C.fromJSON(String(rd.result || ""), KIT);
      file.value = "";
      if (!s) { $("#pk-out").textContent = "That file is not a " + kit.name + " JSON export."; return; }
      if (C.hasWork(state) && !window.confirm("Replace your " + kit.noun + " with the one in this file?")) return;
      state = s; paintAll(); touched(true); $("#pk-out").textContent = "Opened " + (s.title || "the file") + ".";
    };
    rd.readAsText(f);
  });
  // closing the tab or switching away saves what is left
  window.addEventListener("pagehide", persist);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") persist(); });

  // What Compass can see, when it is open on this page
  window.PACompassPage = function () { return { k: "page", t: kit.name + (state.title ? ": " + state.title : ""), x: C.toMarkdown(state) }; };

  buildLists();
  load();
  paintAll();
})();

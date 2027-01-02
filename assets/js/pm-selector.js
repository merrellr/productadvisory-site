/* Question First framework selector (which-framework.html): pick the question, answer one follow up, get the
   toolkit that fits, and record what you are saying no to. Saves in this browser when you leave a field
   (Saving, Saved, Couldn't save with Retry). The logic lives in pm-selector-core.js. */
(function () {
  "use strict";
  var C = window.PMSelectorCore, root = document.getElementById("pmsel");
  if (!C || !root) return;
  var KEY = "pa_pmselector", TOOL = "selector", EMBED = !!(window.PASave && PASave.embedded);
  var $ = function (sel) { return root.querySelector(sel); };
  var state, dirty = false, saveTimer = 0;

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function track(name, extra) {
    var p = Object.assign({ tool: "selector" }, extra || {});
    try { if (window.gtag) window.gtag("event", name, p); } catch (e) { /* no analytics */ }
    if (window.PAEvent) window.PAEvent(name, p);
  }

  /* ---------------------------------------------------------------- saving */
  function setStatus(s, text) {
    $("#ps-status").setAttribute("data-s", s);
    $("#ps-status-text").textContent = text;
    $("#ps-retry").hidden = s !== "error";
  }
  function persist() {
    clearTimeout(saveTimer);
    if (!dirty) return;
    setStatus("saving", "Saving…");
    var data = JSON.stringify(state), ok = true;
    // inside Learning's My Toolkits, each change goes to the account there instead of this browser
    if (window.PASave) PASave.changed(TOOL, function () { return { data: C.encode(state), title: state.context, summary: C.summary(state) }; });
    if (EMBED) { dirty = false; setStatus("saved", "Saved"); return; }
    try { localStorage.setItem(KEY, data); ok = localStorage.getItem(KEY) === data; } catch (e) { ok = false; }
    if (ok) { dirty = false; setTimeout(function () { if (!dirty) setStatus("saved", "Saved in this browser"); }, 250); }
    else setStatus("error", "Couldn't save in this browser");
  }
  function touched(now) {
    dirty = true;
    clearTimeout(saveTimer);
    if (now) persist();
    else { setStatus("editing", "Editing"); saveTimer = setTimeout(persist, 2500); }
  }
  function load() {
    var h = window.PASave ? PASave.readHash("s") : null, shared = h ? C.decode(h.data) : null, saved = null;
    try { var raw = window.PASave ? PASave.store(KEY) : localStorage.getItem(KEY); saved = raw ? C.normalize(JSON.parse(raw)) : null; } catch (e) { saved = null; }
    if (shared) {
      history.replaceState(null, "", location.pathname + location.search);
      if (!saved || !C.hasWork(saved) || window.confirm("Open the shared framework choice? It replaces the one saved in this browser.")) {
        state = shared; dirty = true; persist();
        // opened from My Toolkits: the next Save to my account updates that copy
        if (window.PASave) { PASave.remember(TOOL, h.doc); if (PASave.noteShared) PASave.noteShared(root, '[data-ps="save"]', h.doc); }
        return;
      }
    }
    state = saved || C.blank();
    setStatus(saved ? "saved" : "idle", saved ? (EMBED ? "Saved" : "Saved in this browser") : "Saves as you go");
  }

  /* ---------------------------------------------------------------- painting */
  function paintQuestions() {
    $("#ps-questions").innerHTML = C.QUESTIONS.map(function (q) {
      return '<label class="ps-opt"><input type="radio" name="ps-q" value="' + q.id + '"' + (state.q === q.id ? " checked" : "") + ">" +
        '<span class="ps-opt-body"><b>' + esc(q.label) + '</b><small>' + esc(q.hint) + "</small></span></label>";
    }).join("");
  }
  function paintFollow() {
    var q = C.QUESTIONS.filter(function (x) { return x.id === state.q; })[0], card = $("#ps-follow-card");
    card.hidden = !q;
    if (!q) return;
    $("#ps-follow-q").textContent = q.follow.q;
    $("#ps-follow").innerHTML = q.follow.opts.map(function (o) {
      return '<label class="ps-opt ps-opt-sm"><input type="radio" name="ps-f" value="' + o.id + '"' + (state.f === o.id ? " checked" : "") + ">" +
        '<span class="ps-opt-body"><b>' + esc(o.label) + "</b></span></label>";
    }).join("");
  }
  function paintResult() {
    var r = C.recommend(state), box = $("#ps-result");
    if (!r) { box.innerHTML = '<p class="muted">Pick a question in step 1 and the toolkit that fits shows here.</p>'; $("#ps-open").hidden = true; return; }
    box.innerHTML = '<p class="ps-pick"><span class="pk-tag">' + esc(r.short) + "</span> " + '<b class="ps-pick-name">' + esc(r.name) + "</b></p>" +
      (r.reason ? '<p class="ps-reason">' + (r.moved ? "A better fit for this: " : "") + esc(r.reason) + "</p>" : '<p class="muted">Answer the follow up to confirm the fit.</p>') +
      "<p>" + esc(r.why) + "</p>" +
      '<dl class="ps-facts"><dt>What to bring</dt><dd>' + esc(r.need) + "</dd><dt>When not to use it</dt><dd>" + esc(r.notFor) + "</dd></dl>";
    var a = $("#ps-open");
    a.hidden = false; a.href = C.handoff(state);
    a.textContent = "Open " + r.name + (state.context || state.sayNo ? " with these answers" : "");
  }
  function paintNote() {
    var n = C.sayNoScore(state), el = $("#ps-sayno-hint");
    el.textContent = n === 2 ? "Good: it says what, and why." : n === 1 ? "Add why, for example with because." : "Say what you are not doing, and why.";
    el.setAttribute("data-s", String(n));
    var r = C.recommend(state);
    $("#ps-starter").hidden = !r || !!state.sayNo;
  }
  function paintChecks() {
    var c = C.checks(state);
    $("#ps-checks").innerHTML = c.length ? c.map(function (x) { return '<li class="is-' + x.level + '">' + esc(x.text) + "</li>"; }).join("") : '<li class="muted">Nothing to flag. Open the toolkit.</li>';
  }
  function paintAll() {
    paintQuestions(); paintFollow(); paintResult();
    $("#ps-context").value = state.context; $("#ps-sayno").value = state.sayNo;
    paintNote(); paintChecks();
  }

  /* ---------------------------------------------------------------- editing */
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.name === "ps-q") { state.q = t.value; state.f = ""; paintFollow(); track("pmselector_question", { q: t.value }); }
    else if (t.name === "ps-f") { state.f = t.value; track("pmselector_follow", { q: state.q, f: t.value }); }
    else if (t.id === "ps-context") state.context = t.value.slice(0, 200);
    else if (t.id === "ps-sayno") state.sayNo = t.value.slice(0, 1000);
    else return;
    paintResult(); paintNote(); paintChecks(); touched(true);
  });
  root.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "ps-context") state.context = t.value.slice(0, 200);
    else if (t.id === "ps-sayno") state.sayNo = t.value.slice(0, 1000);
    else return;
    paintResult(); paintNote(); paintChecks(); touched(false);
  });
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
  function fileName(ext) { return (state.context || "which framework").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) + "." + ext; }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button, a#ps-open");
    if (!b || !root.contains(b)) return;
    if (b.id === "ps-open") { persist(); track("pmselector_open", { kit: C.recommend(state).kit }); return; }
    if (b.id === "ps-retry") { dirty = true; persist(); return; }
    var act = b.getAttribute("data-ps"), out = $("#ps-out");
    if (act === "starter") {
      var r = C.recommend(state); if (!r) return;
      state.sayNo = C.SAY_NO_STARTER[r.kit]; $("#ps-sayno").value = state.sayNo; paintNote(); paintChecks(); paintResult(); touched(true);
      $("#ps-sayno").focus(); return;
    }
    if (act === "save") { persist(); if (window.PASave) PASave.go(TOOL, C.encode(state), state.context || "Which framework", C.summary(state)); track("pmselector_save"); return; }
    if (act === "share") {
      var url = location.origin + location.pathname + "#s=" + C.encode(state), input = $("#ps-share-url");
      input.value = url; $("#ps-share").hidden = false; input.select();
      copy(url, $("#ps-share-status"), "Link copied. Anyone who opens it gets their own copy.");
      track("pmselector_share"); return;
    }
    if (act === "md") { download(C.toMarkdown(state), "text/markdown;charset=utf-8", fileName("md")); track("pmselector_export", { format: "md" }); return; }
    if (act === "copy-md") { copy(C.toMarkdown(state), out, "Markdown copied. Paste it into a doc, a ticket or a chat."); track("pmselector_export", { format: "copy" }); return; }
    if (act === "json") { download(C.toJSON(state), "application/json", fileName("json")); track("pmselector_export", { format: "json" }); return; }
    if (act === "import") { $("#ps-file").click(); return; }
    if (act === "reset") {
      if (C.hasWork(state) && !window.confirm("Start over? This clears the framework choice saved in this browser.")) return;
      state = C.blank(); paintAll(); touched(true); $('#ps-questions input').focus(); return;
    }
  });
  var file = $("#ps-file");
  file.addEventListener("change", function () {
    var f = file.files && file.files[0];
    if (!f) return;
    if (f.size > 50000) { $("#ps-out").textContent = "That file is too large to be one of these exports."; return; }
    var rd = new FileReader();
    rd.onload = function () {
      var s = C.fromJSON(String(rd.result || ""));
      file.value = "";
      if (!s) { $("#ps-out").textContent = "That file is not a framework selector JSON export."; return; }
      if (C.hasWork(state) && !window.confirm("Replace your framework choice with the one in this file?")) return;
      state = s; paintAll(); touched(true); $("#ps-out").textContent = "Opened " + (s.context || "the file") + ".";
    };
    rd.readAsText(f);
  });
  window.addEventListener("pagehide", persist);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") persist(); });
  window.PACompassPage = function () { return { k: "page", t: "Which framework" + (state.context ? ": " + state.context : ""), x: C.toMarkdown(state) }; };

  load();
  paintAll();
})();

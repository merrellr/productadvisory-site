/* ================================================================
   Product Advisory: site behaviour (no dependencies)
   - theme toggle, sticky nav, mobile menu, reveal-on-scroll, counters
   - "Ask" search over every page's [data-ask] blocks, with an optional
     AI answer and a hand-off to a call when the site can't answer
   - ⌘K / Ctrl+K command menu
   - "Make it yours": preferences, the "Where are you today?" lens
   - home "Sound familiar?" picker, services engagement finder,
     toolkit level filter, contact form
   ================================================================ */
(function () {
  "use strict";

  /* ---------- settings: change these in one place ---------- */
  var EMAIL = "info@productadvisory.co";
  var BOOK = "/book";   // the booking page: a free 30 minute call, times from the Google Calendar (see initBooking)
  var ASSESSMENT = "https://assessment.productadvisory.co/";
  var NEWSLETTER = "https://www.linkedin.com/build-relation/newsletter-follow?entityUrn=7391081463410196482";
  // A Google Apps Script web app that writes AI answers and receives contact messages
  // (same pattern as the portfolio's apps-script/ask.gs). Leave empty and Ask is a plain
  // site search, and the contact form opens a pre-filled email instead.
  // CompassIcon (the same drawing as src/build.py COMPASS_ICON and Learning's compass-core.js)
  var CMARK = '<span class="cmark" aria-hidden="true"><svg class="pa-cicon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 3.7 13.2 10.8 20.3 12 13.2 13.2 12 20.3 10.8 13.2 3.7 12 10.8 10.8Z" fill="currentColor" stroke="none"/><path d="M18.15 5.85 12 12 13.94 13.94Z" fill="#2563EB" stroke="none"/><path d="M18.15 5.85 12 12 10.06 10.06Z" fill="#5B9BFF" stroke="none"/><path d="M5.85 18.15 12 12 13.94 13.94Z" fill="#64748B" stroke="none"/><path d="M5.85 18.15 12 12 10.06 10.06Z" fill="#94A3B8" stroke="none"/><circle cx="12" cy="12" r="1.05" fill="#0F172A" stroke="none"/></svg></span>';
  var ASK_ENDPOINT = "https://script.google.com/macros/s/AKfycbzhpNvZQUpdchS4ZwXtD7uAV2pYic728ktZkAT5hDGjrg680BYeg98zBAPNaVahXSPyyg/exec";
  var PAGES = ["index.html", "services.html", "toolkits.html", "insights.html", "about.html", "contact.html",
    "insights/day-in-the-life.html", "insights/stop-enabling-individuals.html", "insights/feature-fallacy.html", "insights/roadmaps-to-rituals.html", "insights/rice-vs-weighted-scoring.html", "insights/beyond-automation.html", "insights/product-focused-ai-agents.html", "insights/150-hot-dog.html", "insights/100-staircase.html", "insights/pm-copilots.html", "insights/ai-is-a-practice.html", "insights/healthcare-saas-pitfalls.html", "insights/discovery-with-ai-agents.html", "insights/squad-of-agents.html", "insights/ai-accessibility.html", "insights/367-listener.html", "insights/five-second-test.html", "insights/invite-button.html", "insights/49-goodbye.html", "insights/099-resolution.html", "insights/five-pricing-moves.html"];
  var PAGE_NAMES = { "index.html": "Home", "services.html": "Services", "toolkits.html": "Toolkits & Learning", "insights.html": "Insights", "about.html": "About", "contact.html": "Contact" };

  // Links that open a new tab show ↗ and say so to screen readers (pages get this from the build).
  var NEW_TAB = '<span class="ext" aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span>';
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, val);
    } catch (e) { return null; }
  }
  function currentPage() {   // "services.html", or "insights/feature-fallacy.html" for a page in a folder
    var p = location.pathname.replace(/^\/+|\/+$/g, "");
    if (!p) return "index.html";
    return p.indexOf(".html") > -1 ? p : p + ".html";
  }
  // Pages are known by file name ("services.html#ai", which is also what the Ask script accepts as a source);
  // links show the clean address ("/services#ai"). GitHub Pages serves services.html for /services.
  function clean(u) { return String(u).replace(/^index\.html/, "/").replace(/^([a-z/-]+)\.html/, "/$1"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function reducedMotion() {
    return (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) ||
      document.documentElement.getAttribute("data-motion") === "reduced";
  }

  /* ---------- analytics ----------
     Google Tag Manager (GTM-N854VT4C) is in every page's <head>. These events
     go to its dataLayer, so a GA4 event tag in GTM can pick them up by name.
     Question text is never sent. */
  function track(name, params) {
    try {
      var data = { event: name };
      Object.keys(params || {}).forEach(function (k) { data[k] = params[k]; });
      (window.dataLayer = window.dataLayer || []).push(data);
    } catch (e) { /* never break the page */ }
    if (window.PAEvent) window.PAEvent(name, params);
  }

  /* ---------- toast ---------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove("show"); }, 2000);
  }
  function copyText(text, msg) {
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast(msg); }, function () { toast("Select the text and copy it"); });
    else toast("Select the text and copy it");
  }

  /* ---------- theme ---------- */
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function toggleTheme() {
    var next = isDark() ? "light" : "dark";
    if (window.SitePrefs) window.SitePrefs.setMode(next);
    else document.documentElement.setAttribute("data-theme", next);
    track("theme", { mode: next });
    syncPrefControls();
  }

  /* ---------- nav ---------- */
  function initNav() {
    var nav = $(".nav");
    if (!nav) return;
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    var menu = $(".menu-btn");
    if (menu) menu.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      // the menu's "Take the site tour" shows only on pages that have a tour (guide.js, which may load after this)
      var tourItem = $('.nav-links [data-action="tour"]');
      if (tourItem) tourItem.hidden = !(window.PATour && window.PATour.available());
      menu.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { var first = $(".nav-links a, .nav-links button:not([hidden])"); if (first) first.focus(); }   // the links come before the button, so start there
    });
    // keyboard: Escape closes the open menu and returns to the Menu button; tabbing out of it closes it too
    var closeMenu = function (back) { if (!nav.classList.contains("open")) return; nav.classList.remove("open"); if (menu) { menu.setAttribute("aria-expanded", "false"); if (back) menu.focus(); } };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) closeMenu(true); });
    nav.addEventListener("focusout", function (e) { if (e.relatedTarget && !nav.contains(e.relatedTarget)) closeMenu(false); });
    $$("[data-action]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var a = b.getAttribute("data-action");
        if (a === "theme") toggleTheme();
        if (a === "palette") openPalette();
        if (a === "help") { nav.classList.toggle("open", false); if (menu) menu.setAttribute("aria-expanded", "false"); openHelp(); }
        if (a === "tour") { nav.classList.toggle("open", false); if (menu) menu.setAttribute("aria-expanded", "false"); if (!(window.PATour && window.PATour.start())) openHelp(); }
        if (a === "copy-email") { e.preventDefault(); copyText(b.getAttribute("data-email") || EMAIL, "Email copied"); }
      });
    });
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    $$(".mod-key").forEach(function (k) { k.textContent = mac ? "⌘" : "Ctrl"; });
  }

  /* ---------- reveal, counters, bars ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suf = el.getAttribute("data-suffix") || "";
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var k = Math.min(1, (ts - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + suf;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function initReveal() {
    var targets = $$(".reveal, [data-count], .fill[data-w]");
    var finish = function (el) {
      el.classList.add("in");
      if (el.hasAttribute("data-w")) el.style.width = el.getAttribute("data-w");
    };
    if (!("IntersectionObserver" in window) || reducedMotion()) { targets.forEach(finish); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        finish(en.target);
        if (en.target.hasAttribute("data-count")) animateCount(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Home, on phones: three services, then "View all" opens the rest in place ---------- */
  function initServiceList() {
    var btn = $(".svc-toggle"), grid = $("#svcGrid");
    if (!btn || !grid) return;
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      var all = grid.classList.toggle("all");
      btn.setAttribute("aria-expanded", String(all));
      btn.textContent = all ? "Show fewer services" : label;
      if (all) { var first = $(".svc-extra", grid); if (first) first.focus(); } else btn.scrollIntoView({ block: "nearest" });
      track("services_toggle", { all: all });
    });
  }

  /* ---------- Services in Brief: open one service's details in place ---------- */
  function initServiceMore() {
    var setOpen = function (art, open) {
      var b = art.querySelector(".svc-more"); if (!b) return;
      art.classList.toggle("open", open);
      b.setAttribute("aria-expanded", String(open));
      b.querySelector("span").textContent = open ? "Hide the details" : "Show the details";
    };
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".svc-more"); if (!b) return;
      var art = b.closest(".svc-detail"); setOpen(art, !art.classList.contains("open"));
    });
    // a link to one service (services.html#ai, the side index, an article's "Putting this into practice") opens it
    var fromHash = function () {
      var id = (location.hash || "").slice(1), art = id && document.getElementById(id);
      if (art && art.classList.contains("svc-detail")) setOpen(art, true);
    };
    fromHash(); window.addEventListener("hashchange", fromHash);
  }

  /* ---------- in-page index that follows the scroll ---------- */
  function initScrollSpy() {
    var links = $$(".side-index a, .sticky-tabs a");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { var id = a.getAttribute("href").split("#")[1]; if (id && document.getElementById(id)) map[id] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("on"); a.removeAttribute("aria-current"); });
        var a = map[en.target.id];
        if (a) { a.classList.add("on"); if (a.closest(".tabs")) a.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  /* ================================================================
     Ask: a small search engine over every block marked [data-ask].
     Each page is fetched once, split into blocks, and ranked with a
     BM25-style score plus product-management synonyms. Answers link
     back to the exact block. Nothing leaves the browser unless
     ASK_ENDPOINT is set.
     ================================================================ */
  var STOP = "a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its me my of on or our she so than that the their them then there these they this to was we were what when where which who why will with would you your about any ever us tell show give product advisory".split(" ");
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });
  var SYN = {
    ai: ["copilot", "agents", "agentic", "llm", "automation", "fluency", "enablement"],
    agents: ["ai", "agentic", "copilot"],
    copilot: ["ai", "enablement", "adoption"],
    adoption: ["enablement", "ai", "habits", "governance"],
    roadmap: ["strategy", "prioritization", "planning", "roadmaps"],
    roadmaps: ["roadmap", "strategy"],
    strategy: ["roadmap", "vision", "positioning"],
    prioritize: ["prioritization", "trade-offs", "roadmap", "decision"],
    prioritization: ["prioritize", "trade-offs", "impact"],
    research: ["discovery", "interviews", "market", "validation", "customer"],
    discovery: ["research", "interviews", "validation", "customer"],
    customer: ["users", "market", "buyers", "research"],
    launch: ["go-to-market", "gtm", "launches", "sales", "marketing"],
    gtm: ["go-to-market", "launch", "positioning"],
    hire: ["fractional", "cpo", "leadership"],
    cpo: ["fractional", "chief", "leadership", "executive"],
    fractional: ["cpo", "leadership", "embedded"],
    leader: ["leadership", "executive", "cpo"],
    team: ["teams", "coaching", "training", "organization"],
    training: ["education", "workshops", "learning", "coaching", "courses"],
    learn: ["learning", "courses", "training", "assessment"],
    course: ["courses", "learning", "training"],
    test: ["assessment", "skill", "check"],
    assessment: ["skill", "check", "benchmark", "competencies"],
    skills: ["assessment", "competencies", "training", "gaps"],
    agile: ["scrum", "sprint", "retrospectives", "rituals"],
    scrum: ["agile", "sprint"],
    template: ["toolkit", "toolkits", "tools", "pdf", "sheet"],
    templates: ["toolkit", "toolkits", "tools"],
    tool: ["toolkit", "toolkits", "template"],
    free: ["toolkit", "free", "assessment"],
    price: ["cost", "budget", "free", "packages", "engagement"],
    cost: ["price", "budget", "packages"],
    pricing: ["price", "budget", "packages", "engagement"],
    security: ["compliance", "privacy", "regulations"],
    compliance: ["security", "regulations", "privacy"],
    legal: ["contracting", "contracts", "ip"],
    contract: ["contracting", "legal", "vendor"],
    design: ["ux", "ui", "wireframes", "usability"],
    ux: ["design", "ui", "usability"],
    build: ["buy", "partner", "decision", "matrix"],
    buy: ["build", "partner", "vendor"],
    healthcare: ["health", "life", "sciences"],
    startup: ["startups", "early-stage", "founder"],
    enterprise: ["enterprises", "organization", "scale"],
    contact: ["call", "email", "phone", "schedule"],
    call: ["schedule", "book", "consultation", "free"],
    newsletter: ["linkedin", "insights", "product+"],
    chicago: ["based", "located", "illinois"],
    experience: ["years", "combined", "background"]
  };
  function tokens(s) {
    return (s.toLowerCase().replace(/[’']/g, "").match(/[a-z0-9][a-z0-9+\-.]*[a-z0-9+]|[a-z0-9]/g) || [])
      .filter(function (t) { return !STOPSET[t]; });
  }
  function stem(t) { return t.length > 4 ? t.replace(/(ing|ed|es|s)$/, "") : t; }
  var KIND_WEIGHT = { "Service": 1.25, "Package": 1.1, "Toolkit": 1.15, "Learning": 1.1, "Home": 0.8 };

  var index = null, indexing = null;
  function chunksFrom(doc, page) {
    return $$("[data-ask]", doc).map(function (el) {
      var anchor = el.id ? el : el.closest("[id]");
      var title = el.getAttribute("data-ask") || ((el.querySelector("h1,h2,h3,h4") || {}).textContent || PAGE_NAMES[page]);
      var text = (el.textContent || "").replace(/\s+/g, " ").trim();
      return {
        title: title.trim(),
        kind: el.getAttribute("data-kind") || PAGE_NAMES[page],
        url: page + (anchor && anchor.id ? "#" + anchor.id : ""),
        text: text,
        toks: tokens(title + " " + title + " " + (el.getAttribute("data-keywords") || "") + " " + text).map(stem)
      };
    });
  }
  function buildIndex() {
    if (index) return Promise.resolve(index);
    if (indexing) return indexing;
    var here = currentPage();
    var jobs = PAGES.map(function (p) {
      if (p === here) return Promise.resolve(chunksFrom(document, p));
      return fetch("/" + p).then(function (r) { return r.ok ? r.text() : ""; }).then(function (html) {
        return html ? chunksFrom(new DOMParser().parseFromString(html, "text/html"), p) : [];
      }).catch(function () { return []; });
    });
    indexing = Promise.all(jobs).then(function (lists) {
      var docs = [].concat.apply([], lists), df = {};
      docs.forEach(function (d) {
        var seen = {};
        d.tf = {};
        d.toks.forEach(function (t) { d.tf[t] = (d.tf[t] || 0) + 1; if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1; } });
        d.len = d.toks.length;
      });
      var avg = docs.reduce(function (s, d) { return s + d.len; }, 0) / Math.max(1, docs.length);
      index = { docs: docs, df: df, avg: avg, n: docs.length };
      return index;
    });
    return indexing;
  }
  function search(q) {
    return buildIndex().then(function (ix) {
      var terms = {};
      tokens(q).forEach(function (t) {
        terms[stem(t)] = 1;
        (SYN[t] || SYN[stem(t)] || []).forEach(function (s) { tokens(s).forEach(function (x) { if (!terms[stem(x)]) terms[stem(x)] = 0.45; }); });
      });
      var k1 = 1.4, b = 0.7;
      var scored = ix.docs.map(function (d) {
        var s = 0, hits = 0;
        Object.keys(terms).forEach(function (t) {
          var f = d.tf[t];
          if (!f) return;
          var idf = Math.log(1 + (ix.n - ix.df[t] + 0.5) / (ix.df[t] + 0.5));
          s += terms[t] * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / ix.avg));
          if (terms[t] === 1) hits++;
        });
        return { d: d, s: s * (1 + 0.35 * hits) * (KIND_WEIGHT[d.kind] || 1) };
      }).filter(function (r) { return r.s > 0.6; });
      scored.sort(function (a, c) { return c.s - a.s; });
      var titles = {};
      scored = scored.filter(function (r) { if (titles[r.d.title]) return false; titles[r.d.title] = 1; return true; });
      return { results: scored.slice(0, 5).map(function (r) { return r.d; }), terms: Object.keys(terms) };
    });
  }
  function snippet(text, terms) {
    var sentences = text.split(/(?<=[.!?])\s+/);
    var best = sentences[0] || "", bestScore = -1;
    sentences.forEach(function (s) {
      var toks = tokens(s).map(stem), sc = 0;
      terms.forEach(function (t) { if (toks.indexOf(t) > -1) sc++; });
      if (sc > bestScore) { bestScore = sc; best = s; }
    });
    if (best.length > 240) best = best.slice(0, 237) + "…";
    var out = esc(best);
    terms.filter(function (t) { return t.length > 2; }).forEach(function (t) {
      out = out.replace(new RegExp("\\b(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[a-z]*)", "gi"), "<mark>$1</mark>");
    });
    return out;
  }
  // Questions that sound like someone with a project get a direct route to a person.
  var INTENT = /\b(help (us|our|me|my)|hire|we need|i need|our (team|company|product|roadmap|startup)|my (team|company)|cost|price|pricing|budget|engage|work with|available|proposal|quote)\b/i;
  function handoff(q, strong) {
    var href = "/contact?topic=" + encodeURIComponent(q) + "#message";
    return '<div class="ask-handoff"><p>' + (strong ? "Sounds like a project. Tell us about it, or book a free 30 minute call." : "Want a straight answer from a person?") +
      '</p><div class="btn-row"><a class="btn sm" href="' + href + '">Send this question</a><a class="btn sm ghost" href="' + BOOK + '">Book a call</a></div></div>';
  }

  function initAsk() {
    var box = $("#ask");
    if (!box) return;
    bindAsk(box, $(".ask-out"), box.parentNode);
    var q = new URLSearchParams(location.search).get("ask");
    if (q) { box._run(q); setTimeout(function () { box.scrollIntoView({ block: "center" }); }, 50); }
  }
  /* One Ask Compass box: its form, where answers go, and the "Try:" suggestions (inside suggestRoot). Used by the
     home page's Ask Compass section and by the Compass panel in the corner of every other page. */
  function bindAsk(box, out, suggestRoot, chat) {
    var form = $(".ask-form", box), input = $("input", form);
    var seq = 0;
    /* chat (the corner panel): once a question is asked the intro and the "Try:" suggestions go, each question and
       answer stacks like a conversation, and the box sits at the bottom for the next question. */
    function put(html) {
      if (!chat) { out.innerHTML = html; out.scrollTop = 0; return out; }
      suggestRoot.classList.add("cw-chat");
      var turn = document.createElement("div");
      turn.className = "ask-turn"; turn.innerHTML = html;
      out.appendChild(turn);
      out.scrollTop = turn.offsetTop - out.offsetTop;
      return turn;
    }
    function run(q) {
      q = q.trim();
      if (!q) return;
      input.value = chat ? "" : q;
      var mine = ++seq;
      track("ask_question", { mode: ASK_ENDPOINT ? "ai" : "search" });
      search(q).then(function (r) {
        if (mine !== seq) return;
        var strong = INTENT.test(q);
        var html = '<div class="ask-q">' + (chat ? esc(q) : '“' + esc(q) + '”') + '</div>';
        if (!r.results.length) {
          put(html + '<p class="muted">Nothing on the site answers that directly yet.</p>' + handoff(q, true));
          // so the question shows up on the "Unanswered questions" tab (fire and forget)
          if (ASK_ENDPOINT) fetch(ASK_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ type: "unanswered", q: q, cid: visitorId() }) }).catch(function () {});
          return;
        }
        if (ASK_ENDPOINT) html += '<div class="ask-answer" aria-busy="true"><span class="ask-ai">' + CMARK + 'Compass</span><p class="ask-thinking">Reading the sections below…</p></div>';
        var hits = r.results.map(function (d, i) {
          return '<a class="ask-hit" href="' + clean(d.url) + '"><small>' + (ASK_ENDPOINT ? "[" + (i + 1) + "] " : "") + esc(d.kind) + "</small><b>" + esc(d.title) + "</b><p>" + snippet(d.text, r.terms) + "</p></a>";
        }).join("");
        var label = ASK_ENDPOINT ? "Sources" : "Best matches on the site";
        // in the chat the sources fold away under the answer; the numbered citations still link straight to them
        html += chat ? '<details class="ask-srcs"' + (ASK_ENDPOINT ? "" : " open") + '><summary>' + label + " (" + r.results.length + ")</summary>" + hits + "</details>"
          : '<div class="ask-src-label">' + label + "</div>" + hits;
        html += handoff(q, strong);
        var turn = put(html);
        if (ASK_ENDPOINT) aiAnswer(q, r.results, mine, turn);
      });
    }
    function aiAnswer(q, results, mine, turn) {
      var slot = $(".ask-answer", turn);
      var stale = function () { return !chat && mine !== seq; };   // in a chat every answer keeps its own place
      fetch(ASK_ENDPOINT, {
        method: "POST",
        // text/plain keeps this a "simple" request, which Apps Script accepts without a CORS preflight
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ q: q, cid: visitorId(), sources: results.map(function (d) { return { url: d.url, title: d.title, text: d.text.slice(0, 1600) }; }) })
      }).then(function (res) { return res.json(); }).then(function (data) {
        if (stale() || !slot) return;
        slot.removeAttribute("aria-busy");
        track("ask_answer", { outcome: data && data.ok ? "answered" : (data && data.error) || "error" });
        if (data && data.ok && data.answer) {
          slot.innerHTML = '<span class="ask-ai">' + CMARK + 'Compass</span>' + renderAnswer(data.answer, results) +
            '<p class="ask-fine">Written by Compass from ' + (chat ? "the sources under this answer" : "the sections below") + '. Check the linked sources for the detail.</p>' +
            '<button type="button" class="ask-share">Copy a link to this question</button>';
          $(".ask-share", slot).addEventListener("click", function () { copyText(askLink(q), "Link copied. It opens the site and asks this question"); });
        } else {
          slot.innerHTML = '<p class="ask-fine">' + (data && data.error === "daily_limit" ? "Compass has reached today's limit." : "Compass isn't available right now.") + " The best matches are below.</p>";
        }
      }).catch(function () {
        if (stale() || !slot) return;
        slot.removeAttribute("aria-busy");
        slot.innerHTML = '<p class="ask-fine">Compass isn\'t available right now. The best matches are below.</p>';
      });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); run(input.value); });
    // the "Try:" suggestions sit next to the box, not inside it
    $$(".ask-suggest button", suggestRoot).forEach(function (b) { b.addEventListener("click", function () { run(b.textContent); }); });
    input.addEventListener("focus", function () { buildIndex(); }, { once: true });
    box._run = run;
    box._reset = function () { seq++; out.innerHTML = ""; input.value = ""; suggestRoot.classList.remove("cw-chat"); input.focus(); };
  }

  /* ---------- Compass in the corner of every page ----------
     A button bottom right opens a small panel with the same Ask Compass as the home page: it answers from this
     site's pages and links to them. Articles and the book have their own Compass (compass-www.js, Learning's
     assistant, which can read the page), so this one stays off there. Esc or the × closes it, and focus goes back
     to the button. */
  var cw = null;
  function initCompassCorner() {
    if ($(".post-body") || document.documentElement.getAttribute("data-no-compass") !== null) return;
    var fab = document.createElement("button");
    fab.type = "button"; fab.className = "pa-compass-fab"; fab.id = "cwFab";
    fab.setAttribute("aria-label", "Ask Compass"); fab.setAttribute("data-tip", "Ask Compass");
    fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "cwPanel");
    fab.innerHTML = CMARK.replace('class="cmark"', 'class="cmark cw-mark"');
    var panel = document.createElement("div");
    panel.className = "cw-panel"; panel.id = "cwPanel"; panel.hidden = true;
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ask Compass");
    panel.innerHTML = '<div class="cw-head"><span class="cw-title">' + CMARK + '<b>Compass</b></span>' +
      '<span class="cw-acts"><button type="button" class="cw-new" hidden>New chat</button>' +
      '<button type="button" class="cw-x" aria-label="Close Compass">&times;</button></span></div>' +
      '<p class="cw-intro">Ask about our services, tools or articles. Compass answers from this site and links to where the answer came from.</p>' +
      '<div class="ask cw-ask"><form class="ask-form" role="search"><label class="hp" for="cw-input">Ask Compass</label>' +
      '<input id="cw-input" type="search" placeholder="What are you working on?" autocomplete="off"><button class="btn sm" type="submit">Ask</button></form></div>' +
      '<div class="ask-suggest cw-suggest"><span>Try:</span><button type="button">How do you help with AI adoption?</button><button type="button">What is a Fractional CPO?</button><button type="button">Do you have free templates?</button></div>' +
      '<div class="ask-out cw-out" aria-live="polite"></div>';
    document.body.appendChild(panel);
    document.body.appendChild(fab);
    document.documentElement.classList.add("has-compass-corner");
    var box = $(".cw-ask", panel);
    bindAsk(box, $(".cw-out", panel), panel, true);
    var newBtn = $(".cw-new", panel);
    new MutationObserver(function () { newBtn.hidden = !panel.classList.contains("cw-chat"); }).observe(panel, { attributes: true, attributeFilter: ["class"] });
    newBtn.addEventListener("click", function () { box._reset(); track("compass_corner_new"); });
    function show(on, q) {
      panel.hidden = !on;
      fab.setAttribute("aria-expanded", on ? "true" : "false");
      document.documentElement.classList.toggle("cw-open", on);
      if (on) {
        buildIndex();
        if (q) box._run(q);
        setTimeout(function () { $("input", box).focus(); }, 30);
        track("compass_corner_open", { page: currentPage() });
      } else fab.focus();
    }
    fab.addEventListener("click", function () { show(panel.hidden); });
    $(".cw-x", panel).addEventListener("click", function () { show(false); });
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); show(false); } });
    cw = { open: function (q) { show(true, q); } };
  }
  function askLink(q) { var u = new URL("./", location.href); u.searchParams.set("ask", q); return u.toString(); }
  /* Citations like [2] or [1, 3] become links to the matching source. */
  function renderAnswer(text, results) {
    return esc(text).split(/\n{2,}/).map(function (para) {
      para = para.replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, function (m, nums) {
        return nums.split(/\s*,\s*/).map(function (n) {
          var d = results[+n - 1];
          return d ? '<a class="cite" href="' + clean(d.url) + '" title="' + esc(d.title) + '">' + n + "</a>" : "";
        }).join("");
      });
      return "<p>" + para.replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }
  function visitorId() {
    var id = store("pa_vid");
    if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); store("pa_vid", id); }
    return id || "";
  }
  function goAsk(q) {
    var box = $("#ask");
    if (box && box._run) {
      box.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
      if (q) box._run(q); else setTimeout(function () { $("input", box).focus(); }, 300);
    } else if (cw) {
      cw.open(q);
    } else {
      location.href = "/?ask=" + encodeURIComponent(q || "");
    }
  }

  /* ================================================================
     Command menu (⌘K, Ctrl+K or /)
     ================================================================ */
  var pal, palInput, palList, palItems = [], palSel = 0, lastFocus;
  function go(url) { return function () { location.href = clean(url); }; }
  function open(url) { return function () { window.open(url, "_blank", "noopener"); }; }
  var ACTIONS = [
    { g: "Go to", t: "Home", i: "⌂", run: go("index.html") },
    { g: "Go to", t: "Services", i: "◆", run: go("services.html") },
    { g: "Go to", t: "Service packages", i: "▤", run: go("services.html#packages") },
    { g: "Go to", t: "Find the right engagement", i: "?", run: go("services.html#finder") },
    { g: "Go to", t: "Toolkits", i: "▣", run: go("toolkits.html") },
    { g: "Go to", t: "Insights", i: "✎", hint: "Product+ articles", run: go("insights.html") },
    { g: "Go to", t: "Learning & skill check", i: "◎", run: go("toolkits.html#learning") },
    { g: "Go to", t: "About", i: "i", run: go("about.html") },
    { g: "Go to", t: "Contact", i: "✉", run: go("contact.html") },
    { g: "Do", t: "Help and tours", i: "?", hint: "Take a quick tour of any page", run: function () { openHelp(); } },
    { g: "Do", t: "Book a free 30 minute call", i: "☎", hint: "Pick a time", run: go("book.html") },
    { g: "Do", t: "Take the PM + AI skill assessment", i: "↗", hint: "assessment.productadvisory.co", run: open(ASSESSMENT) },
    { g: "Do", t: "Copy our email address", i: "@", hint: EMAIL, run: function () { copyText(EMAIL, "Email copied: " + EMAIL); } },
    { g: "Do", t: "Follow the newsletter on LinkedIn", i: "+", run: open(NEWSLETTER) },
    { g: "Do", t: "Request a new tool", i: "✚", run: open(ASSESSMENT + "tool-requests#suggest") },
    { g: "Make it yours", t: "Toggle light / dark", i: "◐", run: toggleTheme },
    { g: "Make it yours", t: "Reading depth: Brief", i: "≡", run: function () { setPref("depth", "brief"); toast("Brief view: summaries only"); } },
    { g: "Make it yours", t: "Reading depth: Full", i: "≣", run: function () { setPref("depth", "full"); toast("Full view"); } },
    { g: "Make it yours", t: "Style: Classic", i: "Aa", run: function () { setPref("style", "classic"); } },
    { g: "Make it yours", t: "Style: Editorial", i: "Aa", run: function () { setPref("style", "editorial"); } },
    { g: "Make it yours", t: "Style: Boardroom", i: "Aa", run: function () { setPref("style", "boardroom"); } },
    { g: "Make it yours", t: "Style: Lab", i: "Aa", run: function () { setPref("style", "lab"); } },
    { g: "Make it yours", t: "Open all preferences", i: "⚙", run: go("preferences.html") }
  ];
  function contentItems() {
    if (!index) return [];
    return index.docs.filter(function (d) {
      return (/#/.test(d.url) && ["Service", "Package", "Toolkit", "Learning"].indexOf(d.kind) > -1) || (d.kind === "Insight" && /#intro$/.test(d.url));
    })
      .map(function (d) { return { g: d.kind === "Package" ? "Packages" : d.kind === "Service" ? "Services" : d.kind === "Toolkit" ? "Toolkits" : d.kind === "Insight" ? "Insights" : "Learning", t: d.title, s: d.text.slice(0, 200), i: "›", run: go(d.kind === "Insight" ? d.url.replace(/#intro$/, "") : d.url) }; });
  }
  function buildPalette() {
    pal = document.createElement("div");
    pal.className = "palette-backdrop";
    pal.innerHTML = '<div class="palette" role="dialog" aria-modal="true" aria-label="Command menu">' +
      '<input type="text" placeholder="Jump to a service, a toolkit, or ask a question…" aria-label="Search commands" autocomplete="off">' +
      '<ul role="listbox"></ul>' +
      '<div class="foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div></div>';
    document.body.appendChild(pal);
    palInput = $("input", pal); palList = $("ul", pal);
    pal.addEventListener("click", function (e) { if (e.target === pal) closePalette(); });
    palInput.addEventListener("input", renderPalette);
    palInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); palSel = Math.min(palItems.length - 1, palSel + 1); markSel(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); palSel = Math.max(0, palSel - 1); markSel(); }
      else if (e.key === "Enter") { e.preventDefault(); if (palItems[palSel]) { var it = palItems[palSel]; closePalette(); it.run(); } }
      else if (e.key === "Escape") { closePalette(); }
      else if (e.key === "Tab") { e.preventDefault(); }
    });
  }
  function renderPalette() {
    var q = palInput.value.trim().toLowerCase();
    palItems = ACTIONS.concat(contentItems()).filter(function (a) { return !q || (a.t + " " + (a.hint || "") + " " + a.g + " " + (a.s || "")).toLowerCase().indexOf(q) > -1; });
    if (q) palItems.push({ g: "Ask", t: "Ask: “" + palInput.value.trim() + "”", i: "?", run: function () { goAsk(palInput.value.trim()); } });
    palSel = 0;
    var html = "", grp = "";
    palItems.forEach(function (a, n) {
      if (a.g !== grp) { grp = a.g; html += '<li class="grp" role="presentation">' + esc(grp) + "</li>"; }
      html += '<li><button type="button" role="option" data-n="' + n + '"><span class="pi">' + esc(a.i) + "</span>" + esc(a.t) + (a.hint ? "<small>" + esc(a.hint) + "</small>" : "") + "</button></li>";
    });
    palList.innerHTML = html;
    $$("button", palList).forEach(function (b) {
      b.addEventListener("click", function () { var it = palItems[+b.getAttribute("data-n")]; closePalette(); it.run(); });
      b.addEventListener("mousemove", function () { palSel = +b.getAttribute("data-n"); markSel(); });
    });
    markSel();
  }
  function markSel() {
    $$("button", palList).forEach(function (b) {
      var on = +b.getAttribute("data-n") === palSel;
      b.setAttribute("aria-selected", on ? "true" : "false");
      if (on) b.scrollIntoView({ block: "nearest" });
    });
  }
  function openPalette() {
    if (!pal) buildPalette();
    track("command_menu_open");
    lastFocus = document.activeElement;
    pal.classList.add("open");
    palInput.value = "";
    renderPalette();
    palInput.focus();
    buildIndex().then(function () { if (pal.classList.contains("open")) renderPalette(); });
  }
  function closePalette() {
    if (!pal) return;
    pal.classList.remove("open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); if (pal && pal.classList.contains("open")) closePalette(); else openPalette(); }
    else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") && !(pal && pal.classList.contains("open"))) { e.preventDefault(); openPalette(); }
  });

  /* ================================================================
     Preferences and the "Where are you today?" lens
     ================================================================ */
  var LENS = {
    starter: { name: "Starter", t: "New to product, or to this kind of decision", p: "Start with the free skill check to see where you stand, then pick a Starter toolkit. Plain language, clear steps.", a: "Take the free skill check", href: ASSESSMENT },
    practitioner: { name: "Practitioner", t: "You make product decisions every week", p: "The toolkits give you a repeatable way to score options and defend the call. The Organizational Impact Score is a good first one.", a: "Browse the toolkits", href: "/toolkits#tools" },
    leader: { name: "Leader", t: "You guide a team or a portfolio", p: "Benchmark your team across the seven competencies, then close the gaps with coaching and training built around what you find.", a: "See team coaching", href: "/services#coaching" },
    executive: { name: "Executive", t: "You set direction and funding", p: "A Fractional CPO gives you senior product leadership without a full time hire: vision, roadmap discipline and a team that can run without us.", a: "See Fractional CPO+", href: "services.html#pkg-cpo" }
  };
  function setPref(key, value) {
    if (!window.SitePrefs) return;
    var p = window.SitePrefs.current();
    p[key] = value;
    window.SitePrefs.save(p);
    track("pref_change", { pref: key, value: value || "default" });
    syncPrefControls();
  }
  function syncPrefControls() {
    if (!window.SitePrefs) return;
    var p = window.SitePrefs.current();
    var theme = window.SitePrefs.mode();
    $$("[data-pref]").forEach(function (group) {
      var key = group.getAttribute("data-pref");
      var cur = key === "theme" ? theme : p[key];
      $$("[role=radio]", group).forEach(function (b) {
        var on = b.getAttribute("data-value") === cur;
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.tabIndex = on || (!cur && b === $("[role=radio]", group)) ? 0 : -1;
      });
    });
    applyLens(p.lens);
    applyFormat(p.format);
  }
  /* Read, listen or watch: Insights cards open at the player or the video (Watch falls back to Listen when an
     article has no video yet), and the preferred badge on an article is marked. */
  function fmtTarget(el, f) {
    if (f === "watch" && el.hasAttribute("data-has-video")) return "#video";
    if ((f === "listen" || f === "watch") && el.hasAttribute("data-has-audio")) return "#listen";
    return "";
  }
  function applyFormat(f) {
    $$("a.insight[data-has-audio]").forEach(function (a) {
      var base = a.getAttribute("data-href") || a.getAttribute("href");
      a.setAttribute("data-href", base);
      a.setAttribute("href", base + fmtTarget(a, f));
    });
    $$(".fmts .fmt").forEach(function (b) { b.classList.toggle("pick", f !== "read" && b.classList.contains("fmt-" + f)); });
    showWatchView(f);
  }
  /* On an article, a visitor who prefers to listen or watch lands on the player or the video. */
  function initFormatLanding() {
    var f = window.SitePrefs && window.SitePrefs.current().format;
    var player = $("#listen.listen");
    if (!f || f === "read" || !player || location.hash) return;
    var video = $("#video"), target = f === "watch" && video ? video : player;
    setTimeout(function () {
      openPanel(target === player ? "listen" : "video", { play: false });
      if (target === player) { player.classList.add("nudge"); setTimeout(function () { player.classList.remove("nudge"); }, 2600); }
      track("format_landing", { format: f, to: target === player ? "listen" : "watch" });
    }, 350);
  }
  /* Everything that reacts to the lens: start-here cards, toolkit highlights. */
  function applyLens(lens) {
    $$("[data-start-here]").forEach(function (box) {
      var L = LENS[lens];
      box.hidden = !L;
      if (!L) return;
      box.innerHTML = '<div class="start-card"><div><div class="eyebrow">Start here · ' + esc(L.name) + "</div><h3>" + esc(L.t) + "</h3><p>" + esc(L.p) +
        '</p></div><a class="btn" href="' + L.href + '"' + (/^https?:/.test(L.href) ? ' target="_blank" rel="noopener">' + esc(L.a) + NEW_TAB : ">" + esc(L.a) + " →") + "</a></div>";
    });
    $$("[data-levels]").forEach(function (el) {
      var hit = !lens || (" " + el.getAttribute("data-levels") + " ").indexOf(" " + lens + " ") > -1;
      el.classList.toggle("dim", !hit);
      $$(".tag[data-level]", el).forEach(function (t) { t.classList.toggle("on", t.getAttribute("data-level") === lens); });
    });
    $$("[data-lens-label]").forEach(function (el) { el.textContent = LENS[lens] ? LENS[lens].name : "Everyone"; });
  }
  function initPrefs() {
    $$("[data-pref]").forEach(function (group) {
      var key = group.getAttribute("data-pref");
      $$("[role=radio]", group).forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.getAttribute("data-value");
          // clicking the chosen level again clears it
          if (key === "lens" && b.getAttribute("aria-checked") === "true" && group.hasAttribute("data-toggle")) v = "";
          if (key === "theme") { window.SitePrefs.setMode(v); track("pref_change", { pref: "theme", value: v || "system" }); syncPrefControls(); }
          else setPref(key, v);
        });
      });
      radioKeys(group);
    });
    var reset = $("#prefs-reset");
    if (reset) reset.addEventListener("click", function () { window.SitePrefs.reset(); syncPrefControls(); toast("Back to the defaults"); });
    var share = $("#prefs-share");
    if (share) share.addEventListener("click", function () {
      var url = window.SitePrefs.shareUrl(window.SitePrefs.current(), window.SitePrefs.mode());
      var outEl = $("#prefs-share-url");
      outEl.value = url; outEl.hidden = false; outEl.select();
      copyText(url, "Link copied. Anyone who opens it sees the site this way");
    });
    syncPrefControls();
  }
  /* Arrow keys move between options in a radiogroup, as screen-reader users expect. */
  function radioKeys(group) {
    group.addEventListener("keydown", function (e) {
      if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].indexOf(e.key) < 0) return;
      var radios = $$("[role=radio]", group);
      var i = radios.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var next = radios[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : radios.length - 1)) % radios.length];
      next.focus(); next.click();
    });
  }
  var STYLE_NAMES = { classic: "Classic", editorial: "Editorial", boardroom: "Boardroom", lab: "Lab" };
  var LENS_NAMES = { starter: "Starter view", practitioner: "Practitioner view", leader: "Leader view", executive: "Executive view" };
  function initSharedBar() {
    var sp = window.SitePrefs, s = sp && sp.shared();
    if (!s) return;
    // A link that only sets the lens (e.g. ?lens=executive in an email) needs no bar.
    var looks = Object.keys(s.prefs).filter(function (k) { return k !== "lens"; });
    if (!looks.length && !s.mode) return;
    var p = sp.current(), bits = [];
    if (s.prefs.style) bits.push(STYLE_NAMES[p.style]);
    if (s.prefs.accent) bits.push(p.accent.charAt(0).toUpperCase() + p.accent.slice(1));
    if (s.prefs.depth) bits.push(p.depth === "brief" ? "Brief" : "Full");
    if (s.mode) bits.push(s.mode === "dark" ? "Dark" : "Light");
    if (s.prefs.lens) bits.push(LENS_NAMES[p.lens]);
    var bar = document.createElement("div");
    bar.className = "shared-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Shared view");
    bar.innerHTML = "<span>You're seeing a shared view" + (bits.length ? ": <b>" + esc(bits.join(" · ")) + "</b>" : "") + ".</span>" +
      '<button type="button" class="btn sm" data-k="keep">Keep it</button><button type="button" class="btn sm ghost" data-k="drop">Use my own</button>';
    document.body.appendChild(bar);
    bar.addEventListener("click", function (e) {
      var k = e.target.getAttribute && e.target.getAttribute("data-k");
      if (!k) return;
      if (k === "keep") { sp.keepShared(); toast("Saved as your view"); } else { sp.dropShared(); }
      bar.remove();
      syncPrefControls();
    });
  }

  /* ================================================================
     Home: "Sound familiar?" picks a problem and names the fix
     ================================================================ */
  function initProblems() {
    var wrap = $("#problems");
    if (!wrap) return;
    var cards = $$(".problem", wrap), out = $("#prescription");
    cards.forEach(function (c) {
      c.addEventListener("click", function () {
        var on = c.getAttribute("aria-pressed") !== "true";
        cards.forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        c.setAttribute("aria-pressed", on ? "true" : "false");
        if (!on) { out.hidden = true; return; }
        $("h3", out).textContent = c.getAttribute("data-fix");
        $("p", out).textContent = c.getAttribute("data-fix-text");
        var a = $("a.btn", out);
        a.href = c.getAttribute("data-href");
        a.textContent = c.getAttribute("data-cta") + " →";
        out.hidden = false;
        track("problem_pick", { problem: c.getAttribute("data-problem") });
      });
    });
  }

  /* ================================================================
     Services: three questions point to a starting engagement
     ================================================================ */
  var PACKAGES = {
    cpo: { t: "Fractional CPO+", p: "Senior product leadership embedded in your team: vision, roadmap process and mentoring, scaled to your stage and budget.", id: "pkg-cpo" },
    validation: { t: "Market Validation", p: "Customer interviews, competitive positioning and demand signals, so you know you're building the right thing before you build it.", id: "pkg-validation" },
    training: { t: "Training & Education", p: "Hands on workshops and a curriculum built around where your team actually is, starting with a skills benchmark.", id: "pkg-training" },
    gtm: { t: "Go to Market", p: "Positioning, messaging, channel strategy and launch sequencing, so the release lands with impact.", id: "pkg-gtm" },
    ai: { t: "AI Enablement", p: "Turn scattered AI experiments into an organizational capability: the right first use case, a real pilot, and habits that stick.", id: "ai" }
  };
  function initFinder() {
    var f = $("#finder");
    if (!f) return;
    var picks = {};
    $$("[data-q]", f).forEach(function (group) {
      $$(".chip", group).forEach(function (c) {
        c.addEventListener("click", function () {
          $$(".chip", group).forEach(function (x) { x.setAttribute("aria-checked", x === c ? "true" : "false"); });
          picks[group.getAttribute("data-q")] = c.getAttribute("data-v");
          decide();
        });
      });
      radioKeys(group);
    });
    function decide() {
      var res = $(".finder-result", f);
      if (!picks.problem) return;
      var key = picks.problem === "guess" ? "validation" : picks.problem === "launch" ? "gtm" : picks.problem === "ai" ? "ai" : picks.problem === "skills" ? "training" : "cpo";
      if (picks.problem === "direction" && picks.help === "train") key = "training";
      if (picks.problem === "skills" && picks.help === "lead") key = "cpo";
      if (picks.problem === "guess" && picks.help === "lead" && picks.stage !== "enterprise") key = "cpo";
      var P = PACKAGES[key];
      var stage = { early: "an early stage team", scaling: "a scaling team", enterprise: "an enterprise team" }[picks.stage];
      $("h3", res).textContent = P.t;
      $("p", res).textContent = P.p + (stage ? " A common starting point for " + stage + "." : "");
      $("a.btn.ghost", res).href = "#" + P.id;
      $("a.btn:not(.ghost)", res).href = "/contact?topic=" + encodeURIComponent("Interested in " + P.t) + "#message";
      res.hidden = false;
      $$(".pkg").forEach(function (el) { el.classList.toggle("hl", el.id === P.id); });
      track("finder_result", { result: key });
    }
  }

  /* ---------- contact form ----------
     Reason chips change the form: "Feedback on the site" asks for a rating,
     hides Company and makes Email optional. ?reason=team and ?topic=… pre-fill it. */
  var PLACEHOLDERS = {
    advisory: "What you're building and where you're stuck…",
    team: "Team size, roles, and what you'd like them to get better at…",
    toolkits: "Which toolkit, and what you're using it for…",
    feedback: "What worked, what didn't, what you'd add…",
    other: ""
  };
  function initContact() {
    var form = $("#contact-form");
    if (!form) return;
    var started = Date.now();
    var F = form.elements;
    var q = new URLSearchParams(location.search);
    var reason = q.get("reason") || "", rating = "";
    var reasons = $$("[data-reason]", form), ratings = $$("[data-rating]", form);
    var status = $(".form-status", form);
    if (q.get("topic")) F.message.value = q.get("topic") + "\n\n";
    function pickReason(r) {
      reason = r;
      reasons.forEach(function (b) { var on = b.getAttribute("data-reason") === r; b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on || !r ? 0 : -1; });
      var fb = r === "feedback";
      $(".rating-field", form).hidden = !fb;
      $(".company-field", form).hidden = fb;
      $(".phone-field", form).hidden = fb;
      $(".reason", form).classList.remove("invalid");
      $$(".opt", F.email.parentNode).forEach(function (o) { o.hidden = !fb; });
      F.message.placeholder = PLACEHOLDERS[r] || "";
      showAssist(r);
    }

    /* ----- "Not sure what to write?": quick questions for the reason picked, turned into a draft by AI ----- */
    var assist = $("#contact-assist", form), copy = {};
    try { copy = JSON.parse(assist.getAttribute("data-copy")); } catch (e) { assist = null; }
    function assistKind() { return copy[reason] ? reason : "other"; }
    function showAssist(r) {
      if (!assist) return;
      assist.hidden = r === "feedback";
      var k = assistKind(), c = copy[k];
      $("#a-context-label", assist).textContent = c[0];
      $("#a-context", assist).placeholder = c[1];
      $("#a-help-label", assist).innerHTML = esc(c[2]) + ' <span class="opt">(choose any)</span>';
      $$("[data-assist-help]", assist).forEach(function (row) { row.hidden = row.getAttribute("data-assist-help") !== k; });
      $("#a-timing-q", assist).hidden = !c[3];
    }
    function assistAnswers() {
      var k = assistKind(), t = $('[data-assist="timing"] [aria-checked="true"]', assist);
      return { reason: k, context: $("#a-context", assist).value.trim(), extra: $("#a-extra", assist).value.trim(),
        help: $$('[data-assist-help="' + k + '"] [aria-pressed="true"]', assist).map(function (b) { return b.getAttribute("data-value"); }),
        timing: copy[k][3] && t ? t.getAttribute("data-value") : "" };
    }
    // Without the AI (or if it is busy), the answers are written out plainly instead.
    function plainDraft(a) {
      var when = { now: "We'd like to start this month.", quarter: "We'd like to start this quarter.", exploring: "We're just exploring for now." }[a.timing] || "";
      var lead = { advisory: "I'm working on: ", team: "About our team: ", toolkits: "I'm trying to decide: ", other: "" }[a.reason];
      return [a.context ? lead + a.context.replace(/\.$/, "") + "." : "", a.help.length ? (a.reason === "other" ? "It's about " : "I'd like help with ") + a.help.join(", ").toLowerCase() + "." : "",
        when, a.extra].filter(Boolean).join(" ");
    }
    if (assist) {
      $$(".chip", assist).forEach(function (c) { c.addEventListener("click", function () { c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true"); }); });
      var timings = $$('[data-assist="timing"] [role=radio]', assist);
      timings.forEach(function (r) { r.addEventListener("click", function () { timings.forEach(function (x) { x.setAttribute("aria-checked", x === r ? "true" : "false"); }); }); });
      radioKeys($('[data-assist="timing"]', assist));
      $("#a-write", assist).addEventListener("click", function () {
        var btn = this, a = assistAnswers(), out = $(".assist-status", assist), before = F.message.value;
        if (!a.context && !a.help.length && !a.extra) { out.textContent = "Answer at least one question first."; return; }
        btn.disabled = true; out.textContent = "Writing your message…";
        var fill = function (text, ai) {
          F.message.value = text.slice(0, 4000);
          btn.disabled = false;
          out.innerHTML = (ai ? "Done. Your message is in the box above: edit anything you like." : "Your answers are in the box above: edit anything you like.") +
            (before.trim() ? ' <button type="button" class="link-btn" data-undo>Undo</button>' : "");
          var undo = $("[data-undo]", out);
          if (undo) undo.addEventListener("click", function () { F.message.value = before; out.textContent = "Your earlier message is back."; F.message.focus(); });
          F.message.focus();
          track("contact_draft", { ai: ai ? "yes" : "no", reason: a.reason });
        };
        if (!ASK_ENDPOINT) return fill(plainDraft(a), false);
        fetch(ASK_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ type: "draft", reason: a.reason, context: a.context, help: a.help, timing: a.timing, extra: a.extra, company: F.company.value.trim(), cid: visitorId() }) })
          .then(function (r) { return r.json(); })
          .then(function (r) { if (r && r.ok && r.text) fill(r.text, true); else fill(plainDraft(a), false); })
          .catch(function () { fill(plainDraft(a), false); });
      });
    }
    reasons.forEach(function (b) { b.addEventListener("click", function () { pickReason(b.getAttribute("data-reason")); }); });
    ratings.forEach(function (b) {
      b.addEventListener("click", function () {
        rating = b.getAttribute("data-rating");
        ratings.forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
      });
    });
    $$("[role=radiogroup]", form).forEach(radioKeys);
    pickReason(reasons.some(function (b) { return b.getAttribute("data-reason") === reason; }) ? reason : "");

    function say(msg, err) { status.textContent = msg; status.classList.toggle("err", !!err); }
    // "acme.com" or "https://www.acme.com/about" becomes a full https:// address; anything else is "".
    function siteUrl(v) {
      var u = /^https?:\/\//i.test(v) ? v : "https://" + v;
      try { var p = new URL(u); return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(p.hostname) ? p.href.replace(/\/$/, "") : ""; } catch (e) { return ""; }
    }
    // 7 to 15 digits, written with spaces, dots, dashes, brackets, a leading + or an extension.
    function okPhone(v) {
      var n = v.replace(/\s*(x|ext\.?)\s*\d{1,6}$/i, "");
      return /^\+?[\d\s().-]+$/.test(n) && /^\d{7,15}$/.test(n.replace(/\D/g, ""));
    }
    function mailto(d) {
      var body = d.message + "\n\n" + [d.name, d.company, d.companyUrl, d.phone, d.rating ? "Site rating: " + d.rating : ""].filter(Boolean).join("\n");
      return "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Website: " + (d.reasonLabel || "Hello")) + "&body=" + encodeURIComponent(body);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = {
        type: "contact", reason: reason, rating: reason === "feedback" ? rating : "",
        name: F.name.value.trim(), email: F.email.value.trim(), company: reason === "feedback" ? "" : F.company.value.trim(),
        companyUrl: reason === "feedback" ? "" : F.companyUrl.value.trim(), phone: reason === "feedback" ? "" : F.phone.value.trim(),
        message: F.message.value.trim(), website: F.website.value, elapsed: Date.now() - started
      };
      var picked = reasons.filter(function (b) { return b.getAttribute("data-reason") === d.reason; })[0];
      d.reasonLabel = picked ? picked.textContent : "Something else";
      [F.email, F.message, F.companyUrl, F.phone].forEach(function (x) { x.removeAttribute("aria-invalid"); });
      if (!d.reason) {
        $(".reason", form).classList.add("invalid"); reasons[0].focus();
        return say("Please choose what you'd like to talk about.", true);
      }
      if (!d.message) { F.message.setAttribute("aria-invalid", "true"); F.message.focus(); return say("Please add a message.", true); }
      var needEmail = d.reason !== "feedback";
      if ((needEmail && !d.email) || (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))) {
        F.email.setAttribute("aria-invalid", "true"); F.email.focus();
        return say(d.email ? "That email address doesn't look right." : "Please add your email so we can reply.", true);
      }
      if (d.companyUrl) {
        d.companyUrl = siteUrl(d.companyUrl);
        if (!d.companyUrl) { F.companyUrl.setAttribute("aria-invalid", "true"); F.companyUrl.focus(); return say("That website doesn't look right. Try something like yourcompany.com.", true); }
      }
      if (d.phone && !okPhone(d.phone)) {
        F.phone.setAttribute("aria-invalid", "true"); F.phone.focus();
        return say("That phone number doesn't look right.", true);
      }
      if (!ASK_ENDPOINT) { location.href = mailto(d); say("Your email app should open with the message filled in."); return; }
      var btn = $("button[type=submit]", form);
      btn.disabled = true; say("Sending…");
      fetch(ASK_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(d) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || !res.ok) throw new Error("failed");
          track("contact_submit", { reason: d.reason });
          if (d.reason !== "feedback") if (window.PALinks) window.PALinks.send("advisory_inquiry", { via: "contact_form" });   // the conversion, once it went through
          form.innerHTML = '<div class="sent"><h3>Thanks' + (d.name ? ", " + esc(d.name.split(" ")[0]) : "") + ".</h3><p>" +
            (d.reason === "feedback" ? "Your feedback is on its way to us. It helps make this site better." :
              "Your message is on its way, and we'll reply to " + esc(d.email) + " within one business day. You'll also get a short confirmation by email.") +
            '</p><div class="btn-row"><a class="btn" href="' + BOOK + '">Book a free 30 minute call</a><a class="btn ghost" href="/">Back to home</a></div></div>';
        })
        .catch(function () {
          btn.disabled = false;
          status.innerHTML = "That didn't send. <a href=\"" + esc(mailto(d)) + "\">Email it instead</a>; your message will be filled in.";
          status.classList.add("err");
        });
    });
  }

  /* ---------- book a call (book.html) ----------
     Open times come from the Google Calendar through the Apps Script (apps-script/ask.gs, "Booking"),
     shown in the visitor's own time zone. ?b=…&k=… (the link in the confirmation email) opens the
     booking to cancel it or pick another time. */
  function initBooking() {
    var card = $("#booking");
    if (!card) return;
    var steps = $$(".book-step", card), form = $("#book-form"), F = form.elements, status = $(".form-status", form);
    var q = new URLSearchParams(location.search);
    var manage = q.get("b") && q.get("k") ? { b: q.get("b"), k: q.get("k") } : null;
    // ?service=<name> (a package on Services): that service is picked, and the note starts with it.
    var svc = !manage && q.get("service");
    if (svc) {
      var chip = $$('[data-assist="services"] [data-value]', card).filter(function (b) { return b.getAttribute("data-value") === svc; })[0];
      if (chip) {
        chip.setAttribute("aria-pressed", "true");
        if (!F.topic.value) F.topic.value = "I'd like to talk about " + svc + ".";
      }
    }
    var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* older browser */ }
    var started = Date.now(), weeks = [], page = 0, dayKey = null, picked = null, moving = null, byDay = {};
    var PER_PAGE = 2;   // weeks shown at once

    function show(name) { steps.forEach(function (st) { st.hidden = st.getAttribute("data-step") !== name; }); card.setAttribute("data-at", name); }
    function call(body) {
      return fetch(ASK_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); });
    }
    function key(ms) { var d = new Date(ms); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    function at(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
    function time(ms) { return new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); }
    function when(ms) { return new Date(ms).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + " at " + time(ms); }
    function say(msg, err) { status.textContent = msg; status.classList.toggle("err", !!err); }
    // If the calendar can't be reached, email still works.
    var FAIL = 'email <a href="mailto:' + EMAIL + '">' + EMAIL + '</a> and we\'ll find a time.';

    /* ----- step 1: pick a day and a time ----- */
    function load() {
      $("#book-days").innerHTML = '<p class="muted book-loading">Loading open times…</p>';
      $("#book-times-wrap").hidden = true;
      return call({ type: "slots" }).then(function (r) {
        if (!r || !r.ok || !r.days) throw new Error("no slots");
        build(r.days);
      }).catch(function () {
        $("#book-days").innerHTML = '<p class="book-fail">The calendar didn\'t load just now. <button type="button" class="linkish" data-book="retry">Try again</button>, ' + FAIL + "</p>";
      });
    }
    // Server days are in the calendar's zone; the visitor sees weekdays in theirs, grouped by their own date.
    function build(days) {
      byDay = {};
      days.forEach(function (d) { d.slots.forEach(function (ms) { (byDay[key(ms)] = byDay[key(ms)] || []).push(ms); }); });
      if (!days.length) return;
      var first = at(days[0].date), last = at(days[days.length - 1].date);
      var monday = new Date(first); monday.setDate(first.getDate() - ((first.getDay() + 6) % 7));
      weeks = [];
      for (var w = new Date(monday); w <= last; w.setDate(w.getDate() + 7)) {
        var row = [];
        for (var i = 0; i < 5; i++) { var d = new Date(w); d.setDate(w.getDate() + i); row.push(key(d.getTime())); }
        weeks.push(row);
      }
      var firstOpen = null;
      weeks.some(function (row, wi) { return row.some(function (k) { if ((byDay[k] || []).length) { firstOpen = { k: k, w: wi }; return true; } return false; }); });
      if (!firstOpen) {
        $("#book-days").innerHTML = '<p class="book-fail">No open times in the next four weeks. Please ' + FAIL + "</p>";
        return;
      }
      page = Math.floor(firstOpen.w / PER_PAGE);
      dayKey = dayKey && (byDay[dayKey] || []).length ? dayKey : firstOpen.k;
      paintDays(); paintTimes();
    }
    function paintDays() {
      var rows = weeks.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE), today = key(Date.now());
      $("#book-days").innerHTML = '<div class="book-dow" aria-hidden="true"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span></div>' +
        rows.map(function (row) {
          return '<div class="book-week">' + row.map(function (k) {
            var n = (byDay[k] || []).length, d = at(k), before = k < today;
            var label = d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + (n ? ", " + n + (n === 1 ? " time" : " times") : ", no times");
            return '<button type="button" class="book-day' + (k === today ? " is-today" : "") + '" data-day="' + k + '" aria-pressed="' + (k === dayKey) + '"' + (n ? "" : " disabled") +
              ' aria-label="' + esc(label) + '"><span class="bd-m">' + d.toLocaleDateString(undefined, { month: "short" }) + '</span><b>' + d.getDate() + "</b><small>" +
              (before ? "" : n ? n + (n === 1 ? " time" : " times") : "Full") + "</small></button>";
          }).join("") + "</div>";
        }).join("");
      var a = at(rows[0][0]), b = at(rows[rows.length - 1][4]);
      $("#book-range").textContent = a.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " – " + b.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      $('[data-week="-1"]', card).disabled = page === 0;
      $('[data-week="1"]', card).disabled = (page + 1) * PER_PAGE >= weeks.length;
    }
    function paintTimes() {
      var list = (byDay[dayKey] || []).slice().sort(function (x, y) { return x - y; });
      $("#book-times-wrap").hidden = !list.length;
      if (!list.length) return;
      $("#book-times-h").textContent = at(dayKey).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
      $("#book-times").innerHTML = list.map(function (ms) { return '<button type="button" class="book-time" data-ms="' + ms + '">' + esc(time(ms)) + "</button>"; }).join("");
    }
    $("#book-tz").textContent = "Times are in your time zone" + (tz ? " (" + tz.replace(/_/g, " ") + ")" : "") + ". Each call is 30 minutes on Google Meet.";

    card.addEventListener("click", function (e) {
      var t = e.target.closest("button");
      if (!t || !card.contains(t)) return;
      if (t.hasAttribute("data-week")) { page += +t.getAttribute("data-week"); paintDays(); return; }
      if (t.hasAttribute("data-day")) { dayKey = t.getAttribute("data-day"); paintDays(); paintTimes(); var firstTime = $("#book-times button"); if (firstTime) firstTime.focus(); return; }
      if (t.hasAttribute("data-ms")) { pick(+t.getAttribute("data-ms")); return; }
      var act = t.getAttribute("data-book");
      if (act === "back") { show("pick"); var again = $('.book-time[data-ms="' + picked + '"]'); if (again) again.focus(); return; }
      if (act === "retry") { load(); return; }
      if (act === "move") { startMove(); return; }
      if (act === "cancel") { askCancel(); return; }
      if (act === "cancel-yes") { doCancel(t); return; }
      if (act === "cancel-no") { openManage(); return; }
      if (act === "assist") { writeNote(t); return; }
      if (t.classList.contains("chip") && t.closest("#book-assist")) { t.setAttribute("aria-pressed", t.getAttribute("aria-pressed") === "true" ? "false" : "true"); return; }
      if (t.getAttribute("role") === "radio" && t.closest('[data-assist="timing"]')) {
        $$('[data-assist="timing"] [role=radio]', card).forEach(function (r) { r.setAttribute("aria-checked", r === t ? "true" : "false"); });
        return;
      }
    });

    /* ----- step 2: details, then book ----- */
    function pick(ms) {
      picked = ms;
      $("#book-picked-when").textContent = when(ms);
      form.classList.toggle("is-move", !!moving);
      $("button[type=submit]", form).textContent = moving ? "Move my call to this time" : "Book the call";
      say("");
      show("details");
      (moving ? $("button[type=submit]", form) : F.name).focus();
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = { type: "book", start: picked, tz: tz, website: F.website.value, elapsed: Date.now() - started };
      if (moving) { d.replace = moving.b; d.k = moving.k; }
      else {
        d.name = F.name.value.trim(); d.email = F.email.value.trim(); d.company = F.company.value.trim(); d.topic = F.topic.value.trim();
        var a = answers(); d.wins = a.wins; d.needs = a.needs; d.services = a.services; d.timing = a.timing;
        F.name.removeAttribute("aria-invalid"); F.email.removeAttribute("aria-invalid");
        if (!d.name) { F.name.setAttribute("aria-invalid", "true"); F.name.focus(); return say("Please add your name.", true); }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { F.email.setAttribute("aria-invalid", "true"); F.email.focus(); return say(d.email ? "That email address doesn't look right." : "Please add your email for the invitation.", true); }
      }
      var btn = $("button[type=submit]", form);
      btn.disabled = true; say(moving ? "Moving your call…" : "Booking…");
      call(d).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { done(r, d); return; }
        var err = r && r.error;
        if (err === "taken") { say(""); show("pick"); load().then(function () { var p = $("#book-days"); p.insertAdjacentHTML("afterbegin", '<p class="book-fail" role="alert">Sorry, that time was just taken. Please pick another.</p>'); }); return; }
        if (err === "too_many") return say("You already have two calls booked. Use the link in your confirmation email to change one.", true);
        if (err === "bad_email") return say("That email address doesn't look right.", true);
        if (err === "too_fast") return say("That was quick! Please try again.", true);
        if (err === "bad_link") return say("That booking link no longer works. Book a new time instead.", true);
        status.innerHTML = "Booking isn't available just now. Please " + FAIL; status.classList.add("err");
      }).catch(function () {
        btn.disabled = false;
        status.innerHTML = "That didn't go through. Please " + FAIL; status.classList.add("err");
      });
    });
    function done(r, d) {
      track(moving ? "booking_moved" : "booking_made", {});
      if (!moving) if (window.PALinks) window.PALinks.send("advisory_inquiry", { via: "booking_made" });   // the conversion, once it went through
      var el = $('[data-step="done"]', card);
      var first = (d.name || "").split(" ")[0];
      el.innerHTML = '<div class="book-ok" aria-hidden="true">✓</div><h2>' + (moving ? "Your call has moved." : "You're booked" + (first ? ", " + esc(first) : "") + ".") + "</h2>" +
        '<p class="book-when-big">' + esc(when(r.start)) + "</p>" +
        "<p>" + (moving ? "We've updated the calendar invitation and sent a new confirmation." :
          "A calendar invitation with the Google Meet link and a confirmation from " + EMAIL + " are on their way to <b>" + esc(d.email) + "</b>") + "</p>" +
        '<div class="btn-row">' + (r.meet ? '<a class="btn" href="' + esc(r.meet) + '" target="_blank" rel="noopener">Google Meet link' + NEW_TAB + "</a>" : "") +
        '<a class="btn ghost" href="/">Back to home</a></div>' +
        '<p class="muted" style="font-size:.88rem">Need to change it? Use the link in your confirmation email.</p>';
      moving = null;
      show("done"); el.focus();
      if (manage) history.replaceState(null, "", location.pathname);
    }

    /* ----- "Not sure what to write?": a few quick questions, turned into a note by AI ----- */
    function answers() {
      var chosen = function (k) { return $$('[data-assist="' + k + '"] [aria-pressed="true"]', card).map(function (b) { return b.getAttribute("data-value"); }); };
      var t = $('[data-assist="timing"] [aria-checked="true"]', card);
      return { wins: $("#a-wins").value.trim(), needs: chosen("needs"), services: chosen("services"), timing: t ? t.getAttribute("data-value") : "", extra: $("#a-extra").value.trim() };
    }
    // Without the AI (or if it is busy), the answers are written out plainly instead.
    function plainNote(a) {
      var when = { now: "this month", quarter: "this quarter", exploring: "" }[a.timing];
      return [a.wins ? "What's going well: " + a.wins + "." : "",
        a.needs.length ? "I'd like help with " + a.needs.join(", ") + "." : "",
        a.services.length ? "I'm interested in " + a.services.join(", ") + "." : "",
        when ? "We'd like to get started " + when + "." : a.timing === "exploring" ? "We're just exploring for now." : "",
        a.extra].filter(Boolean).join(" ").replace(/\.\./g, ".");
    }
    function writeNote(btn) {
      var a = answers(), out = $(".assist-status", card);
      if (!a.wins && !a.needs.length && !a.services.length && !a.extra) { out.textContent = "Answer at least one question first."; return; }
      btn.disabled = true; out.textContent = "Writing your note…";
      var fill = function (text, ai) {
        F.topic.value = text.slice(0, 1000);
        btn.disabled = false;
        out.textContent = ai ? "Done. Your note is in the box above: edit anything you like." : "Your answers are in the box above: edit anything you like.";
        F.topic.focus();
        track("booking_assist", { ai: ai ? "yes" : "no" });
      };
      call({ type: "bookAssist", wins: a.wins, needs: a.needs, services: a.services, timing: a.timing, extra: a.extra, company: F.company.value.trim(), cid: visitorId() })
        .then(function (r) { if (r && r.ok && r.text) fill(r.text, true); else fill(plainNote(a), false); })
        .catch(function () { fill(plainNote(a), false); });
    }

    /* ----- the link from the confirmation email: see, cancel or move a booking ----- */
    var current = null;
    function openManage() {
      var el = $('[data-step="manage"]', card);
      show("manage");
      if (!current) { el.innerHTML = '<p class="muted">Loading your booking…</p>'; }
      (current ? Promise.resolve(current) : call({ type: "booking", b: manage.b, k: manage.k })).then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.error) || "failed");
        current = r;
        if (r.status !== "booked" || r.past) {
          el.innerHTML = "<h2>" + (r.past ? "This call has already happened." : r.status === "moved" ? "This call was moved." : "This call was cancelled.") + "</h2>" +
            "<p>" + (r.status === "moved" ? "Your newer confirmation email has the current time." : "Want to talk again? Pick a new time below.") + "</p>" +
            '<div class="btn-row"><a class="btn" href="/book">Book a call</a></div>';
          return;
        }
        el.innerHTML = '<div class="eyebrow">Your call</div><h2>' + esc(when(r.start)) + "</h2><p>30 minutes on Google Meet" + (r.name ? ", booked by " + esc(r.name) : "") + ".</p>" +
          '<div class="btn-row">' + (r.meet ? '<a class="btn" href="' + esc(r.meet) + '" target="_blank" rel="noopener">Google Meet link' + NEW_TAB + "</a>" : "") +
          '<button type="button" class="btn ghost" data-book="move">Pick another time</button><button type="button" class="btn ghost" data-book="cancel">Cancel the call</button></div>';
        el.focus();
      }).catch(function () {
        el.innerHTML = "<h2>That link doesn't work.</h2><p>It may have been copied only in part. Open it again from your confirmation email, or " + FAIL + '</p><div class="btn-row"><a class="btn" href="/book">Book a new time</a></div>';
      });
    }
    function startMove() {
      moving = manage;
      $("#book-days-h").textContent = "Pick a new day";
      show("pick"); load();
    }
    function askCancel() {
      var el = $('[data-step="manage"]', card);
      el.innerHTML = "<h2>Cancel your call on " + esc(when(current.start)) + "?</h2><p>We'll take it off the calendar and let you know.</p>" +
        '<div class="btn-row"><button type="button" class="btn" data-book="cancel-yes">Yes, cancel it</button><button type="button" class="btn ghost" data-book="cancel-no">Keep it</button></div>';
      $('[data-book="cancel-yes"]', el).focus();
    }
    function doCancel(btn) {
      btn.disabled = true;
      var el = $('[data-step="manage"]', card);
      call({ type: "cancelBooking", b: manage.b, k: manage.k }).then(function (r) {
        if (!r || !r.ok) throw new Error("failed");
        track("booking_cancelled", {});
        current = null;
        el.innerHTML = "<h2>Your call is cancelled.</h2><p>It's off the calendar, and Google will let you know too. Whenever you're ready, pick a new time.</p>" +
          '<div class="btn-row"><a class="btn" href="/book">Book a new time</a><a class="btn ghost" href="/">Back to home</a></div>';
        history.replaceState(null, "", location.pathname);
        el.focus();
      }).catch(function () {
        btn.disabled = false;
        el.insertAdjacentHTML("beforeend", '<p class="book-fail" role="alert">That didn\'t go through. Please ' + FAIL + "</p>");
      });
    }

    if (manage) openManage(); else { show("pick"); load(); }
  }

  /* ---------- cookie consent banner ----------
     consent.js (in <head>) sets the Consent Mode defaults by region and
     decides whether this visitor needs asking. The banner shows only then,
     or when someone clicks "Cookie settings". A choice is remembered. */
  /* Insights: filter the articles by subject. The choice is kept in the address (?topic=agents), so it can be
     shared and survives the back button. Without JavaScript every article shows and the filter stays hidden. */
  /* ---------- Insights: "Tell me what you're looking for" ----------
     The articles are ranked here in the browser (title, summary, takeaways and keywords on each card). When the
     Apps Script is set, AI picks up to three of the best six and says why each fits; otherwise the top three show
     with their summaries. */
  function initInsightFinder() {
    var box = $("#insight-finder");
    if (!box) return;
    var form = $("form", box), input = $("input", form), out = $(".art-finder-out", box), seq = 0;
    var cards = $$(".card.insight[data-id]");
    var docs = cards.map(function (c) {
      var title = $("h3", c).textContent.trim(), topic = $(".eyebrow", c).textContent.trim(), find = c.getAttribute("data-find") || "";
      var toks = tokens(title + " " + title + " " + topic + " " + find).map(stem), tf = {};
      toks.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
      return { el: c, id: c.getAttribute("data-id"), title: title, topic: topic, cat: c.getAttribute("data-cat"),
        desc: $("p", c).textContent.trim(), find: find, href: c.getAttribute("href"), ext: c.target === "_blank", tf: tf, len: toks.length };
    });
    var df = {}, avg = 0;
    docs.forEach(function (d) { Object.keys(d.tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; }); avg += d.len; });
    avg = avg / Math.max(1, docs.length);
    function rank(q) {
      var terms = {};
      tokens(q).forEach(function (t) {
        terms[stem(t)] = 1;
        (SYN[t] || SYN[stem(t)] || []).forEach(function (x) { tokens(x).forEach(function (y) { if (!terms[stem(y)]) terms[stem(y)] = 0.45; }); });
      });
      return docs.map(function (d) {
        var s = 0;
        Object.keys(terms).forEach(function (t) {
          var f = d.tf[t];
          if (!f) return;
          var idf = Math.log(1 + (docs.length - df[t] + 0.5) / (df[t] + 0.5));
          s += terms[t] * idf * (f * 2.4) / (f + 1.4 * (0.3 + 0.7 * d.len / avg));
        });
        return { d: d, s: s };
      }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; });
    }
    function clearPicks() {
      cards.forEach(function (c) { c.classList.remove("picked"); var b = $(".pick-badge", c); if (b) b.remove(); });
    }
    function render(q, picks, ai) {
      clearPicks();
      var head = '<div class="ask-q">“' + esc(q) + "”</div>";
      if (!picks.length) {
        out.innerHTML = head + '<p class="muted" style="margin:0 0 10px">We haven\'t written about that yet. Try different words, browse the topics below, or ask us directly.</p>' +
          '<div class="btn-row"><a class="btn sm" href="/contact?reason=other&amp;topic=' + encodeURIComponent(q) + '#message">Ask us about it</a></div>' + toolFor(q, []);
        return;
      }
      var all = $('.insight-filter [data-cat="all"]');
      if (picks.some(function (p) { return p.d.el.hidden; }) && all) all.click();   // a pick hidden by the topic filter: show everything
      out.innerHTML = head + picks.map(function (p, i) {
        p.d.el.classList.add("picked");
        p.d.el.insertAdjacentHTML("afterbegin", '<span class="pick-badge" aria-hidden="true">' + (i + 1) + "</span>");
        return '<a class="pick cat-' + p.d.cat + '" href="' + esc(p.d.href) + '"' + (p.d.ext ? ' target="_blank" rel="noopener"' : "") + '><span class="num">' + (i + 1) + "</span><span><b>" + esc(p.d.title) +
          (p.d.ext ? ' <span class="ext" aria-hidden="true">↗</span><span class="sr-only"> (on LinkedIn, opens in a new tab)</span>' : "") +
          "</b><small>" + esc(p.d.topic) + (p.d.ext ? " · on LinkedIn" : "") + "</small><span class=\"why\">" + esc(p.why || p.d.desc) + "</span></span></a>";
      }).join("") + (ai ? '<p class="ask-fine" style="margin:2px 0 0">Suggested by Compass from the article summaries. The numbered cards below are highlighted.</p>' : "") + toolFor(q, picks);
    }
    // "Put it into practice": the free tool whose keywords best match the request (and, a little, the picked articles).
    var tools = [];
    try { tools = JSON.parse(box.getAttribute("data-tools")) || []; } catch (e) { tools = []; }
    tools.forEach(function (tl) { tl.keyset = {}; tokens(tl.keys + " " + tl.name).forEach(function (k) { tl.keyset[stem(k)] = 1; }); });
    function toolFor(q, picks) {
      var asked = {}, read = {};
      tokens(q).forEach(function (w) { asked[stem(w)] = 1; });
      picks.forEach(function (p) { tokens(p.d.title + " " + p.d.find).forEach(function (w) { read[stem(w)] = 1; }); });
      var best = null, bestScore = 0;
      tools.forEach(function (tl) {
        var s = 0;
        Object.keys(asked).forEach(function (w) { if (tl.keyset[w]) s += 1; });
        Object.keys(read).forEach(function (w) { if (tl.keyset[w]) s += 0.08; });
        if (s > bestScore) { bestScore = s; best = tl; }
      });
      if (!best || bestScore < 1) return "";
      var ext = best.ext ? ' target="_blank" rel="noopener"' : "";
      return '<div class="finder-tool"><span class="finder-tool-label">Put it into practice</span><div><b>' + esc(best.name) + '</b> <span class="pill">' + esc(best.kind) + "</span></div><p>" + esc(best.desc) + "</p>" +
        '<div class="btn-row"><a class="btn sm" data-tool href="' + esc(best.href) + '"' + ext + ">" + (/coming soon/.test(best.name) ? "Vote for it" : "Open the tool") + (best.ext ? ' <span class="sr-only">(opens in a new tab)</span>' : "") + "</a>" +
        (best.also ? '<a class="btn sm ghost" href="' + esc(best.also[1]) + '" target="_blank" rel="noopener">' + esc(best.also[0]) + ' <span class="sr-only">(opens in a new tab)</span></a>' : "") + "</div></div>";
    }
    out.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("[data-tool]");
      if (a) track("finder_tool", { tool: a.textContent.trim(), href: a.getAttribute("href") });
    });
    function run(q) {
      q = q.trim().slice(0, 300);
      if (!q) return;
      input.value = q;
      var mine = ++seq, ranked = rank(q);
      track("article_finder", { mode: ASK_ENDPOINT ? "ai" : "search" });
      var local = ranked.filter(function (r) { return r.s > 0.6; }).slice(0, 3).map(function (r) { return { d: r.d }; });
      if (!ASK_ENDPOINT || !ranked.length) {
        if (!ranked.length && ASK_ENDPOINT) fetch(ASK_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ type: "recommend", q: q, cid: visitorId(), sources: [] }) }).catch(function () {});
        return render(q, local, false);
      }
      out.innerHTML = '<div class="ask-q">“' + esc(q) + '”</div><p class="ask-thinking" style="margin:0">Finding the best fit…</p>';
      var top = ranked.slice(0, 6).map(function (r) { return r.d; });
      fetch(ASK_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ type: "recommend", q: q, cid: visitorId(), sources: top.map(function (d) { return { id: d.id, title: d.title, text: d.topic + ". " + d.find }; }) }) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (mine !== seq) return;
          if (!res || !res.ok || !Array.isArray(res.picks)) return render(q, local, false);
          render(q, res.picks.map(function (p) { var d = top[p.n - 1]; return d && { d: d, why: p.why }; }).filter(Boolean), true);
        })
        .catch(function () { if (mine === seq) render(q, local, false); });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); run(input.value); });
    $$(".ask-suggest button", box).forEach(function (b) { b.addEventListener("click", function () { run(b.textContent); }); });
    box.hidden = false;
  }

  /* "Get the spreadsheet" (Google Sheets or Excel): one menu open at a time; a click outside, a choice or Escape closes it. */
  function initSheetMenus() {
    var menus = document.querySelectorAll(".dl-menu");
    if (!menus.length) return;
    var closeAll = function (except) { menus.forEach(function (m) { if (m !== except) m.open = false; }); };
    menus.forEach(function (m) {
      m.addEventListener("toggle", function () { if (m.open) closeAll(m); });
      m.querySelectorAll(".dl-pop a, .dl-pop button").forEach(function (a) { a.addEventListener("click", function () { setTimeout(function () { m.open = false; }, 0); }); });
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".dl-menu")) closeAll(); });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var open = document.querySelector(".dl-menu[open]");
      if (open) { open.open = false; open.querySelector("summary").focus(); }
    });
  }

  function initInsightFilter() {
    var bar = $(".insight-filter");
    if (!bar) return;
    var buttons = [].slice.call(bar.querySelectorAll("button"));
    var cards = [].slice.call(document.querySelectorAll(".card.insight[data-cat]"));
    var status = $("#insight-status");
    var names = {};
    buttons.forEach(function (b) { names[b.getAttribute("data-cat")] = b.textContent.replace(/\s*\d+\s*$/, ""); });
    function show(cat, fromUser) {
      if (!names[cat]) cat = "all";
      buttons.forEach(function (b) { var on = b.getAttribute("data-cat") === cat; b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on ? 0 : -1; });
      var shown = 0;
      cards.forEach(function (c) { var on = cat === "all" || c.getAttribute("data-cat") === cat; c.hidden = !on; if (on) { shown++; c.classList.add("in"); } });
      [].slice.call(document.querySelectorAll(".insight-grid")).forEach(function (g) {
        var any = !!g.querySelector(".card.insight:not([hidden])");
        var head = g.parentNode.querySelector("[data-filter-section]");
        if (head) { head.hidden = !any; g.hidden = !any; return; }
        var empty = g.parentNode.querySelector(".insight-empty");
        if (!any && !empty) { empty = document.createElement("p"); empty.className = "insight-empty"; g.parentNode.insertBefore(empty, g); }
        if (empty) { empty.hidden = any; empty.textContent = any ? "" : "No full articles on " + names[cat] + " here yet. There's more on LinkedIn below."; }
      });
      if (status && fromUser) status.textContent = cat === "all" ? "Showing all " + shown + " articles." : "Showing " + shown + (shown === 1 ? " article" : " articles") + " about " + names[cat] + ".";
      if (fromUser) {
        try {
          var u = new URL(location.href);
          if (cat === "all") u.searchParams.delete("topic"); else u.searchParams.set("topic", cat);
          history.replaceState(null, "", u.pathname + u.search + u.hash);
        } catch (e) { /* old browser: the filter still works */ }
      }
    }
    buttons.forEach(function (b, i) {
      b.addEventListener("click", function () { show(b.getAttribute("data-cat"), true); });
      b.addEventListener("keydown", function (e) {   // arrow keys move along the group, like any radio group
        var step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        var next = buttons[(i + step + buttons.length) % buttons.length];
        next.focus(); next.click();
      });
    });
    var start = "all";
    try { start = new URL(location.href).searchParams.get("topic") || "all"; } catch (e) { /* keep all */ }
    bar.hidden = false;
    show(start, false);
  }

  /* ---------- Product+ email signup (Insights pages) ----------
     Posts { type: "subscribe" } to ASK_ENDPOINT; apps-script/ask.gs keeps the address on the Subscribers
     tab with its own unsubscribe link and sends a short welcome. */
  function initSubscribe() {
    $$("form[data-subscribe]").forEach(function (form) {
      var started = Date.now(), input = form.elements.email, status = $(".form-status", form), btn = $("button[type=submit]", form);
      function say(t, err) { status.textContent = t; status.classList.toggle("err", !!err); }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var email = input.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say("Please enter a valid email address.", true); input.focus(); return; }
        if (!ASK_ENDPOINT) { window.open(NEWSLETTER, "_blank", "noopener"); return; }
        btn.disabled = true; say("Subscribing…");
        fetch(ASK_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ type: "subscribe", email: email, page: location.pathname, website: form.elements.website.value, elapsed: Date.now() - started, cid: visitorId() }) })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok) {
              track("subscribe", { page: location.pathname });
              if (window.PALinks) window.PALinks.send("signup", { via: "newsletter" });   // the conversion, once it went through
              form.classList.add("done");
              say(res.already ? "You're already subscribed. Thanks for reading!" : "You're subscribed. Check your inbox for a welcome email.");
              input.value = "";
            } else {
              say(res && res.error === "bad_email" ? "Please enter a valid email address." : "That didn't go through. Please try again, or email us at info@productadvisory.co", true);
            }
          })
          .catch(function () { say("That didn't go through. Please try again, or email us at info@productadvisory.co", true); })
          .then(function () { btn.disabled = false; });
      });
    });
  }

  function initConsent() {
    var C = window.PAConsent;
    if (!C || document.documentElement.classList.contains("pa-embed")) return;   // inside Learning: never asked here
    var bar;
    function close() { if (bar) { bar.remove(); bar = null; document.body.classList.remove("has-consent"); } }
    function show() {
      if (bar) return;
      bar = document.createElement("div");
      bar.className = "consent"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Cookies and analytics");
      var cur = C.choice();
      if (C.privacySignal && C.privacySignal()) { toast("Your browser asks sites not to track you, so analytics cookies stay off."); return; }
      bar.innerHTML = '<div class="consent-text"><b>Cookies and analytics</b><p>We use Google Analytics and PostHog to see which pages are used, so we can improve the site, the toolkits and the free assessment. They set cookies on your device, and PostHog may record how you use a page, with anything you type hidden. We don\'t use them for advertising. <a href="/privacy-policy#cookies">Privacy Policy</a></p>' +
        (cur ? '<p class="consent-now">Your current choice: ' + (cur === "granted" ? "Accepted" : "Declined") + ".</p>" : "") + "</div>" +
        '<div class="btn-row"><button type="button" class="btn sm" data-c="granted">Accept</button><button type="button" class="btn sm ghost" data-c="denied">Decline</button></div>';
      document.body.appendChild(bar);
      document.body.classList.add("has-consent");
      bar.addEventListener("click", function (e) {
        var v = e.target.getAttribute && e.target.getAttribute("data-c");
        if (!v) return;
        C.set(v);
        close();
        toast(v === "granted" ? "Thanks. Analytics cookies are on." : "Analytics cookies are off.");
      });
    }
    $$("[data-action=cookies]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); show(); }); });
    if (C.needsPrompt()) show();
  }

  /* ---------- article figures: click or tap to see a chart full size ----------
     A modal <dialog> (Escape and the Close button close it, focus returns to the figure). On a phone the chart is
     shown wider than the screen, so its small print is readable; drag sideways to see the rest. */
  function initFigureZoom() {
    var btns = document.querySelectorAll(".post-body .fig-zoom");
    if (!btns.length || typeof HTMLDialogElement === "undefined") return;
    var dlg = document.createElement("dialog");
    dlg.className = "fig-dialog";
    dlg.setAttribute("aria-label", "Figure, full size");
    dlg.innerHTML = '<div class="fig-dialog-bar"><span class="fig-dialog-tip">Drag sideways to see the whole chart</span>' +
      '<button type="button" class="fig-dialog-close" aria-label="Close">Close <span aria-hidden="true">&times;</span></button></div>' +
      '<div class="fig-dialog-scroll"><img alt=""></div><p class="fig-dialog-cap"></p>';
    document.body.appendChild(dlg);
    var img = dlg.querySelector("img"), cap = dlg.querySelector(".fig-dialog-cap"), opener = null;
    function close() { dlg.close(); }
    dlg.querySelector(".fig-dialog-close").addEventListener("click", close);
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });   // a click on the backdrop
    dlg.addEventListener("close", function () { document.documentElement.classList.remove("fig-open"); if (opener) opener.focus(); });
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var src = b.querySelector("img"), fc = b.parentNode.querySelector("figcaption");
        img.src = src.currentSrc || src.src; img.alt = src.alt;
        cap.textContent = fc ? fc.textContent : ""; cap.hidden = !fc;
        opener = b;
        document.documentElement.classList.add("fig-open");
        dlg.showModal();
        dlg.querySelector(".fig-dialog-scroll").scrollLeft = 0;
        track("figure_zoom", { figure: (src.getAttribute("src") || "").split("/").slice(-2).join("/") });
      });
    });
  }

  /* ---------- Product+ Audio: the article player ----------
     Plays assets/audio/<slug>.mp3 (made by src/audio/make_audio.py). Chapters show as segments of the bar and as a
     list; previous/next jump between chapters and -15/+30 skip. Read along (on by default) highlights the paragraph
     being read and the words as they're spoken, and keeps it in view; scrolling away pauses the following, and
     "Back to where I'm listening" picks it up again. With read along on, a click on any paragraph plays from there.
     Each section heading gets "Listen from here". A slim player stays at the bottom once the full one is out of view.
     The position, speed and read-along choice are remembered, and phone lock screens get the chapters too. */
  function initListen() {
    var box = document.querySelector("[data-listen]");
    if (!box) return;
    var audio = box.querySelector("audio"), seek = box.querySelector(".listen-seek"), mini = document.querySelector(".listen-mini");
    var at = box.querySelector(".listen-at"), left = box.querySelector(".listen-left"), status = box.querySelector(".listen-status");
    var nowN = box.querySelector(".listen-now-n"), nowName = box.querySelector(".listen-now-name"), speedBtn = box.querySelector(".listen-speed");
    var chBtns = Array.prototype.slice.call(box.querySelectorAll(".listen-chapters button"));
    var segs = Array.prototype.slice.call(box.querySelectorAll(".listen-seg i"));
    var starts = chBtns.map(function (b) { return +b.getAttribute("data-t"); });
    var duration = +seek.max, slug = box.getAttribute("data-slug"), title = box.getAttribute("data-title");
    var started = false, dragging = false, cur = -1, marks = [25, 50, 75, 100], sent = {}, lastSave = 0;
    var KEY = "pa-listen-pos:" + slug, SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
    var UNIT = box.getAttribute("data-unit") || "Chapter", BOOK = box.getAttribute("data-book") || "";
    var nextUrl = box.getAttribute("data-next-url"), nextTitle = box.getAttribute("data-next-title"), nextSrc = box.getAttribute("data-next-src");
    var away = null;   // a book: the next chapter playing on from here while the page was hidden ({url, title})
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function clock(s) { s = Math.max(0, Math.round(s || 0)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = ("0" + s % 60).slice(-2); return h ? h + ":" + ("0" + m).slice(-2) + ":" + x : m + ":" + x; }
    function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } }
    function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function chapterAt(t) { var i = 0; starts.forEach(function (s, j) { if (t + 0.4 >= s) i = j; }); return i; }
    function endOf(i) { return i + 1 < starts.length ? starts[i + 1] : duration; }
    function play() { var p = audio.play(); if (p && p.catch) p.catch(function () { }); }
    function go(t, from) {
      t = Math.max(0, Math.min(duration - 0.5, t));
      audio.currentTime = t;
      follow = true; showFollow();
      refresh(t);
      if (audio.paused) play();
      if (from) track("audio_jump", { article: slug, from: from });
    }
    function setSpeed(v) {
      audio.playbackRate = v;
      speedBtn.textContent = v + "x";
      speedBtn.setAttribute("aria-label", "Playback speed: " + v + "x. Change it");
      store("pa-listen-speed", String(v));
    }
    function refresh(tt) {
      var t = typeof tt === "number" ? tt : audio.currentTime;
      if (away) { awayTick(t); return; }
      if (!dragging) seek.value = Math.floor(t);
      at.textContent = clock(t);
      left.textContent = clock(duration - t) + " left";
      var i = chapterAt(t);
      if (i !== cur) {
        cur = i;
        chBtns.forEach(function (b, j) { b.classList.toggle("on", j === i); b.classList.toggle("done", j < i); if (j === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
        nowN.textContent = UNIT + " " + (i + 1) + " of " + starts.length;
        nowName.textContent = chBtns[i].querySelector(".listen-ch-name").textContent;
        if (mini) mini.querySelector(".listen-mini-ch").textContent = (i + 1) + " / " + starts.length + " · " + nowName.textContent;
        document.querySelectorAll(".listen-next").forEach(function (b) { b.disabled = i >= starts.length - 1; });
      }
      chBtns.forEach(function (b, j) {
        var p = j < i ? 100 : j > i ? 0 : Math.min(100, (t - starts[j]) / Math.max(1, endOf(j) - starts[j]) * 100);
        b.querySelector(".listen-ch-bar i").style.width = p.toFixed(1) + "%";
        if (segs[j]) segs[j].style.width = p.toFixed(1) + "%";
      });
      if (mini) mini.querySelector(".listen-mini-bar i").style.width = (t / duration * 100).toFixed(1) + "%";
      var pct = t / duration * 100;
      marks.forEach(function (m) { if (pct >= m - 0.5 && !sent[m]) { sent[m] = true; track("audio_progress", { article: slug, percent: m }); } });
      if (started && Math.abs(t - lastSave) > 5) { lastSave = t; store(KEY, t > 10 && t < duration - 15 ? String(Math.floor(t)) : null); bookSave(location.pathname, title, t); }
      sleepTick();
      if ("mediaSession" in navigator && navigator.mediaSession.setPositionState && audio.duration) {
        try { navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate, position: Math.min(t, audio.duration) }); } catch (e) { }
      }
      readAlongAt(t);
    }
    function prevChapter() {
      var t = audio.currentTime, i = chapterAt(t);
      go(t - starts[i] > 3 || i === 0 ? starts[i] : starts[i - 1], "previous");   // a few seconds in, "previous" restarts the chapter
    }
    function nextChapter() { var i = chapterAt(audio.currentTime); if (i < starts.length - 1) go(starts[i + 1], "next"); }

    /* ---- read along ---- */
    var raBtn = box.querySelector(".listen-ra");
    var blocks = Array.prototype.slice.call(document.querySelectorAll(".post-body [data-t]")).filter(function (b) { return !b.closest(".listen"); });
    var bt = blocks.map(function (b) { return [+b.getAttribute("data-t"), +b.getAttribute("data-e")]; });
    var readAlong = !!raBtn && read("pa-read-along") !== "off", follow = true, active = -1, words = null, lastWord = -1, raf = 0, autoScrolling = 0;
    function blockAt(t) {
      for (var i = 0; i < bt.length; i++) { if (t >= bt[i][0] - 0.05 && t < (i + 1 < bt.length ? bt[i + 1][0] : bt[i][1] + 1)) return i; }
      return -1;
    }
    // Each word of a block in its own <span>, with when it is spoken (its share of the block's time, by length).
    function wrapWords(el) {
      if (el._words) return el._words;
      var list = [], walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: function (x) { return x.parentNode.closest("sup") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      // where each word sits in the block's text with spaces tidied (as the narration counts it), for the sentence marks
      var flat = "";
      nodes.forEach(function (node) {
        var parts = node.nodeValue.split(/(\s+)/);
        if (parts.length < 2 && !node.nodeValue.trim()) { if (node.nodeValue && flat && flat.slice(-1) !== " ") flat += " "; return; }
        var frag = document.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); if (flat && flat.slice(-1) !== " ") flat += " "; return; }
          var w = document.createElement("span"); w.className = "ra-w"; w.textContent = p; w._ch = flat.length; flat += p; frag.appendChild(w); list.push(w);
        });
        node.parentNode.replaceChild(frag, node);
      });
      var total = list.reduce(function (a, w) { return a + w.textContent.length + 1; }, 0) || 1, acc = 0;
      list.forEach(function (w) { w._at = acc / total; acc += w.textContent.length + 1; });
      // the book knows when each sentence starts (data-s: "offset:seconds,..."), so the words follow the voice closely
      el._anchors = (el.getAttribute("data-s") || "").split(",").filter(Boolean).map(function (x) { var p = x.split(":"); return [+p[0], +p[1]]; });
      el._chars = flat.length;
      el._words = list;
      return list;
    }
    function clearActive() {
      if (active > -1) { blocks[active].classList.remove("ra-on"); (blocks[active]._words || []).forEach(function (w) { w.classList.remove("ra-now", "ra-done"); }); }
      active = -1; words = null; lastWord = -1;
    }
    function readAlongAt(t) {
      if (!readAlong || !started) { if (active > -1) clearActive(); return; }
      var i = blockAt(t);
      if (i !== active) {
        clearActive();
        if (i < 0) return;
        active = i; blocks[i].classList.add("ra-on"); words = wrapWords(blocks[i]);
        if (follow) keepInView(blocks[i]);
      }
      if (!words || !words.length) return;
      var el = blocks[active], A = el._anchors || [], k = 0, j;
      if (A.length > 1) {
        var s = 0;
        for (j = 0; j < A.length; j++) if (A[j][1] <= t) s = j;
        var sEnd = s + 1 < A.length ? A[s + 1][1] - 0.22 : bt[active][1], cEnd = s + 1 < A.length ? A[s + 1][0] : el._chars;
        var ch = A[s][0] + Math.max(0, Math.min(1, (t - A[s][1]) / Math.max(0.2, sEnd - A[s][1]))) * (cEnd - A[s][0]);
        for (j = 0; j < words.length; j++) { if (words[j]._ch <= ch) k = j; }
      } else {
        var f = (t - bt[active][0]) / Math.max(0.2, bt[active][1] - bt[active][0]);
        for (j = 0; j < words.length; j++) { if (words[j]._at <= f) k = j; }
      }
      if (k !== lastWord) {
        words.forEach(function (w, j) { w.classList.toggle("ra-done", j < k); w.classList.toggle("ra-now", j === k); });
        lastWord = k;
      }
    }
    function keepInView(el) {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      if (r.top > vh * 0.18 && r.bottom < vh * 0.72) return;
      autoScrolling = Date.now();
      el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    }
    function loop() { raf = 0; if (!audio.paused && readAlong) { readAlongAt(audio.currentTime); raf = requestAnimationFrame(loop); } }
    function showFollow() { var b = mini && mini.querySelector(".listen-follow"); if (b) b.hidden = follow || !readAlong || !started; }
    // the reader scrolling the page themselves stops the following until they ask for it again
    ["wheel", "touchmove", "keydown"].forEach(function (ev) {
      window.addEventListener(ev, function (e) {
        if (!readAlong || audio.paused || Date.now() - autoScrolling < 900) return;
        if (ev === "keydown" && ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].indexOf(e.key) < 0) return;
        if (ev === "keydown" && e.key === " " && e.target !== document.body) return;
        if (follow) { follow = false; showFollow(); }
      }, { passive: true });
    });
    if (mini) mini.querySelector(".listen-follow").addEventListener("click", function () {
      follow = true; showFollow();
      if (active > -1) keepInView(blocks[active]); else readAlongAt(audio.currentTime);
    });
    function setReadAlong(on) {
      readAlong = on && !!raBtn;
      if (raBtn) raBtn.setAttribute("aria-pressed", String(readAlong));
      document.documentElement.classList.toggle("read-along", readAlong && started);
      store("pa-read-along", readAlong ? null : "off");
      if (!readAlong) clearActive(); else { follow = true; readAlongAt(audio.currentTime); if (!audio.paused && !raf) raf = requestAnimationFrame(loop); }
      showFollow();
    }
    if (raBtn) raBtn.addEventListener("click", function () { setReadAlong(!readAlong); track("audio_read_along", { article: slug, on: readAlong }); });
    // with read along on, a click on a paragraph plays from it (but not a click on a link, or while selecting text)
    blocks.forEach(function (b, i) {
      b.addEventListener("click", function (e) {
        if (!readAlong || !started || e.target.closest("a, button") || String(window.getSelection && window.getSelection()).length) return;
        go(bt[i][0], "paragraph");
      });
    });

    /* ---- controls ---- */
    document.querySelectorAll(".listen .listen-play, .listen-mini .listen-play").forEach(function (b) {
      b.addEventListener("click", function () { if (audio.paused) play(); else audio.pause(); });
    });
    document.querySelectorAll(".listen-next").forEach(function (b) { b.addEventListener("click", nextChapter); });
    box.querySelector(".listen-prev").addEventListener("click", prevChapter);
    box.querySelectorAll("[data-skip]").forEach(function (b) { b.addEventListener("click", function () { go(audio.currentTime + +b.getAttribute("data-skip")); }); });
    chBtns.forEach(function (b) { b.addEventListener("click", function () { go(+b.getAttribute("data-t"), "chapter"); }); });
    speedBtn.addEventListener("click", function () { setSpeed(SPEEDS[(SPEEDS.indexOf(audio.playbackRate) + 1) % SPEEDS.length]); });
    seek.addEventListener("input", function () { dragging = true; at.textContent = clock(+seek.value); });
    seek.addEventListener("change", function () { dragging = false; go(+seek.value); });
    var chToggle = box.querySelector(".listen-chtoggle"), chList = box.querySelector(".listen-chapters");
    function setChapters(open) { chToggle.setAttribute("aria-expanded", String(open)); chList.hidden = !open; }
    var chPref = read("pa-listen-chapters");
    setChapters(chPref ? chPref === "open" : window.innerWidth >= 700);
    chToggle.addEventListener("click", function () { var open = chList.hidden; setChapters(open); store("pa-listen-chapters", open ? "open" : "closed"); });
    var more = box.querySelector(".listen-more");
    document.addEventListener("click", function (e) { if (more.open && !more.contains(e.target)) more.open = false; });
    // "Listen" under the title: go to the player and start
    document.querySelectorAll("[data-listen-start]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); if (audio.paused) play(); });
    });

    audio.addEventListener("play", function () {
      document.querySelectorAll(".listen, .listen-mini").forEach(function (x) { x.classList.add("playing"); });
      document.querySelectorAll(".listen .listen-play, .listen-mini .listen-play").forEach(function (b) { b.setAttribute("aria-label", "Pause"); });
      status.textContent = "Playing";
      box.querySelector(".listen-resume").hidden = true;
      if (!started) { started = true; track("audio_play", { article: slug }); }
      document.documentElement.classList.toggle("read-along", readAlong);
      if (readAlong && !raf) raf = requestAnimationFrame(loop);
      showMini(); showFollow();
    });
    audio.addEventListener("pause", function () {
      document.querySelectorAll(".listen, .listen-mini").forEach(function (x) { x.classList.remove("playing"); });
      document.querySelectorAll(".listen .listen-play, .listen-mini .listen-play").forEach(function (b) { b.setAttribute("aria-label", "Play"); });
      status.textContent = "Paused";
      store(KEY, audio.currentTime > 10 && audio.currentTime < duration - 15 ? String(Math.floor(audio.currentTime)) : null);
    });
    audio.addEventListener("ended", function () {
      if (away) { awayEnded(); return; }
      store(KEY, null); clearActive();
      if (nextUrl && sleep !== "end") return upNext();
      if (sleep === "end") setSleep(0);
      status.textContent = "Finished. Thanks for listening.";
      if (BOOK) bookSave(location.pathname, title, null);
    });
    audio.addEventListener("timeupdate", function () { refresh(); });

    // pick up where you left off
    var saved = +read(KEY) || 0, resume = box.querySelector(".listen-resume");
    if (saved > 10 && saved < duration - 15) {
      resume.textContent = "Resume from " + clock(saved);
      resume.hidden = false;
      refresh(saved);
      resume.addEventListener("click", function () { go(saved, "resume"); });
    } else refresh(0);

    // "Listen from here" on each section heading: its chapter has the same name (or, failing that, the same place in order)
    var norm = function (x) { return String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
    var names = chBtns.map(function (b) { return norm(b.querySelector(".listen-ch-name").textContent); });
    var heads = Array.prototype.slice.call(document.querySelectorAll(".post-body h2")).filter(function (h) { return !h.closest(".post-faq, .takeaways, .listen"); });
    heads.forEach(function (h, k) {
      var i = names.indexOf(norm(h.textContent));
      if (i < 0 && heads.length === starts.length - 1) i = k + 1;
      if (i < 1) return;
      var b = document.createElement("button");
      b.type = "button"; b.className = "listen-here";
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z"/></svg>Listen from here <span>' + clock(starts[i]) + "</span>";
      b.setAttribute("aria-label", "Listen from here " + clock(starts[i]) + ", " + h.textContent);   // starts with what it shows
      b.addEventListener("click", function () { go(starts[i], "heading"); });
      h.insertAdjacentElement("afterend", b);
    });

    // the slim player at the bottom, once the full one is out of view and something has played
    var inView = true;
    function showMini() { if (mini) mini.hidden = !started || inView; }
    if (mini && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; showMini(); }, { threshold: 0 }).observe(box);
      mini.querySelector(".listen-mini-up").addEventListener("click", function () {
        box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        setTimeout(function () { box.querySelector(".listen-play").focus({ preventScroll: true }); }, 400);
      });
    }

    // lock screen, headphones and car controls
    if ("mediaSession" in navigator) {
      try {
        setMeta(title);
        var ms = navigator.mediaSession;
        ms.setActionHandler("play", play);
        ms.setActionHandler("pause", function () { audio.pause(); });
        ms.setActionHandler("previoustrack", prevChapter);
        ms.setActionHandler("nexttrack", nextChapter);
        ms.setActionHandler("seekbackward", function (d) { go(audio.currentTime - ((d && d.seekOffset) || 15)); });
        ms.setActionHandler("seekforward", function (d) { go(audio.currentTime + ((d && d.seekOffset) || 30)); });
        ms.setActionHandler("seekto", function (d) { if (d && typeof d.seekTime === "number") go(d.seekTime); });
      } catch (e) { /* older browsers: the page controls still work */ }
    }

    function setMeta(t) {
      if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
      var cover = box.getAttribute("data-cover") || "/assets/audio/podcast-cover.jpg";
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: t, artist: BOOK ? "Robert Merrell · Product Advisory" : "Product Advisory",
          album: box.getAttribute("data-album") || "Product+ Audio", artwork: [{ src: cover, sizes: "3000x3000", type: "image/jpeg" }] });
      } catch (e) { /* older browsers */ }
    }

    /* ---- the book: where you are in it, and going on to the next chapter ----
       Each book page remembers its own place (above); the book also remembers the last page listened to, for
       "Continue listening" on the book's landing page. At the end of a chapter the next one starts: on screen, after a
       short "Up next" (which can be cancelled) by opening its page, where it plays on; with the phone locked or the tab
       in the background, right here, without leaving the page, and the page offers to catch up when you come back. */
    function bookSave(url, t, sec) {
      if (!BOOK) return;
      try {
        if (sec === null) localStorage.removeItem("pa-book-pos:" + BOOK);
        else localStorage.setItem("pa-book-pos:" + BOOK, JSON.stringify({ url: url, title: t, t: Math.floor(sec || 0), at: Date.now() }));
      } catch (e) { }
    }
    var upTimer = 0;
    function upNext() {
      if (document.hidden) return goAway();
      var n = 5, btn = box.querySelector(".listen-resume");
      var tick = function () {
        if (n <= 0) { btn.hidden = true; return goNext(0); }
        status.textContent = "Up next in " + n + ": " + nextTitle;
        n--; upTimer = setTimeout(tick, 1000);
      };
      btn.textContent = "Cancel"; btn.hidden = false;
      btn.onclick = function () { clearTimeout(upTimer); btn.hidden = true; btn.onclick = null; status.textContent = "Finished. Up next: " + nextTitle; track("audio_next_cancel", { from: slug }); };
      track("audio_next", { from: slug, how: "page" });
      tick();
    }
    function goNext(t) {
      try { sessionStorage.setItem("pa-listen-auto", nextUrl); } catch (e) { }
      location.href = nextUrl + (t > 1 ? "#listen-t=" + Math.floor(t) : "#listen");
    }
    function goAway() {
      away = { url: nextUrl, title: nextTitle };
      track("audio_next", { from: slug, how: "background" });
      clearActive();
      audio.src = nextSrc; play();
      setMeta(nextTitle);
      status.textContent = "Now playing: " + nextTitle;
      var btn = box.querySelector(".listen-resume");
      btn.textContent = "Go to " + nextTitle; btn.hidden = false;
      btn.onclick = function () { goNext(audio.currentTime); };
    }
    function awayTick(t) {
      at.textContent = clock(t);
      if (audio.duration) left.textContent = clock(audio.duration - t) + " left";
      if (Math.abs(t - lastSave) > 5) { lastSave = t; bookSave(away.url, away.title, t); }
      if ("mediaSession" in navigator && navigator.mediaSession.setPositionState && audio.duration) {
        try { navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate, position: Math.min(t, audio.duration) }); } catch (e) { }
      }
      sleepTick();
    }
    function awayEnded() { status.textContent = "Finished " + away.title + ". Open it to go on."; bookSave(away.url, away.title, 0); }
    // back on the page after the next chapter started in the background: offer to catch up (it keeps playing either way)
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && away) { var btn = box.querySelector(".listen-resume"); btn.textContent = "Go to " + away.title + " (" + clock(audio.currentTime) + ")"; btn.hidden = false; }
    });

    /* ---- sleep timer: off, 15, 30, 45 or 60 minutes, or the end of this chapter (or article) ---- */
    var sleep = 0, sleepAt = 0, sleepBtn = box.querySelector(".listen-sleep"), SLEEPS = [0, 15, 30, 45, 60, "end"];
    function setSleep(v) {
      sleep = v; sleepAt = typeof v === "number" && v ? Date.now() + v * 60000 : 0;
      if (!sleepBtn) return;
      var lab = !v ? "Off" : v === "end" ? "End of " + (BOOK ? "chapter" : "article") : v + " min";
      sleepBtn.querySelector("span").textContent = v ? lab : "Sleep";
      sleepBtn.classList.toggle("on", !!v);
      sleepBtn.setAttribute("aria-label", "Sleep timer: " + lab + ". Change it");
    }
    function sleepTick() {
      if (!sleepAt) return;
      var left = sleepAt - Date.now();
      if (left <= 0) { setSleep(0); audio.pause(); status.textContent = "Sleep timer: paused. Sleep well."; track("audio_sleep_done", { article: slug }); return; }
      if (sleepBtn) sleepBtn.querySelector("span").textContent = Math.ceil(left / 60000) + " min";
    }
    if (sleepBtn) {
      setSleep(0);
      sleepBtn.addEventListener("click", function () { setSleep(SLEEPS[(SLEEPS.indexOf(sleep) + 1) % SLEEPS.length]); track("audio_sleep", { article: slug, value: String(sleep) }); });
    }

    /* ---- "Save this moment": the sentence being read, as a highlight with a note (assets/js/notes.js) ---- */
    var saveBtn = box.querySelector(".listen-save");
    function sentenceRange(t) {
      var i = blockAt(t);
      if (i < 0) return null;
      var el = blocks[i], ws = wrapWords(el), A = el._anchors || [], from = 0, to = el._chars;
      for (var j = 0; j < A.length; j++) if (A[j][1] <= t) { from = A[j][0]; to = j + 1 < A.length ? A[j + 1][0] : el._chars; }
      var inS = ws.filter(function (w) { return w._ch >= from && w._ch < to; });
      if (!inS.length) inS = ws;
      if (!inS.length) return null;
      var r = document.createRange();
      r.setStartBefore(inS[0]); r.setEndAfter(inS[inS.length - 1]);
      return r;
    }
    function showSave() { if (saveBtn) saveBtn.hidden = !(window.PANotes && blocks.length && started && !away); }
    if (saveBtn) {
      saveBtn.addEventListener("click", function () {
        var r = sentenceRange(audio.currentTime);
        if (!r || !window.PANotes) return;
        var wasPlaying = !audio.paused;
        if (window.PANotes.saveRange(r, "Saved while listening, at " + clock(audio.currentTime) + ".")) {
          track("audio_save_moment", { article: slug });
          if (wasPlaying) status.textContent = "Saved to your notes. Still playing.";
        }
      });
      document.addEventListener("pa:notes-ready", showSave);
      audio.addEventListener("play", showSave);
    }

    // arriving from the previous chapter (it played on into this one), or from "Continue listening"
    var auto = null, hm = /#listen-t=(\d+)/.exec(location.hash);
    try { auto = sessionStorage.getItem("pa-listen-auto"); if (auto) sessionStorage.removeItem("pa-listen-auto"); } catch (e) { }
    if (hm || (auto && location.pathname === auto.split("#")[0])) {
      var from = hm ? +hm[1] : 0;
      box.classList.add("open");
      $$('.fmts [data-open="listen"]').forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
      if (hm) history.replaceState(null, "", location.pathname + "#listen");
      setTimeout(function () {
        audio.currentTime = from; refresh(from);
        var p = audio.play();
        if (p && p.catch) p.catch(function () {   // the browser wants a tap first
          var btn = box.querySelector(".listen-resume");
          btn.textContent = "Continue listening" + (from ? " from " + clock(from) : ""); btn.hidden = false;
          btn.onclick = function () { btn.hidden = true; go(from, "continue"); };
          box.scrollIntoView({ block: "center" });
        });
      }, 60);
    }

    setSpeed(SPEEDS.indexOf(+read("pa-listen-speed")) > -1 ? +read("pa-listen-speed") : 1);
    if (raBtn) raBtn.setAttribute("aria-pressed", String(readAlong));
    var dl = box.querySelector(".listen-dl"); if (dl) dl.addEventListener("click", function () { track("audio_download", { article: slug }); });
  }

  /* The book's landing page: "Continue listening" where you left off, from any chapter (saved by initListen). */
  function initBookResume() {
    // a chapter picked to listen to starts playing when its page opens
    $$("a[data-listen-go]").forEach(function (a) {
      a.addEventListener("click", function () { try { sessionStorage.setItem("pa-listen-auto", a.pathname); } catch (e) { } });
    });
    $$("[data-book-resume]").forEach(function (box) {
      var p = null;
      try { p = JSON.parse(localStorage.getItem("pa-book-pos:" + box.getAttribute("data-book-resume")) || "null"); } catch (e) { }
      if (!p || !p.url || !/^\/books\//.test(p.url)) return;
      var m = Math.floor((p.t || 0) / 60), s = ("0" + Math.floor((p.t || 0) % 60)).slice(-2);
      var a = document.createElement("a");
      a.className = "ae-continue"; a.href = p.url + (p.t > 5 ? "#listen-t=" + Math.floor(p.t) : "#listen");
      a.innerHTML = "<b>Continue listening</b><span></span>";
      a.querySelector("span").textContent = p.title + (p.t > 5 ? " · " + m + ":" + s : "");
      a.addEventListener("click", function () { try { sessionStorage.setItem("pa-listen-auto", p.url); } catch (e) { } track("audio_book_continue", {}); });
      box.appendChild(a); box.hidden = false;
    });
  }

  /* "Copy the podcast feed (RSS)": copies the feed's address for pasting into a podcast app (opens the feed if copying isn't possible). */
  function initFeedCopy() {
    document.querySelectorAll("[data-copy-feed]").forEach(function (feed) {
      feed.addEventListener("click", function (e) {
        if (!navigator.clipboard) return;
        e.preventDefault();
        navigator.clipboard.writeText(feed.href).then(function () { toast("Podcast feed copied. Paste it into your podcast app."); track("podcast_feed_copy", {}); },
          function () { location.href = feed.href; });
      });
    });
  }

  /* The quick tour (assets/js/guide.js) loads only on pages with a tour button. */
  function initGuide() {
    if (!document.querySelector("[data-guide]") || document.querySelector("script[data-guide-js]")) return;
    var sc = document.createElement("script");
    sc.src = "/assets/js/guide.js"; sc.defer = true; sc.setAttribute("data-guide-js", "");
    document.body.appendChild(sc);
  }

  /* ---------- Help ----------
     The Help button in the header: this page's quick tour (guide.js), every other tour on the site (each link starts
     it), search, a few quick answers and how to reach us. Once someone takes a tour its button leaves the page, so
     Help is where tours live. The list comes from src/guides.json (built into the button's data-tours). A dot on Help
     says a tour they took has changed since ("New"). */
  var helpEl, helpFocus;
  function toursTaken() {
    var m = {};
    try {
      (JSON.parse(localStorage.getItem("pa-tours-taken") || "[]") || []).forEach(function (e) {
        if (typeof e !== "string") return;
        var at = e.lastIndexOf("@"), id = at > 0 ? e.slice(0, at) : e, v = at > 0 ? parseInt(e.slice(at + 1), 10) || 1 : 1;
        if (v > (m[id] || 0)) m[id] = v;
      });
    } catch (e) { /* storage off */ }
    return m;
  }
  function helpTours() {
    var b = $(".help-btn");
    try { return JSON.parse(b.getAttribute("data-tours")) || []; } catch (e) { return []; }
  }
  var HELP_FAQ = [
    ["Are the toolkits free?", "Yes. Every toolkit is free and runs right here in your browser, with nothing to sign up for. Each one also comes as a spreadsheet template."],
    ["Can I listen to or watch the articles?", "Yes. Every Insights article has a Listen button, and many have a video. The audio is also a podcast, Product+ Audio, on Spotify."],
    ["How do I talk to someone?", "Book a free 30 minute call at a time that suits you, or send us a note from the Contact page."],
    ["Can I change how the site looks?", "Yes. Make it yours (the sliders button) sets text size, contrast, motion and light or dark, and remembers it."]
  ];
  function buildHelp() {
    helpEl = document.createElement("div");
    helpEl.className = "help-backdrop";
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    var faq = HELP_FAQ.map(function (f) { return "<details><summary>" + esc(f[0]) + "</summary><p>" + esc(f[1]) + "</p></details>"; }).join("");
    helpEl.innerHTML = '<div class="help-panel" role="dialog" aria-modal="true" aria-labelledby="helpTitle">' +
      '<div class="help-head"><h2 id="helpTitle">Help</h2><button type="button" class="help-x" aria-label="Close Help">&times;</button></div>' +
      '<div class="help-body">' +
      '<button type="button" class="help-this" hidden><span class="help-ico" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5 3.75 6.75v13L9 17.5l6 2.25 5.25-2.25v-13L15 6.75Z" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 4.5v13M15 6.75v13" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
      '<span><b><em class="help-new" hidden>New</em>Take the tour of this page</b><small>A click through guide, about a minute</small></span></button>' +
      '<div class="help-tours-head"><h3>Tours</h3><label class="help-all"><input type="checkbox" class="help-all-cb"> <span>Show all</span></label></div>' +
      '<ul class="help-tours"></ul><p class="help-tours-done" hidden>You\u2019ve taken every tour. Turn on Show all to take one again.</p>' +
      '<h3>Find something</h3>' +
      '<button type="button" class="help-compass">' + CMARK +
      '<span><b>Ask Compass</b><small>Answers from this site, with links to where they came from</small></span></button>' +
      '<button type="button" class="help-search"><span>Search the site</span><kbd>' + (mac ? "⌘" : "Ctrl") + "</kbd><kbd>K</kbd></button>" +
      '<h3>Quick answers</h3><div class="help-faq">' + faq + "</div></div>" +
      '<div class="help-foot"><a class="btn sm" href="/book">Book a free call</a><a class="btn sm ghost" href="/contact">Contact us</a>' +
      '<a class="btn sm ghost" href="mailto:' + EMAIL + '">Email us</a></div></div>';
    document.body.appendChild(helpEl);
    $(".help-all-cb", helpEl).addEventListener("change", function () { paintTours(); track("help_tours_all", { on: this.checked ? "yes" : "no" }); });
    helpEl.addEventListener("click", function (e) {
      if (e.target === helpEl || e.target.closest(".help-x")) return closeHelp();
      if (e.target.closest(".help-this")) { closeHelp(); track("help_tour", { tour: "this page" }); if (window.PATour) window.PATour.start(); return; }
      if (e.target.closest(".help-search")) { closeHelp(); openPalette(); return; }
      if (e.target.closest(".help-compass")) { closeHelp(); track("help_compass"); openCompassAnywhere(); return; }
      var a = e.target.closest(".help-tours a");
      if (a) track("help_tour", { tour: a.getAttribute("data-id") });
    });
    helpEl.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); closeHelp(); }
      else if (e.key === "Tab") {   // keep focus in the panel
        var f = $$("a[href], button, summary, input", helpEl).filter(function (x) { return x.getClientRects().length; }), at = f.indexOf(document.activeElement);
        if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && at === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  function openHelp() {
    if (!helpEl) buildHelp();
    track("help_open");
    helpFocus = document.activeElement;
    var here = window.PATour && window.PATour.available() ? window.PATour.status() : "";
    var me = $(".help-this", helpEl);
    me.hidden = !here;
    $(".help-new", me).hidden = here !== "new";
    $("small", me).textContent = here === "new" ? "Updated with what’s new on this page" : "A click through guide, about a minute";
    $(".help-all-cb", helpEl).checked = false;   // each time Help opens, tours already taken are tucked away
    paintTours();
    helpEl.classList.add("open");
    document.documentElement.classList.add("help-on");
    $(".help-x", helpEl).focus();
  }
  /* The Tours list. Tours already taken (and not changed since) are hidden unless Show all is on, so the list is
     what's left to see; Show all brings them back to take again. */
  function paintTours() {
    var taken = toursTaken(), all = $(".help-all-cb", helpEl).checked;
    var hereBtn = $("[data-guide]"), hereId = hereBtn ? hereBtn.getAttribute("data-tour") : "";
    var list = helpTours().filter(function (t) { return t.id !== hereId; });
    var done = list.filter(function (t) { return taken[t.id] && taken[t.id] >= t.v; }).length;
    var shown = list.filter(function (t) { return all || !(taken[t.id] && taken[t.id] >= t.v); });
    $(".help-tours", helpEl).innerHTML = shown.map(function (t) {
      var got = taken[t.id] || 0, tag = got && got < t.v ? '<em class="help-new">New</em>' : got ? '<span class="help-done">Taken</span>' : "";
      return '<li><a href="' + esc(t.h) + '" data-id="' + esc(t.id) + '"><span><b>' + esc(t.n) + "</b><small>" + esc(t.a) + "</small></span>" + tag + "</a></li>";
    }).join("");
    $(".help-all", helpEl).hidden = !done;
    $(".help-all span", helpEl).textContent = done ? "Show all (" + done + " taken)" : "Show all";
    $(".help-tours-done", helpEl).hidden = shown.length > 0 || !list.length;
  }
  // Compass from Help: the corner panel on most pages, Learning's Compass on articles and the book, else search.
  function openCompassAnywhere() {
    if (cw) return cw.open();
    var fab = $("#paCompassFab");
    if (fab) return fab.click();
    openPalette();
  }
  function closeHelp() {
    if (!helpEl || !helpEl.classList.contains("open")) return;
    helpEl.classList.toggle("open", false);
    document.documentElement.classList.toggle("help-on", false);
    if (helpFocus && helpFocus.focus && helpFocus.getClientRects().length) helpFocus.focus(); else { var h = $(".help-btn"); if (h) h.focus(); }
  }
  // the dot: a tour they took has changed since
  function helpDot() {
    var b = $(".help-btn");
    if (!b) return;
    var taken = toursTaken();
    b.classList.toggle("has-new", helpTours().some(function (t) { return taken[t.id] && taken[t.id] < t.v; }));
  }
  /* "Read on your Kindle, Kobo or iPad": All, or one device's steps. It starts on the device you seem to be using
     (an iPhone, iPad or Mac shows Apple; Android shows Android; a Kindle's own browser shows Kindle), and remembers a choice. */
  function initDevicePick() {
    var pick = $("[data-er-pick]"), steps = $("#er-steps");
    if (!pick || !steps) return;
    var KEY = "pa-er-device";
    var guess = function () {
      var ua = navigator.userAgent || "";
      if (/Kindle|Silk/i.test(ua)) return "kindle";
      if (/Android/i.test(ua)) return "android";
      if (/iPhone|iPad|iPod|Macintosh/i.test(ua)) return "apple";
      return "all";
    };
    var show = function (d, save) {
      $$("[role=radio]", pick).forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-device") === d ? "true" : "false"); });
      $$("section[data-device]", steps).forEach(function (sec) { sec.hidden = d !== "all" && sec.getAttribute("data-device") !== d; });
      steps.classList.toggle("one", d !== "all");
      if (save) { try { localStorage.setItem(KEY, d); } catch (e) { /* storage off */ } track("ereader_device", { device: d }); }
    };
    $$("[role=radio]", pick).forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-device"), true); }); });
    radioKeys(pick);
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { /* storage off */ }
    show(saved || guess(), false);
  }

  function initHelp() {
    if (!$(".help-btn")) return;
    helpDot();
    window.addEventListener("pa-tours-changed", helpDot);
    window.addEventListener("storage", function (e) { if (e.key === "pa-tours-taken") helpDot(); });
    if (/[?&]help=1\b/.test(location.search)) openHelp();
  }

  /* ---------- videos ----------
     One player for the whole site: YouTube's privacy-mode player, loaded only when someone presses play.
     Progress is kept in this browser (pa_watch: slug -> {t, d, at}) for "Continue watching", the progress bars
     and "Continue from 3:12". Nothing is sent anywhere but the analytics events below. */
  var WATCH_KEY = "pa_watch";
  function watchLog() { try { return JSON.parse(store(WATCH_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function watchSave(slug, t, d) {
    if (!slug || !(d > 0)) return;
    var log = watchLog();
    log[slug] = { t: Math.round(t), d: Math.round(d), at: Date.now() };
    store(WATCH_KEY, JSON.stringify(log));
  }
  function watchState(slug) {   // null, or {pct, done, t}
    var w = watchLog()[slug];
    if (!w || !(w.d > 0) || w.t < 15) return null;
    var pct = Math.min(1, w.t / w.d);
    return { pct: pct, done: pct > 0.92, t: w.t };
  }
  function vclock(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2); }
  var ytReady = null;
  function loadYT() {
    if (ytReady) return ytReady;
    ytReady = new Promise(function (resolve) {
      if (window.YT && window.YT.Player) return resolve(window.YT);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); resolve(window.YT); };
      var sc = document.createElement("script");
      sc.src = "https://www.youtube.com/iframe_api"; sc.async = true;
      document.head.appendChild(sc);
    });
    return ytReady;
  }
  var players = [];
  /* Plays video v ({slug, id, title, ...}) inside box from `start` seconds, replacing whatever is there. */
  function playVideo(box, v, start, where) {
    players.forEach(function (p) { try { p.pauseVideo(); } catch (e) {} });
    var w = watchState(v.slug);
    if (start == null) start = w && !w.done ? w.t : 0;
    box.innerHTML = '<div class="vframe"><div></div></div>';
    var slot = box.querySelector(".vframe div"), timer = null;
    track("video_play", { article: v.slug, where: where || "", start: Math.round(start) });
    loadYT().then(function (YT) {
      var p = new YT.Player(slot, {
        host: "https://www.youtube-nocookie.com", videoId: v.id,
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, start: Math.floor(start) },
        events: {
          onStateChange: function (e) {
            clearInterval(timer);
            var save = function () { try { watchSave(v.slug, p.getCurrentTime(), p.getDuration()); } catch (x) {} };
            if (e.data === YT.PlayerState.PLAYING) timer = setInterval(save, 5000);
            if (e.data === YT.PlayerState.PAUSED) save();
            if (e.data === YT.PlayerState.ENDED) { try { watchSave(v.slug, p.getDuration(), p.getDuration()); } catch (x) {} track("video_complete", { article: v.slug }); }
            document.dispatchEvent(new CustomEvent("pa:watched"));
          }
        }
      });
      p.slug = v.slug;
      players.push(p);
    });
  }
  function thumbHtml(v) {
    var w = watchState(v.slug);
    return '<span class="vthumb"><img src="' + esc(v.thumb) + '" alt="" width="960" height="540" loading="lazy"><span class="vplay" aria-hidden="true"></span>' +
      '<span class="vlen">' + (w && w.done ? "✓ Watched" : v.mins + " min") + "</span>" +
      (w && !w.done ? '<span class="vbar" style="--p:' + Math.round(w.pct * 100) + '%"></span>' : "") + "</span>";
  }
  /* The pop-up player, used from the video cards and the Watch badges on Insights. */
  function openVideoBox(v, where) {
    var dlg = $("#vbox");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "vbox"; dlg.className = "vbox";
      dlg.innerHTML = '<div class="vbox-in"><button type="button" class="vbox-x" aria-label="Close the video">×</button><div class="vbox-stage"></div>' +
        '<div class="vbox-foot"><div><b></b><p></p></div><div class="vbox-links"></div></div></div>';
      document.body.appendChild(dlg);
      var close = function () { if (dlg.open) dlg.close(); };
      $(".vbox-x", dlg).addEventListener("click", close);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
      dlg.addEventListener("close", function () {
        $(".vbox-stage", dlg).innerHTML = "";
        players = players.filter(function (p) { return document.body.contains(p.getIframe ? p.getIframe() : null); });
        document.dispatchEvent(new CustomEvent("pa:watched"));
      });
    }
    $(".vbox-foot b", dlg).textContent = v.title;
    $(".vbox-foot p", dlg).textContent = v.dek;
    var sub = $("[data-yt-sub]");
    $(".vbox-links", dlg).innerHTML = '<a class="btn ghost sm" href="/insights/' + esc(v.slug) + '">Read the article</a>' + (sub ? sub.outerHTML : "");
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    playVideo($(".vbox-stage", dlg), v, null, where);
  }
  /* Insights in Watch mode: shown when the visitor picks Watch. */
  function showWatchView(f) {
    var view = $("#watch-view");
    if (!view) return;
    var on = f === "watch";
    view.hidden = !on;
    $$(".art-finder, .listen-promo, .insight-filter, .insight-grid.featured, #insight-status").forEach(function (el) {
      if (on) { el.setAttribute("data-watch-hid", el.hidden ? "1" : ""); el.hidden = true; }
      else if (el.hasAttribute("data-watch-hid")) { el.hidden = el.getAttribute("data-watch-hid") === "1"; el.removeAttribute("data-watch-hid"); }
    });
    if (on) renderWatchView();
  }
  function renderWatchView() {
    var view = $("#watch-view");
    if (!view) return;
    var vs = JSON.parse(view.getAttribute("data-videos") || "[]"), stage = $(".watch-stage", view);
    if (!vs.length) return;
    if (!stage.getAttribute("data-slug") || !$(".vframe", stage)) {
      var hero = vs[0];
      stage.setAttribute("data-slug", hero.slug);
      stage.innerHTML = '<button type="button" class="vfacade" aria-label="Play: ' + esc(hero.title) + '">' + thumbHtml(hero) + "</button>" +
        '<div class="watch-cap"><span class="eyebrow">Newest · ' + esc(hero.topic) + "</span><b>" + esc(hero.title) + "</b><p>" + esc(hero.dek) + "</p></div>";
    }
    var cur = stage.getAttribute("data-slug");
    var next = vs.filter(function (v) { return v.slug !== cur; }).slice(0, 3);
    $(".watch-next", view).hidden = !next.length;
    $(".watch-next ol", view).innerHTML = next.map(function (v) {
      return '<li><button type="button" data-slug="' + esc(v.slug) + '">' + thumbHtml(v) + "<b>" + esc(v.title) + "</b></button></li>";
    }).join("");
    var started = vs.filter(function (v) { var w = watchState(v.slug); return v.slug !== cur && w && !w.done; });
    var cont = $(".watch-continue", view);
    cont.hidden = !started.length;
    $(".video-grid", cont).innerHTML = started.map(function (v) {
      return '<a class="vcard" href="/insights/' + esc(v.slug) + '#video" data-slug="' + esc(v.slug) + '">' + thumbHtml(v) +
        '<span class="vcard-body"><span class="eyebrow">' + esc(v.topic) + "</span><b>" + esc(v.title) + "</b></span></a>";
    }).join("");
    $$(".vrow-track .vcard", view).forEach(function (a) {
      var v = vs.filter(function (x) { return x.slug === a.getAttribute("data-slug"); })[0];
      if (v) $(".vthumb", a).outerHTML = thumbHtml(v);
    });
  }
  /* The topic rows in Watch: each scrolls sideways (a swipe, a trackpad, or its ‹ › buttons). A button greys out
     at the end of its row, and both hide when the whole row fits. */
  function initVideoRows() {
    $$(".vrow").forEach(function (row) {
      var track = $(".vrow-track", row), btns = $$(".vrow-btn", row);
      var sync = function () {
        var max = track.scrollWidth - track.clientWidth;
        $(".vrow-nav", row).hidden = max < 4;
        btns[0].disabled = track.scrollLeft < 4;
        btns[1].disabled = track.scrollLeft > max - 4;
      };
      btns.forEach(function (b) {
        b.addEventListener("click", function () {
          track.scrollBy({ left: +b.getAttribute("data-dir") * track.clientWidth * 0.85, behavior: reducedMotion() ? "auto" : "smooth" });
        });
      });
      track.addEventListener("scroll", sync, { passive: true });
      window.addEventListener("resize", sync);
      new MutationObserver(sync).observe($("#watch-view"), { attributes: true, attributeFilter: ["hidden"] });
      sync();
    });
  }
  function initVideos() {
    initVideoRows();
    var view = $("#watch-view"), vs = view ? JSON.parse(view.getAttribute("data-videos") || "[]") : [];
    var bySlug = function (s) { return vs.filter(function (v) { return v.slug === s; })[0]; };
    if (view) {
      view.addEventListener("click", function (e) {
        var facade = e.target.closest(".watch-stage .vfacade");
        if (facade) { var hero = bySlug($(".watch-stage", view).getAttribute("data-slug")); playVideo($(".watch-stage", view), hero, null, "insights_hero"); return; }
        var nx = e.target.closest(".watch-next button");
        if (nx) {   // play it up top, in the big player
          var v = bySlug(nx.getAttribute("data-slug")), stage = $(".watch-stage", view);
          stage.setAttribute("data-slug", v.slug);
          playVideo(stage, v, null, "insights_next");
          renderWatchView();
          stage.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
          return;
        }
        var card = e.target.closest(".vcard");
        if (card && !e.metaKey && !e.ctrlKey && !e.shiftKey && bySlug(card.getAttribute("data-slug"))) {
          e.preventDefault();
          openVideoBox(bySlug(card.getAttribute("data-slug")), "insights_grid");
        }
      });
      document.addEventListener("pa:watched", function () { if (!view.hidden) renderWatchView(); });
    }
    /* Read · Listen · Watch badges on the Insights cards go straight to that format; Watch plays here. */
    $$(".insight .fmt[data-go]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var card = b.closest("a.insight");
        if (!card || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        var go = b.getAttribute("data-go"), v = bySlug(card.getAttribute("data-id"));
        track("format_badge", { article: card.getAttribute("data-id"), format: go.replace("#", "") || "read" });
        if (go === "#video" && v) return openVideoBox(v, "insights_badge");
        location.href = (card.getAttribute("data-href") || card.getAttribute("href")).split("#")[0] + go;
      });
    });
    /* A click on the card itself opens the article at its first paragraph (past the title and cover), so reading
       starts straight away. Readers who chose Listen or Watch in Make it yours still land at the top, where the
       player or video opens for them (initFormatLanding). */
    $$("a.insight[href^='/insights/']").forEach(function (card) {
      card.addEventListener("click", function (e) {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        var f = window.SitePrefs && window.SitePrefs.current().format;
        if (f === "listen" || f === "watch") return;
        e.preventDefault();
        location.href = card.getAttribute("href").split("#")[0] + "#read";
      });
    });
    /* The article's video: a picture until play; "Watch this section" jumps in at that chapter. */
    var fig = $("#video[data-video]");
    if (!fig) return;
    var v = JSON.parse(fig.getAttribute("data-video")), frame = $(".post-video-frame", fig);
    var start = function (t, where) {
      playVideo(frame, v, t, where);
      $(".vresume", fig).hidden = true;
    };
    $(".vfacade", fig).addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); start(null, "article");
    });
    var w = watchState(v.slug), resume = $(".vresume", fig);
    if (w && !w.done) {
      resume.hidden = false;
      resume.innerHTML = '<button type="button" class="link-btn">Continue from ' + vclock(w.t) + "</button>";
      $("button", resume).addEventListener("click", function () { start(w.t, "article_resume"); });
    } else if (w && w.done) { resume.hidden = false; resume.textContent = "✓ You've watched this one."; }
    $$(".sec-watch[data-vt]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        openPanel("video", { scroll: true });
        start(+a.getAttribute("data-vt"), "article_section");
      });
    });
  }

  /* ---------- article: Listen and Watch open in place ----------
     The player and the video stay closed until someone presses Listen or Watch under the title (or arrives at #listen
     or #video, or prefers to listen or watch). Pressing it again closes it. Opening Listen starts the audio; opening
     Watch starts the video. "Watch this section" links appear once the video is open. */
  function openPanel(which, opts) {
    opts = opts || {};
    var panel = $(which === "video" ? "#video.media-panel" : "#listen.media-panel");
    if (!panel) return false;
    panel.classList.add("open");
    $$('.fmts [data-open="' + which + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
    if (which === "video") document.documentElement.classList.add("video-open");
    if (opts.scroll !== false) setTimeout(function () { panel.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" }); }, 30);
    if (opts.play) {
      if (which === "listen") { var p = $(".listen-play", panel); if (p && !panel.classList.contains("playing")) p.click(); }
      else { var f = $(".vfacade", panel); if (f) f.click(); }
    }
    return true;
  }
  function closePanel(which) {
    var panel = $(which === "video" ? "#video.media-panel" : "#listen.media-panel");
    if (!panel) return;
    if (which === "listen") { var a = $("audio", panel); if (a && !a.paused) a.pause(); }
    else { players.forEach(function (p) { try { p.pauseVideo(); } catch (e) {} }); document.documentElement.classList.remove("video-open"); }
    panel.classList.remove("open");
    $$('.fmts [data-open="' + which + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  }
  function initMediaToggles() {
    $$(".fmts [data-open]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var which = b.getAttribute("data-open");
        if (b.getAttribute("aria-expanded") === "true") { closePanel(which); track("media_close", { format: which }); return; }
        openPanel(which, { play: true });
        track("media_open", { format: which });
      });
    });
    $$("[data-open-quiet]").forEach(function (b) {   // the tour opens the player without playing it
      b.addEventListener("click", function () { openPanel(b.getAttribute("data-open-quiet"), { scroll: false }); });
    });
    var h = location.hash;
    if (h === "#listen" || h === "#video") openPanel(h === "#video" ? "video" : "listen", { play: false });
  }
  /* The rail's "In this article" marks the section on screen. */
  function initPostRail() {
    var links = $$(".post-toc a");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var mark = function () {
      var cur = null;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = i; });
      links.forEach(function (a, i) { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    var ticking = false;
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; mark(); }); } }, { passive: true });
    mark();
  }

  /* ---------- go ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initReveal();
    initScrollSpy();
    initServiceMore();
    initServiceList();
    initAsk();
    initCompassCorner();
    initPrefs();
    initSharedBar();
    initProblems();
    initFinder();
    initContact();
    initBooking();
    initInsightFilter();
    initSheetMenus();
    initInsightFinder();
    initSubscribe();
    initConsent();
    initFigureZoom();
    initListen(); initBookResume();
    initVideos();
    initMediaToggles();
    initPostRail();
    initFeedCopy();
    initGuide();
    initHelp();
    initDevicePick();
    initFormatLanding();
    var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  });

  // The training framework graphic (src/framework_graphic.py): "Show all 28 competencies" opens every domain tile
  Array.prototype.forEach.call(document.querySelectorAll('[data-fg] .fg-toggle'), function (b) {
    var box = b.closest('[data-fg]'), total = b.getAttribute('data-total');
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open)); box.classList.toggle('open', open);
      b.textContent = open ? 'Show the counts only' : 'Show all ' + total + ' competencies';
    });
  });
})();

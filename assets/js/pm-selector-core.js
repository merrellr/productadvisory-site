/* Question First framework selector: the pure logic (no page, no storage). Used by pm-selector.js on
   which-framework.html, by the toolkit pages (pm-kits.js reads the hand off), and by tests/pm-selector.test.mjs.
   State: { v:1, q, f, context, sayNo }   q: the question picked, f: the follow up answer.
   Everything people read here stays free of hyphens and dashes (scripts/check_zero_dashes.mjs). */
(function (root) {
  "use strict";
  var KIT_FILE = { rice: "rice-scoring", moscow: "moscow-prioritization", kano: "kano-model", aarrr: "aarrr-funnel", jtbd: "jobs-to-be-done", swot: "swot-analysis" };
  var KIT_NAME = { rice: "RICE Scoring", moscow: "MoSCoW Scope Triage", kano: "Kano Model", aarrr: "AARRR Funnel", jtbd: "Jobs to Be Done", swot: "SWOT Analysis" };
  var KIT_SHORT = { rice: "RICE", moscow: "MoSCoW", kano: "Kano", aarrr: "AARRR", jtbd: "JTBD", swot: "SWOT" };

  // What each toolkit is for, when to skip it, and what to bring
  var FIT = {
    rice: { why: "You have several options competing for the same team, and you can estimate how many people each reaches and how much work it takes. RICE turns that into one number per option, so the order is something you can explain.",
      notFor: "Skip it when the options are not comparable, such as a compliance fix next to a growth bet, or when nobody can estimate reach.",
      need: "A list of options, a rough reach for each, an effort estimate in person months, and the evidence behind the numbers." },
    moscow: { why: "The date is fixed and the list is too long. MoSCoW sorts the work into must, should, could and won't, and checks the musts fit the time you really have.",
      notFor: "Skip it when the date can move, because then the order matters more than the cut, and RICE fits better.",
      need: "The release date, the team's capacity in points or days, and an effort for each item." },
    kano: { why: "You need to know which features customers expect, which ones they value more of, and which ones would delight them. Kano classifies each feature from two short questions per customer.",
      notFor: "Skip it when you have no way to ask customers, or when the question is why people leave rather than what they value.",
      need: "A handful of features, and at least five customers from one segment who can answer two questions per feature." },
    aarrr: { why: "People are dropping off and you need to find where. The funnel compares acquisition, activation, retention, referral and revenue, and points to the biggest leak.",
      notFor: "Skip it when you have no counts at all, or when the product is too new for people to have gone through every step.",
      need: "A count for each stage over one period, what each stage means for your product, and a target if you have one." },
    jtbd: { why: "You are not yet sure what customers are trying to get done. The job canvas writes the job in their words, maps the forces for and against switching, and ranks the outcomes they care about.",
      notFor: "Skip it when the job is already clear and the open question is order, scope or timing.",
      need: "Notes from a few conversations with people who recently switched to you, or away from you." },
    swot: { why: "The question is whether to pursue this at all. SWOT puts your strengths and weaknesses next to the opportunities and threats outside, with evidence, and pairs them into strategies with owners.",
      notFor: "Skip it when you have already decided to go and the question is what to build first.",
      need: "A clear scope for the bet, and evidence for each point: numbers, customer quotes or market facts." }
  };

  // The six questions, each with one follow up that confirms the fit or points somewhere better
  var QUESTIONS = [
    { id: "order", kit: "rice", label: "Which should we build first?", hint: "Several good options, one team.",
      follow: { q: "Can you estimate how many people each option reaches, and how much work it takes, even roughly?", opts: [
        { id: "yes", label: "Yes, roughly", kit: "rice", reason: "You can put numbers on it, so rank it." },
        { id: "date", label: "No, the real limit is a fixed date", kit: "moscow", reason: "With a fixed date, the cut matters more than the order." },
        { id: "value", label: "No, we don't know what customers value yet", kit: "kano", reason: "Find out what customers expect and value before you rank anything." }] } },
    { id: "deadline", kit: "moscow", label: "What fits before the deadline?", hint: "A fixed date, and a list that is too long.",
      follow: { q: "Is the date truly fixed?", opts: [
        { id: "yes", label: "Yes, it can't move", kit: "moscow", reason: "A fixed date and a long list is exactly what scope triage is for." },
        { id: "no", label: "No, it could move", kit: "rice", reason: "If the date can move, rank the work and let the date follow the order." }] } },
    { id: "delight", kit: "kano", label: "Is this a must have or a delighter?", hint: "Features, and what customers expect of them.",
      follow: { q: "Can you ask at least five customers two short questions per feature?", opts: [
        { id: "yes", label: "Yes", kit: "kano", reason: "Two questions per feature is all the Kano model needs." },
        { id: "no", label: "No, we first need to learn what they are trying to do", kit: "jtbd", reason: "Learn the job first. The features only make sense against it." }] } },
    { id: "dropoff", kit: "aarrr", label: "Where are people dropping off?", hint: "Growth has stalled somewhere.",
      follow: { q: "Do you have counts for each step, even rough ones?", opts: [
        { id: "yes", label: "Yes, or we can get them", kit: "aarrr", reason: "With counts per stage, the funnel shows the biggest leak." },
        { id: "why", label: "No, and we don't know why people came in the first place", kit: "jtbd", reason: "Without counts, start with why people come. The job tells you what activation should mean." }] } },
    { id: "job", kit: "jtbd", label: "What job are customers hiring us for?", hint: "What progress they want, in their words.",
      follow: { q: "What is the decision this should feed?", opts: [
        { id: "product", label: "What to build or change", kit: "jtbd", reason: "The job canvas gives you outcomes to build toward, ranked by opportunity." },
        { id: "market", label: "Whether to enter this market at all", kit: "swot", reason: "A go or no go call needs the outside view too, so pair the job with a SWOT." }] } },
    { id: "gonogo", kit: "swot", label: "Go or no go?", hint: "Whether to pursue this at all.",
      follow: { q: "Is this one new bet, or a choice between options you already have?", opts: [
        { id: "bet", label: "One new bet", kit: "swot", reason: "One bet, in or out, is what SWOT with evidence is for." },
        { id: "choose", label: "A choice between options", kit: "rice", reason: "Choosing between options is ranking, so score them." }] } }
  ];
  var BY_ID = {};
  QUESTIONS.forEach(function (q) { BY_ID[q.id] = q; });

  // A starter for the say no note, per toolkit (people edit it; it is never filled in without a click)
  var SAY_NO_STARTER = {
    rice: "We are not ranking with gut feel or the loudest voice, because the order has to hold up when someone asks why.",
    moscow: "We are not adding scope after the cut, because the date is fixed and the musts already fill most of it.",
    kano: "We are not polishing delighters yet, because the must haves customers expect are not solid.",
    aarrr: "We are not buying more traffic yet, because people leak out before they get value.",
    jtbd: "We are not ranking features yet, because we have not confirmed the job customers hire us for.",
    swot: "We are not committing budget yet, because the weaknesses and threats are not answered."
  };

  var REASON = /\b(because|so|since|until|why|as|cost|costs|risk|risks|instead)\b/i;
  function words(s) { return String(s || "").trim().split(/\s+/).filter(Boolean).length; }
  function clip(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n); }

  function blank() { return { v: 1, q: "", f: "", context: "", sayNo: "" }; }
  function normalize(raw) {
    var s = blank();
    if (!raw || typeof raw !== "object") return s;
    if (BY_ID[raw.q]) s.q = raw.q;
    if (s.q && BY_ID[s.q].follow.opts.some(function (o) { return o.id === raw.f; })) s.f = raw.f;
    s.context = clip(raw.context, 200);
    s.sayNo = clip(raw.sayNo, 1000);
    return s;
  }
  function hasWork(s) { return !!(s && (s.q || s.context || s.sayNo)); }

  // The answer: which toolkit, and why. Without a follow up answer it is the question's own toolkit.
  function recommend(s) {
    var q = BY_ID[s && s.q];
    if (!q) return null;
    var o = q.follow.opts.filter(function (x) { return x.id === s.f; })[0];
    var kit = o ? o.kit : q.kit;
    return { kit: kit, name: KIT_NAME[kit], short: KIT_SHORT[kit], file: KIT_FILE[kit], question: q.label, answered: !!o,
      moved: !!(o && o.kit !== q.kit), reason: o ? o.reason : "", why: FIT[kit].why, notFor: FIT[kit].notFor, need: FIT[kit].need,
      others: Object.keys(KIT_NAME).filter(function (k) { return k !== kit; }) };
  }

  // How strong the say no note is: 0 nothing, 1 a note with no reason, 2 a note with a reason
  function sayNoScore(s) {
    var t = s && s.sayNo;
    if (!t || words(t) < 4) return 0;
    return words(t) >= 6 && REASON.test(t) ? 2 : 1;
  }
  function checks(s) {
    var out = [], r = recommend(s);
    if (!r) { out.push({ level: "info", text: "Pick the question you are answering to get a toolkit." }); return out; }
    if (!r.answered) out.push({ level: "info", text: "Answer the follow up to confirm the fit." });
    var n = sayNoScore(s);
    if (n === 0) out.push({ level: "warn", text: "Write what you are saying no to. A decision without a no is a wish list." });
    else if (n === 1) out.push({ level: "warn", text: "Add why you are saying no, for example with because." });
    if (!s.context) out.push({ level: "info", text: "Name the decision in a few words. It becomes the title in the toolkit." });
    return out;
  }

  // The hand off to a toolkit page: #q= with the context (its title) and the say no note
  function b64e(str) {
    var b = typeof btoa === "function" ? btoa(unescape(encodeURIComponent(str))) : Buffer.from(str, "utf8").toString("base64");
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64d(str) {
    var s = String(str).replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return typeof atob === "function" ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, "base64").toString("utf8");
  }
  function handoff(s) {
    var r = recommend(s);
    if (!r) return "";
    var data = { c: clip(s.context, 100), n: clip(s.sayNo, 1000), q: s.q };
    return r.file + ".html" + (data.c || data.n ? "#q=" + b64e(JSON.stringify(data)) : "");
  }
  function readHandoff(data) {
    if (!data || !/^[A-Za-z0-9_-]{1,4000}$/.test(data)) return null;
    try {
      var o = JSON.parse(b64d(data));
      if (!o || typeof o !== "object") return null;
      var out = { title: clip(o.c, 100), sayNo: clip(o.n, 1000), q: BY_ID[o.q] ? o.q : "" };
      return out.title || out.sayNo ? out : null;
    } catch (e) { return null; }
  }
  function encode(s) { return b64e(JSON.stringify(normalize(s))); }
  function decode(data) {
    if (!data || !/^[A-Za-z0-9_-]{1,8000}$/.test(data)) return null;
    try { var o = JSON.parse(b64d(data)); return o && o.v === 1 ? normalize(o) : null; } catch (e) { return null; }
  }

  function toMarkdown(s) {
    var r = recommend(s), L = ["# " + (s.context || "Which framework"), ""];
    if (!r) return L.concat(["No question picked yet.", ""]).join("\n");
    var q = BY_ID[s.q], o = q.follow.opts.filter(function (x) { return x.id === s.f; })[0];
    L.push("**The question:** " + q.label, "");
    if (o) L.push("**" + q.follow.q + "** " + o.label, "");
    L.push("## Recommended toolkit: " + r.name, "", r.why, "");
    if (r.reason) L.push("**Why this one:** " + r.reason, "");
    L.push("**What to bring:** " + r.need, "", "**When not to use it:** " + r.notFor, "");
    L.push("## What we are saying no to, and why", "", s.sayNo || "Not written yet.", "");
    return L.join("\n");
  }
  function toJSON(s) {
    var r = recommend(s);
    return JSON.stringify({ toolkit: "Question First framework selector", exported: new Date().toISOString().slice(0, 10), work: normalize(s),
      recommended: r ? { kit: r.kit, name: r.name, reason: r.reason || r.why } : null, checks: checks(s).map(function (x) { return x.text; }) }, null, 1);
  }
  function fromJSON(text) {
    try { var o = JSON.parse(text); var w = o && o.toolkit === "Question First framework selector" ? o.work : null; return w && w.v === 1 ? normalize(w) : null; } catch (e) { return null; }
  }
  // For My Toolkits in Learning (its download as CSV): the choice as rows
  function toCSV(s) {
    var r = recommend(s), q = BY_ID[s.q], o = q ? q.follow.opts.filter(function (x) { return x.id === s.f; })[0] : null;
    var cell = function (v) { var t = v == null ? "" : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    return [["Question First framework selector", ""], ["The decision", s.context], ["The question", q ? q.label : ""], [q ? q.follow.q : "Follow up", o ? o.label : ""],
      ["Recommended toolkit", r ? r.name : ""], ["Why this one", r ? r.reason || r.why : ""], ["What we are saying no to, and why", s.sayNo]]
      .map(function (row) { return row.map(cell).join(","); }).join("\r\n") + "\r\n";
  }
  function summary(s) {
    var r = recommend(s);
    return r ? (s.context ? s.context + ": " : "") + r.name + (sayNoScore(s) === 2 ? ", with a say no" : "") : "No question picked yet";
  }

  var api = { QUESTIONS: QUESTIONS, FIT: FIT, KIT_FILE: KIT_FILE, KIT_NAME: KIT_NAME, KIT_SHORT: KIT_SHORT, SAY_NO_STARTER: SAY_NO_STARTER,
    blank: blank, normalize: normalize, hasWork: hasWork, recommend: recommend, sayNoScore: sayNoScore, checks: checks,
    handoff: handoff, readHandoff: readHandoff, encode: encode, decode: decode, toMarkdown: toMarkdown, toCSV: toCSV, toJSON: toJSON, fromJSON: fromJSON, summary: summary };
  root.PMSelectorCore = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);

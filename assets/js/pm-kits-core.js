/* The six PM framework toolkits (RICE, MoSCoW, Kano, AARRR, JTBD, SWOT): the fields, the scoring, the rubric, the
   checks, the worked examples and the exports, with no page code, so it can be tested on its own
   (tests/pm-kits.test.mjs). Used by assets/js/pm-kits.js on each toolkit page, and by Product Advisory Learning's
   My Toolkits (PMKitRice, PMKitMoscow and the rest: decode and toCSV), so the sums live in one place.

   One state for every toolkit: { v: 1, kit, title, f: { field: value }, l: { list: [ { column: value } ] },
   d: { choice, sayNo, owner, review } }. The d block is the decision and the say no rationale every toolkit ends
   with. A shared link or a saved copy carries the whole state in base64url JSON. Everything stays in the browser. */
(function (root) {
  "use strict";

  var MAX_TEXT = 400;
  function str(v, max) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max || MAX_TEXT); }
  function num(v, min, max, dflt) {
    if (v === "" || v == null) return dflt === undefined ? null : dflt;
    var n = Number(v);
    if (!isFinite(n)) return dflt === undefined ? null : dflt;
    return Math.min(max, Math.max(min, n));
  }
  function round(n, d) { var p = Math.pow(10, d || 0); return Math.round(n * p) / p; }
  function pct(a, b) { return b > 0 ? round(a / b * 100, 1) : null; }
  function has(s) { return !!(s && String(s).trim()); }
  function words(s) { return String(s || "").trim().split(/\s+/).filter(Boolean).length; }

  /* ---------------------------------------------------------------- the decision every toolkit ends with */
  var DECISION = [
    { k: "choice", label: "We will", type: "area", max: 300, ph: "What you decided, in one or two sentences" },
    { k: "sayNo", label: "We are saying no to, and why", type: "area", max: 300, ph: "What you chose not to do, and the reason, so nobody has to guess later" },
    { k: "owner", label: "Owner", type: "text", max: 60, ph: "Who carries it" },
    { k: "review", label: "Review on", type: "date" }
  ];
  function decisionScore(d) {
    var n = 0;
    if (words(d.choice) >= 4) n++;
    if (words(d.sayNo) >= 6 && /\b(because|so|since|until|why|as|cost|risk|instead)\b/i.test(d.sayNo)) n++;
    return n === 2 && has(d.owner) && has(d.review) ? 2 : n >= 1 ? 1 : 0;
  }
  var DECISION_RUBRIC = { id: "decision", label: "Decision with a say no rationale", tip: "Write what you will do, what you are saying no to and why, who owns it and when you will look again." };

  /* ---------------------------------------------------------------- RICE */
  var RICE_IMPACT = [[3, "3 Massive"], [2, "2 High"], [1, "1 Medium"], [0.5, "0.5 Low"], [0.25, "0.25 Minimal"]];
  var RICE_CONF = [[100, "100% High"], [80, "80% Medium"], [50, "50% Low"]];
  function riceScore(it) {
    if (it.reach == null || it.impact == null || it.confidence == null || !it.effort) return null;
    return round(it.reach * it.impact * (it.confidence / 100) / it.effort, 1);
  }
  var rice = {
    id: "rice", name: "RICE Scoring", noun: "RICE sheet", global: "PMKitRice",
    question: "Which should we build first?",
    blurb: "Rank initiatives by reach, impact, confidence and effort, so the order is a number you can defend.",
    fields: [{ k: "reachUnit", label: "Reach is counted in", type: "text", max: 60, ph: "For example: customers per quarter", dflt: "customers per quarter" }],
    lists: [{ k: "items", label: "Initiatives", max: 30, add: "Add an initiative", cols: [
      { k: "name", label: "Initiative", type: "text", max: 80, wide: true },
      { k: "reach", label: "Reach", type: "number", min: 0, max: 1e9, step: 1 },
      { k: "impact", label: "Impact", type: "select", opts: RICE_IMPACT, numeric: true },
      { k: "confidence", label: "Confidence", type: "select", opts: RICE_CONF, numeric: true },
      { k: "effort", label: "Effort (person months)", type: "number", min: 0, max: 1000, step: 0.5 },
      { k: "evidence", label: "Evidence for the numbers", type: "text", max: 200, wide: true }
    ] }],
    compute: function (s) {
      var rows = s.l.items.map(function (it, i) { return { index: i, name: it.name || "Initiative " + (i + 1), score: riceScore(it), it: it }; })
        .filter(function (r) { return r.score != null; })
        .sort(function (a, b) { return b.score - a.score; });
      rows.forEach(function (r, i) { r.rank = i > 0 && rows[i - 1].score === r.score ? rows[i - 1].rank : i + 1; });
      var top = rows[0] || null, second = rows[1] || null;
      return { rows: rows, scored: rows.length, top: top, close: !!(top && second && top.score > 0 && (top.score - second.score) / top.score < 0.1) };
    },
    checks: function (s, r) {
      var out = [], items = s.l.items.filter(function (it) { return has(it.name); });
      if (items.some(function (it) { return it.effort === 0; })) out.push({ level: "warn", text: "An effort of 0 cannot be scored. Use the smallest real amount, such as 0.5 person months." });
      var unscored = items.length - r.scored;
      if (unscored > 0) out.push({ level: "info", text: unscored + (unscored === 1 ? " initiative is" : " initiatives are") + " missing a number, so " + (unscored === 1 ? "it is" : "they are") + " not ranked yet." });
      if (r.scored >= 3 && r.rows.every(function (x) { return x.it.confidence === 100; })) out.push({ level: "warn", text: "Every initiative has 100% confidence. Keep 100% for numbers you have measured, not numbers you hope for." });
      if (r.top && r.top.it.confidence === 50) out.push({ level: "warn", text: r.top.name + " ranks first on low confidence. Treat it as a bet and find the cheapest test before you commit the team." });
      if (r.close) out.push({ level: "info", text: "The top two are within 10% of each other. Talk them through rather than trusting the decimals." });
      if (r.top && !has(r.top.it.evidence)) out.push({ level: "warn", text: "Your top initiative has no evidence noted. Say where its reach and impact numbers came from." });
      if (!has(s.f.reachUnit)) out.push({ level: "warn", text: "Name the unit for reach, so every row counts the same thing over the same period." });
      return out;
    },
    rubric: [
      { id: "scored", label: "At least three initiatives fully scored", tip: "Give three or more initiatives all four numbers.", test: function (s, r) { return r.scored >= 3 ? 2 : r.scored >= 1 ? 1 : 0; } },
      { id: "evidence", label: "Numbers backed by evidence", tip: "Note where reach and impact came from, at least for the top three.", test: function (s, r) {
        var top = r.rows.slice(0, 3); if (!top.length) return 0;
        var n = top.filter(function (x) { return words(x.it.evidence) >= 3; }).length;
        return n === top.length && has(s.f.reachUnit) ? 2 : n ? 1 : 0; } },
      { id: "honest", label: "Confidence used honestly", tip: "Vary confidence with the strength of your evidence; not everything is 100%.", test: function (s, r) {
        if (r.scored < 2) return 0;
        var set = {}; r.rows.forEach(function (x) { set[x.it.confidence] = 1; });
        return Object.keys(set).length >= 2 ? 2 : 1; } },
      DECISION_RUBRIC
    ],
    summary: function (s, r) { return r.rows.length ? r.rows.slice(0, 3).map(function (x) { return x.rank + ". " + x.name + " (" + x.score + ")"; }).join(" · ") : "Not scored yet"; },
    csv: function (s, r) {
      var by = {}; r.rows.forEach(function (x) { by[x.index] = x; });
      return [["Rank", "Initiative", "Reach (" + (s.f.reachUnit || "count") + ")", "Impact", "Confidence %", "Effort (person months)", "RICE score", "Evidence"]].concat(
        s.l.items.map(function (it, i) { var x = by[i]; return [x ? x.rank : "", it.name, it.reach, it.impact, it.confidence, it.effort, x ? x.score : "", it.evidence]; })
          .sort(function (a, b) { return (a[0] || 999) - (b[0] || 999); }));
    },
    example: {
      title: "Q3 onboarding bets",
      f: { reachUnit: "new workspaces per quarter" },
      l: { items: [
        { name: "Guided setup checklist", reach: 1200, impact: 2, confidence: 80, effort: 3, evidence: "Support tickets and 14 setup interviews" },
        { name: "Sample data on first run", reach: 1200, impact: 1, confidence: 100, effort: 1, evidence: "Measured in last quarter's trial" },
        { name: "Invite teammates prompt", reach: 700, impact: 2, confidence: 50, effort: 2, evidence: "Hunch from sales calls, not tested" },
        { name: "Single sign on for trials", reach: 150, impact: 3, confidence: 80, effort: 5, evidence: "Six enterprise trials asked for it" }
      ] },
      d: { choice: "Ship sample data first, then the guided setup checklist this quarter.", sayNo: "We are saying no to trial single sign on for now, because it reaches few workspaces for five person months of work.", owner: "Example PM", review: "2027-03-31" }
    },
    ai: "Ask for missing evidence, a realistic confidence for each row, and which initiative you might be overrating."
  };

  /* ---------------------------------------------------------------- MoSCoW */
  var LANES = [["must", "Must have"], ["should", "Should have"], ["could", "Could have"], ["wont", "Won't have this time"]];
  var moscow = {
    id: "moscow", name: "MoSCoW Scope Triage", noun: "scope triage", global: "PMKitMoscow",
    question: "What fits before the deadline?",
    blurb: "Sort a release into must, should, could and won't, and check the musts fit the time you really have.",
    fields: [
      { k: "release", label: "Release or deadline", type: "text", max: 80, ph: "For example: June launch" },
      { k: "capacity", label: "Capacity you really have", type: "number", min: 0, max: 100000, step: 1 },
      { k: "unit", label: "Counted in", type: "text", max: 30, ph: "points, days or weeks", dflt: "points" }
    ],
    lists: [{ k: "items", label: "Scope items", max: 40, add: "Add an item", cols: [
      { k: "name", label: "Item", type: "text", max: 80, wide: true },
      { k: "lane", label: "Lane", type: "select", opts: LANES, blank: "Choose" },
      { k: "effort", label: "Effort", type: "number", min: 0, max: 100000, step: 0.5 },
      { k: "why", label: "Why this lane (what breaks without it)", type: "text", max: 200, wide: true }
    ] }],
    compute: function (s) {
      var lanes = {}; LANES.forEach(function (l) { lanes[l[0]] = { n: 0, effort: 0 }; });
      var unsorted = 0;
      s.l.items.forEach(function (it) {
        if (!has(it.name)) return;
        if (!lanes[it.lane]) { unsorted++; return; }
        lanes[it.lane].n++; lanes[it.lane].effort += it.effort || 0;
      });
      var cap = s.f.capacity || 0, planned = lanes.must.effort + lanes.should.effort + lanes.could.effort;
      return { lanes: lanes, unsorted: unsorted, capacity: cap, planned: planned,
        mustShare: cap ? pct(lanes.must.effort, cap) : null, committed: cap ? pct(lanes.must.effort + lanes.should.effort, cap) : null };
    },
    checks: function (s, r) {
      var out = [];
      if (!r.capacity) out.push({ level: "warn", text: "Set the capacity you really have, after holidays, support and meetings, so the lanes mean something." });
      if (r.mustShare != null && r.mustShare > 100) out.push({ level: "warn", text: "The musts alone need " + r.mustShare + "% of your capacity. Something in Must have is really a should, or the date has to move." });
      else if (r.mustShare != null && r.mustShare > 60) out.push({ level: "warn", text: "Musts take " + r.mustShare + "% of capacity. Keep them near 60% so there is room for surprises." });
      if (r.committed != null && r.committed > 100) out.push({ level: "info", text: "Must and should together come to " + r.committed + "% of capacity. Some shoulds will slip; decide which now." });
      if (r.lanes.wont.n === 0 && s.l.items.some(function (it) { return has(it.name); })) out.push({ level: "warn", text: "Nothing is in Won't have. A short won't list is what keeps scope honest when someone asks later." });
      if (r.unsorted) out.push({ level: "info", text: r.unsorted + (r.unsorted === 1 ? " item has" : " items have") + " no lane yet." });
      var noWhy = s.l.items.filter(function (it) { return it.lane === "must" && !has(it.why); }).length;
      if (noWhy) out.push({ level: "warn", text: noWhy + (noWhy === 1 ? " must has" : " musts have") + " no reason. If nothing breaks without it, it is not a must." });
      return out;
    },
    rubric: [
      { id: "capacity", label: "Capacity and effort set", tip: "Set real capacity and an effort for every item.", test: function (s, r) {
        var named = s.l.items.filter(function (it) { return has(it.name); }); if (!named.length) return 0;
        var sized = named.filter(function (it) { return it.effort != null; }).length;
        return r.capacity && sized === named.length ? 2 : r.capacity || sized ? 1 : 0; } },
      { id: "fits", label: "Musts fit with room to spare", tip: "Keep must haves at or under about 60% of capacity.", test: function (s, r) { return r.mustShare == null || !r.lanes.must.n ? 0 : r.mustShare <= 60 ? 2 : r.mustShare <= 100 ? 1 : 0; } },
      { id: "wont", label: "Reasons and a won't list", tip: "Give every must a reason, and name at least one thing you won't do this time.", test: function (s, r) {
        var musts = s.l.items.filter(function (it) { return it.lane === "must"; });
        var why = musts.length && musts.every(function (it) { return words(it.why) >= 3; });
        return why && r.lanes.wont.n ? 2 : why || r.lanes.wont.n ? 1 : 0; } },
      DECISION_RUBRIC
    ],
    summary: function (s, r) { return has(s.l.items[0] && s.l.items[0].name) ? LANES.map(function (l) { return l[1].split(" ")[0] + " " + r.lanes[l[0]].n; }).join(" · ") + (r.mustShare != null ? " · musts at " + r.mustShare + "%" : "") : "Not sorted yet"; },
    csv: function (s) {
      var order = { must: 0, should: 1, could: 2, wont: 3 };
      return [["Lane", "Item", "Effort (" + (s.f.unit || "points") + ")", "Why this lane"]].concat(
        s.l.items.slice().sort(function (a, b) { return (order[a.lane] == null ? 9 : order[a.lane]) - (order[b.lane] == null ? 9 : order[b.lane]); })
          .map(function (it) { var l = LANES.filter(function (x) { return x[0] === it.lane; })[0]; return [l ? l[1] : "", it.name, it.effort, it.why]; }));
    },
    example: {
      title: "June launch scope",
      f: { release: "June launch", capacity: 40, unit: "points" },
      l: { items: [
        { name: "Role based access", lane: "must", effort: 8, why: "Admins cannot invite a team without it" },
        { name: "Audit log", lane: "must", effort: 6, why: "Regulated customers will not sign without it" },
        { name: "Core exports", lane: "must", effort: 5, why: "Customers need their data out on day one" },
        { name: "Scheduled digests", lane: "should", effort: 6, why: "Strong ask, but a manual export covers it" },
        { name: "Saved views", lane: "should", effort: 5, why: "Saves time for power users" },
        { name: "Theme presets", lane: "could", effort: 3, why: "Nice polish if time allows" },
        { name: "Legacy XML importer", lane: "wont", effort: 10, why: "Two customers use it and CSV import covers them" }
      ] },
      d: { choice: "Commit the three musts for June and pull in shoulds as capacity allows.", sayNo: "We are saying no to the XML importer this release, because CSV import covers the two customers who need it.", owner: "Example PM", review: "2027-05-15" }
    },
    ai: "Ask which musts could be shoulds, what a smaller version of each must looks like, and what belongs on the won't list."
  };

  /* ---------------------------------------------------------------- Kano */
  var KANO_ANS = [["like", "I like it"], ["expect", "I expect it"], ["neutral", "I am neutral"], ["tolerate", "I can live with it"], ["dislike", "I dislike it"]];
  // functional answer (rows) by dysfunctional answer (columns), in KANO_ANS order
  var KANO_TABLE = {
    like: ["q", "a", "a", "a", "o"], expect: ["r", "i", "i", "i", "m"], neutral: ["r", "i", "i", "i", "m"],
    tolerate: ["r", "i", "i", "i", "m"], dislike: ["r", "r", "r", "r", "q"]
  };
  var KANO_CAT = [["m", "Must have"], ["o", "Performance"], ["a", "Delighter"], ["i", "Indifferent"], ["r", "Reverse"], ["q", "Questionable"]];
  var KANO_NAME = {}; KANO_CAT.forEach(function (c) { KANO_NAME[c[0]] = c[1]; });
  function kanoClassify(functional, dysfunctional) {
    var row = KANO_TABLE[functional], col = KANO_ANS.map(function (a) { return a[0]; }).indexOf(dysfunctional);
    return row && col > -1 ? row[col] : "";
  }
  function kanoRow(it, i) {
    var n = {}; KANO_CAT.forEach(function (c) { n[c[0]] = it[c[0]] || 0; });
    var total = KANO_CAT.reduce(function (t, c) { return t + n[c[0]]; }, 0), valid = n.a + n.o + n.m + n.i;
    var cat = "";
    if (total) { var best = -1; KANO_CAT.forEach(function (c) { if (n[c[0]] > best) { best = n[c[0]]; cat = c[0]; } }); }
    return { index: i, name: it.name || "Feature " + (i + 1), n: n, total: total, cat: cat, catName: cat ? KANO_NAME[cat] : "No answers yet",
      better: valid ? round((n.a + n.o) / valid, 2) : null, worse: valid ? round((n.o + n.m) / valid, 2) : null,
      questionable: total ? pct(n.q, total) : 0 };
  }
  var kano = {
    id: "kano", name: "Kano Model", noun: "Kano study", global: "PMKitKano",
    question: "Is this a must have or a delighter?",
    blurb: "Classify features from paired customer answers into must haves, performance, delighters and the ones nobody cares about.",
    fields: [{ k: "segment", label: "Who you asked", type: "text", max: 80, ph: "For example: finance admins at mid size firms" }],
    lists: [{ k: "features", label: "Features and answer counts", max: 20, add: "Add a feature", cols: [
      { k: "name", label: "Feature", type: "text", max: 80, wide: true },
      { k: "m", label: "Must have", type: "number", min: 0, max: 100000, step: 1 },
      { k: "o", label: "Performance", type: "number", min: 0, max: 100000, step: 1 },
      { k: "a", label: "Delighter", type: "number", min: 0, max: 100000, step: 1 },
      { k: "i", label: "Indifferent", type: "number", min: 0, max: 100000, step: 1 },
      { k: "r", label: "Reverse", type: "number", min: 0, max: 100000, step: 1 },
      { k: "q", label: "Questionable", type: "number", min: 0, max: 100000, step: 1 }
    ] }],
    compute: function (s) {
      var rows = s.l.features.map(kanoRow).filter(function (x) { return x.total > 0; });
      var counts = {}; KANO_CAT.forEach(function (c) { counts[c[0]] = 0; });
      rows.forEach(function (x) { counts[x.cat]++; });
      return { rows: rows, counts: counts };
    },
    checks: function (s, r) {
      var out = [];
      if (!has(s.f.segment)) out.push({ level: "warn", text: "Say who you asked. A delighter for new users can be a must have for experts." });
      r.rows.forEach(function (x) {
        if (x.total < 5) out.push({ level: "info", text: x.name + " has only " + x.total + (x.total === 1 ? " answer" : " answers") + ". Aim for at least 5 before you trust its class." });
        if (x.questionable > 10) out.push({ level: "warn", text: x.name + " has " + x.questionable + "% questionable answers. The question may be confusing; reword it and ask again." });
        if (x.cat === "r") out.push({ level: "warn", text: "Most people would rather not have " + x.name + ". Check whether one segment wants it and another does not." });
        var sorted = KANO_CAT.map(function (c) { return x.n[c[0]]; }).sort(function (a, b) { return b - a; });
        if (x.total >= 5 && sorted[0] - sorted[1] <= 1) out.push({ level: "info", text: x.name + " is split between two classes. Look at it by segment before you decide." });
      });
      if (r.counts.a && !r.counts.m && r.rows.length >= 3) out.push({ level: "info", text: "You found delighters but no must haves. Check the basics are covered; a delighter cannot make up for a missing must have." });
      return out;
    },
    rubric: [
      { id: "segment", label: "A named segment and enough features", tip: "Name who you asked and study at least three features.", test: function (s, r) { return has(s.f.segment) && r.rows.length >= 3 ? 2 : has(s.f.segment) || r.rows.length ? 1 : 0; } },
      { id: "sample", label: "Enough answers to trust", tip: "Collect at least five answers for every feature.", test: function (s, r) {
        if (!r.rows.length) return 0; var ok = r.rows.filter(function (x) { return x.total >= 5; }).length; return ok === r.rows.length ? 2 : ok ? 1 : 0; } },
      { id: "clean", label: "Clean answers", tip: "Keep questionable answers under 10% for every feature.", test: function (s, r) {
        if (!r.rows.length) return 0; var bad = r.rows.filter(function (x) { return x.questionable > 10; }).length; return bad === 0 ? 2 : bad < r.rows.length ? 1 : 0; } },
      DECISION_RUBRIC
    ],
    summary: function (s, r) { return r.rows.length ? r.rows.slice(0, 4).map(function (x) { return x.name + ": " + x.catName; }).join(" · ") : "No answers yet"; },
    csv: function (s, r) {
      return [["Feature", "Class", "Must have", "Performance", "Delighter", "Indifferent", "Reverse", "Questionable", "Answers", "Satisfaction if present", "Dissatisfaction if absent"]].concat(
        s.l.features.map(function (it, i) { var x = kanoRow(it, i); return [it.name, x.total ? x.catName : "", x.n.m, x.n.o, x.n.a, x.n.i, x.n.r, x.n.q, x.total, x.better == null ? "" : x.better, x.worse == null ? "" : x.worse]; }));
    },
    example: {
      title: "Reporting features study",
      f: { segment: "Finance admins at mid size firms" },
      l: { features: [
        { name: "Export to spreadsheet", m: 14, o: 4, a: 1, i: 2, r: 0, q: 0 },
        { name: "Faster report loading", m: 3, o: 13, a: 3, i: 2, r: 0, q: 0 },
        { name: "Automated anomaly alerts", m: 2, o: 4, a: 12, i: 3, r: 0, q: 1 },
        { name: "Custom color themes", m: 0, o: 1, a: 4, i: 14, r: 2, q: 0 }
      ] },
      d: { choice: "Protect exports and loading speed first, then pilot anomaly alerts as the delighter.", sayNo: "We are saying no to custom themes, because most admins are indifferent and two would rather not have them.", owner: "Example PM", review: "2027-04-30" }
    },
    ai: "Ask what each class means for the roadmap, which features need more answers, and how the answer could change by segment."
  };

  /* ---------------------------------------------------------------- AARRR */
  var STAGES = [["acquisition", "Acquisition"], ["activation", "Activation"], ["retention", "Retention"], ["referral", "Referral"], ["revenue", "Revenue"]];
  var aarrr = {
    id: "aarrr", name: "AARRR Funnel", noun: "funnel diagnostic", global: "PMKitAarrr",
    question: "Where are people dropping off?",
    blurb: "Lay out acquisition, activation, retention, referral and revenue, find the biggest drop and plan one experiment for it.",
    fields: [{ k: "period", label: "Period counted", type: "text", max: 60, ph: "For example: last 30 days", dflt: "last 30 days" }],
    lists: [
      { k: "stages", label: "Funnel stages", fixed: STAGES, cols: [
        { k: "count", label: "People", type: "number", min: 0, max: 1e10, step: 1 },
        { k: "definition", label: "What counts at this stage", type: "text", max: 120, wide: true },
        { k: "target", label: "Target rate (%)", type: "number", min: 0, max: 100, step: 0.5 }
      ] },
      { k: "experiments", label: "Experiments", max: 10, add: "Add an experiment", cols: [
        { k: "stage", label: "Stage", type: "select", opts: STAGES, blank: "Choose" },
        { k: "idea", label: "Experiment", type: "text", max: 200, wide: true },
        { k: "metric", label: "Success looks like", type: "text", max: 80 },
        { k: "owner", label: "Owner", type: "text", max: 60 }
      ] }
    ],
    compute: function (s) {
      var st = s.l.stages, steps = [], biggest = null;
      STAGES.forEach(function (g, i) {
        // referral and revenue both come from retained people, so they are measured against retention
        var base = i <= 2 ? i - 1 : 2, c = st[i].count, prev = i ? st[base].count : null;
        var rate = i && prev != null && c != null ? pct(c, prev) : null;
        var step = { id: g[0], name: g[1], count: c, rate: rate, ofTop: st[0].count && c != null ? pct(c, st[0].count) : null, target: st[i].target, gap: null };
        if (rate != null && step.target != null) step.gap = round(step.target - rate, 1);
        steps.push(step);
        // the leak that matters is the lowest step rate in the nested part (activation and retention), or the biggest gap to target anywhere
        if (i && rate != null) {
          var weight = step.gap != null ? step.gap : (i <= 2 ? 100 - rate : -1);
          if (weight >= 0 && (!biggest || weight > biggest.weight)) biggest = { id: g[0], name: g[1], rate: rate, weight: weight, byTarget: step.gap != null };
        }
      });
      return { steps: steps, biggest: biggest };
    },
    checks: function (s, r) {
      var out = [], st = r.steps;
      for (var i = 1; i <= 2; i++) if (st[i].count != null && st[i - 1].count != null && st[i].count > st[i - 1].count)
        out.push({ level: "warn", text: st[i].name + " is larger than " + st[i - 1].name + ". Each stage should count people from the stage before it; check the definitions." });
      var noDef = s.l.stages.filter(function (x) { return !has(x.definition); }).length;
      if (noDef) out.push({ level: "warn", text: noDef + (noDef === 1 ? " stage has" : " stages have") + " no definition. Without one, two people will count the same stage differently." });
      if (r.biggest) {
        var exp = s.l.experiments.filter(function (e) { return e.stage === r.biggest.id && has(e.idea); });
        if (!exp.length) out.push({ level: "info", text: "The biggest drop is at " + r.biggest.name + " (" + r.biggest.rate + "% carry on). Plan at least one experiment there before spending more on acquisition." });
      }
      if (s.l.experiments.some(function (e) { return has(e.idea) && !has(e.metric); })) out.push({ level: "warn", text: "An experiment has no success measure. Decide what result would make you keep it before you run it." });
      return out;
    },
    rubric: [
      { id: "defined", label: "Every stage defined and counted", tip: "Give all five stages a count and a definition, over one named period.", test: function (s) {
        var n = s.l.stages.filter(function (x) { return x.count != null && words(x.definition) >= 2; }).length; return n === 5 && has(s.f.period) ? 2 : n >= 2 ? 1 : 0; } },
      { id: "leak", label: "Biggest leak found", tip: "Count at least the first three stages so the biggest drop shows, or set targets.", test: function (s, r) { return r.biggest ? (r.biggest.byTarget || r.steps.slice(1, 3).every(function (x) { return x.rate != null; }) ? 2 : 1) : 0; } },
      { id: "experiment", label: "A measurable experiment on the leak", tip: "Plan an experiment at the biggest drop with a success measure and an owner.", test: function (s, r) {
        var e = s.l.experiments.filter(function (x) { return has(x.idea); }); if (!e.length) return 0;
        var onLeak = r.biggest && e.some(function (x) { return x.stage === r.biggest.id && has(x.metric) && has(x.owner); });
        return onLeak ? 2 : 1; } },
      DECISION_RUBRIC
    ],
    summary: function (s, r) { return r.biggest ? "Biggest drop: " + r.biggest.name + " at " + r.biggest.rate + "%" : "Not counted yet"; },
    csv: function (s, r) {
      return [["Stage", "People", "Rate % (referral and revenue from retention)", "Share of acquisition %", "Target %", "Definition"]].concat(
        r.steps.map(function (x, i) { return [x.name, x.count == null ? "" : x.count, x.rate == null ? "" : x.rate, x.ofTop == null ? "" : x.ofTop, x.target == null ? "" : x.target, s.l.stages[i].definition]; }),
        [[""], ["Experiment stage", "Experiment", "Success looks like", "Owner"]],
        s.l.experiments.map(function (e) { var g = STAGES.filter(function (x) { return x[0] === e.stage; })[0]; return [g ? g[1] : "", e.idea, e.metric, e.owner]; }));
    },
    example: {
      title: "Trial funnel review",
      f: { period: "last 30 days" },
      l: {
        stages: [
          { count: 10000, definition: "Signed up for a trial", target: null },
          { count: 3400, definition: "Connected a data source in week one", target: 45 },
          { count: 1450, definition: "Active in week four", target: 50 },
          { count: 420, definition: "Invited a teammate", target: 25 },
          { count: 610, definition: "Started a paid plan", target: 40 }
        ],
        experiments: [{ stage: "activation", idea: "Offer a sample data source on the first screen", metric: "Week one activation from 34% to 40%", owner: "Example PM" }]
      },
      d: { choice: "Run the sample data experiment for four weeks before any new acquisition spend.", sayNo: "We are saying no to new paid channels this month, because two thirds of trials never activate.", owner: "Example PM", review: "2027-02-28" }
    },
    ai: "Ask why people might drop at the biggest leak, three cheap experiments for it, and whether the stage definitions are sound."
  };

  /* ---------------------------------------------------------------- JTBD */
  var FORCES = [["push", "Push of the situation"], ["pull", "Pull of the new way"], ["anxiety", "Anxiety about the new way"], ["habit", "Habit of the present"]];
  var LEVEL5 = [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]];
  var SOLUTION_WORDS = /\b(app|button|feature|dashboard|screen|page|our (product|tool|platform)|integration|plugin|widget|ai tool)\b/i;
  var OUTCOME_VERBS = /^(minimi[sz]e|reduce|increase|maximi[sz]e|lower|raise|cut|avoid|speed|shorten|improve)\b/i;
  function opportunity(o) { return o.importance && o.satisfaction ? o.importance + Math.max(o.importance - o.satisfaction, 0) : null; }
  var jtbd = {
    id: "jtbd", name: "Jobs to Be Done", noun: "job canvas", global: "PMKitJtbd",
    question: "What job are we really solving?",
    blurb: "Write the job in the customer's terms, map the forces for and against switching, and rank outcomes by opportunity.",
    fields: [
      { k: "performer", label: "Who has the job", type: "text", max: 80, ph: "For example: a finance lead at a small firm" },
      { k: "situation", label: "When", type: "area", max: 160, ph: "The situation that starts the job" },
      { k: "motivation", label: "I want to", type: "area", max: 160, ph: "What they are trying to get done, with no product in it" },
      { k: "outcome", label: "So I can", type: "area", max: 160, ph: "The result they really care about" },
      { k: "emotional", label: "How they want to feel", type: "text", max: 200 },
      { k: "social", label: "How they want to be seen", type: "text", max: 200 }
    ],
    lists: [
      { k: "forces", label: "Forces of progress", max: 24, add: "Add a force", cols: [
        { k: "type", label: "Force", type: "select", opts: FORCES, blank: "Choose" },
        { k: "text", label: "What you heard", type: "text", max: 200, wide: true }
      ] },
      { k: "outcomes", label: "Desired outcomes", max: 20, add: "Add an outcome", cols: [
        { k: "statement", label: "Outcome (start with a verb like reduce or increase)", type: "text", max: 160, wide: true },
        { k: "importance", label: "Importance (1 to 5)", type: "select", opts: LEVEL5, numeric: true, blank: "Choose" },
        { k: "satisfaction", label: "Satisfied today (1 to 5)", type: "select", opts: LEVEL5, numeric: true, blank: "Choose" }
      ] }
    ],
    compute: function (s) {
      var f = s.f, statement = has(f.situation) || has(f.motivation) || has(f.outcome) ?
        "When " + (f.situation || "…") + ", I want to " + (f.motivation || "…") + ", so I can " + (f.outcome || "…") + "." : "";
      var forces = {}; FORCES.forEach(function (x) { forces[x[0]] = 0; });
      s.l.forces.forEach(function (x) { if (forces[x.type] != null && has(x.text)) forces[x.type]++; });
      var outcomes = s.l.outcomes.map(function (o, i) { return { index: i, statement: o.statement || "Outcome " + (i + 1), importance: o.importance, satisfaction: o.satisfaction, score: opportunity(o) }; })
        .filter(function (o) { return o.score != null; }).sort(function (a, b) { return b.score - a.score; });
      return { statement: statement, forces: forces, outcomes: outcomes, solutionWords: SOLUTION_WORDS.test([f.situation, f.motivation, f.outcome].join(" ")) };
    },
    checks: function (s, r) {
      var out = [];
      if (r.solutionWords) out.push({ level: "warn", text: "The job mentions a product or feature. Rewrite it in the customer's words, so it stays true whatever you build." });
      if (!has(s.f.situation) || !has(s.f.motivation) || !has(s.f.outcome)) out.push({ level: "info", text: "Fill in when, I want to and so I can to complete the job statement." });
      if (!r.forces.anxiety || !r.forces.habit) out.push({ level: "warn", text: "Add the forces against switching too: anxiety about the new way and the habit of the present. They are why good products lose." });
      var vague = s.l.outcomes.filter(function (o) { return has(o.statement) && !OUTCOME_VERBS.test(o.statement.trim()); }).length;
      if (vague) out.push({ level: "info", text: vague + (vague === 1 ? " outcome does" : " outcomes do") + " not start with a direction such as reduce or increase, so it is hard to measure." });
      var top = r.outcomes[0];
      if (top && top.score >= 7) out.push({ level: "ok", text: "Biggest opportunity: " + top.statement + " (important and poorly served today)." });
      return out;
    },
    rubric: [
      { id: "statement", label: "A complete job statement", tip: "Name who has the job and fill in when, I want to and so I can.", test: function (s) {
        var n = ["situation", "motivation", "outcome"].filter(function (k) { return words(s.f[k]) >= 3; }).length; return n === 3 && has(s.f.performer) ? 2 : n ? 1 : 0; } },
      { id: "agnostic", label: "Free of any solution", tip: "Keep products, features and screens out of the job statement.", test: function (s, r) { return !r.statement ? 0 : r.solutionWords ? 0 : 2; } },
      { id: "forces", label: "Forces and outcomes mapped", tip: "Note all four forces and rate at least three outcomes.", test: function (s, r) {
        var f = FORCES.filter(function (x) { return r.forces[x[0]]; }).length;
        return f === 4 && r.outcomes.length >= 3 ? 2 : f >= 2 || r.outcomes.length ? 1 : 0; } },
      DECISION_RUBRIC
    ],
    summary: function (s, r) { return r.statement ? r.statement.slice(0, 200) : "No job written yet"; },
    csv: function (s, r) {
      var fl = {}; FORCES.forEach(function (x) { fl[x[0]] = x[1]; });
      return [["Part", "Text", "Importance", "Satisfied today", "Opportunity"], ["Job", r.statement], ["Who has the job", s.f.performer], ["Feel", s.f.emotional], ["Be seen", s.f.social]]
        .concat(s.l.forces.map(function (x) { return [fl[x.type] || "Force", x.text]; }))
        .concat(s.l.outcomes.map(function (o) { return ["Outcome", o.statement, o.importance == null ? "" : o.importance, o.satisfaction == null ? "" : o.satisfaction, opportunity(o) == null ? "" : opportunity(o)]; }));
    },
    example: {
      title: "Weekly executive update job",
      f: { performer: "A finance lead at a mid size firm", situation: "preparing the weekly executive update", motivation: "pull verified numbers together in minutes", outcome: "walk into the review confident the figures are right", emotional: "Calm and prepared, not scrambling", social: "Seen as the person whose numbers you can trust" },
      l: {
        forces: [
          { type: "push", text: "Joining three spreadsheets by hand every Monday" },
          { type: "pull", text: "Numbers that are already checked when the week starts" },
          { type: "anxiety", text: "Worry that automated figures will be stale or wrong" },
          { type: "habit", text: "The current spreadsheet works, just slowly" }
        ],
        outcomes: [
          { statement: "Reduce the time to assemble the update", importance: 5, satisfaction: 2 },
          { statement: "Reduce the chance of a wrong figure reaching the review", importance: 5, satisfaction: 3 },
          { statement: "Increase how easily others can check a number", importance: 3, satisfaction: 3 }
        ]
      },
      d: { choice: "Focus discovery on cutting assembly time, with a visible check on freshness to ease the anxiety.", sayNo: "We are saying no to new chart types for now, because no outcome we heard depends on them.", owner: "Example PM", review: "2027-03-15" }
    },
    ai: "Ask whether the job is free of solutions, what forces are missing, and which outcome is the biggest opportunity."
  };

  /* ---------------------------------------------------------------- SWOT */
  var QUADS = [["s", "Strength"], ["w", "Weakness"], ["o", "Opportunity"], ["t", "Threat"]];
  var PAIRS = [["so", "Use a strength to take an opportunity"], ["wo", "Fix a weakness to take an opportunity"], ["st", "Use a strength to blunt a threat"], ["wt", "Reduce a weakness that a threat exposes"]];
  var swot = {
    id: "swot", name: "SWOT Analysis", noun: "SWOT", global: "PMKitSwot",
    question: "Go or no go?",
    blurb: "List strengths, weaknesses, opportunities and threats with evidence, then pair them into strategies you can act on.",
    fields: [{ k: "scope", label: "What this is about", type: "text", max: 120, ph: "For example: entering the mid market next year" }],
    lists: [
      { k: "items", label: "Strengths, weaknesses, opportunities and threats", max: 40, add: "Add an item", cols: [
        { k: "quad", label: "Type", type: "select", opts: QUADS, blank: "Choose" },
        { k: "text", label: "Item", type: "text", max: 160, wide: true },
        { k: "evidence", label: "Evidence", type: "text", max: 160, wide: true }
      ] },
      { k: "strategies", label: "Strategies", max: 12, add: "Add a strategy", cols: [
        { k: "pair", label: "Pairing", type: "select", opts: PAIRS, blank: "Choose" },
        { k: "action", label: "What we will do", type: "text", max: 200, wide: true },
        { k: "owner", label: "Owner", type: "text", max: 60 }
      ] }
    ],
    compute: function (s) {
      var q = {}; QUADS.forEach(function (x) { q[x[0]] = []; });
      s.l.items.forEach(function (it) { if (q[it.quad] && has(it.text)) q[it.quad].push(it); });
      var pairs = {}; PAIRS.forEach(function (p) { pairs[p[0]] = 0; });
      s.l.strategies.forEach(function (x) { if (pairs[x.pair] != null && has(x.action)) pairs[x.pair]++; });
      var all = QUADS.reduce(function (t, x) { return t.concat(q[x[0]]); }, []);
      return { quads: q, pairs: pairs, total: all.length, withEvidence: all.filter(function (x) { return has(x.evidence); }).length,
        lean: (q.s.length + q.o.length) - (q.w.length + q.t.length) };
    },
    checks: function (s, r) {
      var out = [];
      QUADS.forEach(function (x) { if (!r.quads[x[0]].length) out.push({ level: "warn", text: "No " + x[1].toLowerCase() + " yet. A SWOT with an empty box usually means a blind spot." }); });
      if (r.total && r.withEvidence / r.total < 0.5) out.push({ level: "warn", text: "Fewer than half the items have evidence. Without it, a SWOT is a list of opinions." });
      var stratN = PAIRS.filter(function (p) { return r.pairs[p[0]]; }).length;
      if (r.total >= 4 && !stratN) out.push({ level: "info", text: "Turn the lists into strategies: pair a strength or weakness with an opportunity or threat, and say what you will do." });
      if (s.l.strategies.some(function (x) { return has(x.action) && !has(x.owner); })) out.push({ level: "warn", text: "A strategy has no owner. Give each one a single person who carries it." });
      if (r.quads.s.some(function (x) { return /\b(market|competitor|trend|regulation|economy)\b/i.test(x.text); })) out.push({ level: "info", text: "A strength mentions the market. Strengths and weaknesses are inside your team; market forces are opportunities or threats." });
      return out;
    },
    rubric: [
      { id: "balanced", label: "All four boxes filled", tip: "Add at least two items to each of the four boxes.", test: function (s, r) {
        var n = QUADS.filter(function (x) { return r.quads[x[0]].length >= 2; }).length; return n === 4 ? 2 : QUADS.some(function (x) { return r.quads[x[0]].length; }) ? 1 : 0; } },
      { id: "evidence", label: "Items backed by evidence", tip: "Give at least half the items evidence.", test: function (s, r) { return !r.total ? 0 : r.withEvidence / r.total >= 0.5 ? 2 : r.withEvidence ? 1 : 0; } },
      { id: "strategies", label: "Strategies with owners", tip: "Write strategies for at least two pairings, each with an owner.", test: function (s, r) {
        var owned = s.l.strategies.filter(function (x) { return has(x.action) && has(x.owner); });
        var kinds = {}; owned.forEach(function (x) { kinds[x.pair] = 1; });
        return Object.keys(kinds).length >= 2 ? 2 : owned.length || s.l.strategies.some(function (x) { return has(x.action); }) ? 1 : 0; } },
      DECISION_RUBRIC
    ],
    summary: function (s, r) { return r.total ? QUADS.map(function (x) { return r.quads[x[0]].length + " " + x[1].toLowerCase() + (r.quads[x[0]].length === 1 ? "" : "s"); }).join(" · ").replace(/opportunitys/, "opportunities").replace(/weaknesss/, "weaknesses") : "Nothing listed yet"; },
    csv: function (s) {
      var ql = {}; QUADS.forEach(function (x) { ql[x[0]] = x[1]; });
      var pl = {}; PAIRS.forEach(function (x) { pl[x[0]] = x[1]; });
      return [["Type", "Item", "Evidence"]].concat(
        s.l.items.map(function (it) { return [ql[it.quad] || "", it.text, it.evidence]; }),
        [[""], ["Pairing", "Strategy", "Owner"]],
        s.l.strategies.map(function (x) { return [pl[x.pair] || "", x.action, x.owner]; }));
    },
    example: {
      title: "Mid market entry",
      f: { scope: "Entering the mid market next year" },
      l: {
        items: [
          { quad: "s", text: "Setup takes under an hour", evidence: "Median setup time across 40 trials" },
          { quad: "s", text: "Clear permission controls", evidence: "Cited in 9 of 12 win reviews" },
          { quad: "w", text: "Few ready made integrations", evidence: "Top reason in 6 lost deals" },
          { quad: "w", text: "No dedicated support team", evidence: "Support is shared with engineering" },
          { quad: "o", text: "Mid size firms consolidating tools", evidence: "Analyst call notes and 20 inbound requests" },
          { quad: "o", text: "Budget for compliance tooling", evidence: "New rules take effect next year" },
          { quad: "t", text: "Bundled assistants in larger suites", evidence: "Two suites announced one this quarter" },
          { quad: "t", text: "Longer buying cycles", evidence: "Average deal time up from 30 to 55 days" }
        ],
        strategies: [
          { pair: "so", action: "Lead with fast setup and permissions in mid market demos", owner: "Example PMM" },
          { pair: "wt", action: "Build the three integrations lost deals asked for most", owner: "Example PM" }
        ]
      },
      d: { choice: "Go: enter the mid market with fast setup as the lead message and three integrations first.", sayNo: "We are saying no to building our own assistant this year, because the suites will bundle one and we would arrive late.", owner: "Example PM", review: "2027-06-30" }
    },
    ai: "Ask what is missing from each box, which items lack evidence, and which pairing gives the strongest strategy."
  };

  var KITS = { rice: rice, moscow: moscow, kano: kano, aarrr: aarrr, jtbd: jtbd, swot: swot };
  var ORDER = ["rice", "moscow", "kano", "aarrr", "jtbd", "swot"];

  /* ---------------------------------------------------------------- state */
  function cleanValue(col, v) {
    if (col.type === "number") return num(v, col.min == null ? 0 : col.min, col.max == null ? 1e12 : col.max);
    if (col.type === "select") {
      if (v === "" || v == null) return col.blank != null ? "" : (col.numeric ? col.opts[0][0] : col.opts[0][0]);
      var hit = col.opts.filter(function (o) { return String(o[0]) === String(v); })[0];
      return hit ? hit[0] : (col.blank != null ? "" : col.opts[0][0]);
    }
    if (col.type === "date") return /^\d{4}-\d\d-\d\d$/.test(String(v || "")) ? String(v) : "";
    return str(v, col.max);
  }
  function blankRow(list) { var r = {}; list.cols.forEach(function (c) { r[c.k] = c.type === "select" && c.blank == null ? c.opts[0][0] : (c.type === "number" ? null : ""); }); return r; }
  function normalize(kitId, raw) {
    var kit = KITS[kitId]; if (!kit) return null;
    var o = raw && typeof raw === "object" ? raw : {};
    var s = { v: 1, kit: kitId, title: str(o.title, 100), f: {}, l: {}, d: {} };
    var f = o.f || {};
    kit.fields.forEach(function (c) { s.f[c.k] = f[c.k] === undefined && c.dflt !== undefined ? c.dflt : cleanValue(c, f[c.k]); });
    kit.lists.forEach(function (L) {
      var rows = o.l && Array.isArray(o.l[L.k]) ? o.l[L.k] : [];
      if (L.fixed) rows = L.fixed.map(function (x, i) { return rows[i] || {}; });
      else rows = rows.slice(0, L.max);
      s.l[L.k] = rows.map(function (r) { var out = {}; L.cols.forEach(function (c) { out[c.k] = r && r[c.k] !== undefined ? cleanValue(c, r[c.k]) : blankRow(L)[c.k]; }); return out; });
    });
    var d = o.d || {};
    DECISION.forEach(function (c) { s.d[c.k] = cleanValue(c, d[c.k]); });
    return s;
  }
  function blank(kitId) {
    var kit = KITS[kitId]; if (!kit) return null;
    var s = normalize(kitId, {});
    kit.lists.forEach(function (L) { if (!L.fixed) s.l[L.k] = [blankRow(L), blankRow(L), blankRow(L)]; });
    return s;
  }
  function fromExample(kitId) { var k = KITS[kitId]; return k ? normalize(kitId, JSON.parse(JSON.stringify(k.example))) : null; }
  function hasWork(s) {
    if (!s) return false;
    if (has(s.title) || Object.keys(s.d).some(function (k) { return has(s.d[k]); })) return true;
    var kit = KITS[s.kit];
    return kit.lists.some(function (L) { return s.l[L.k].some(function (r) { return Object.keys(r).some(function (k) { return r[k] !== "" && r[k] != null && !(L.cols.filter(function (c) { return c.k === k; })[0].type === "select" && L.cols.filter(function (c) { return c.k === k; })[0].blank == null); }); }); })
      || kit.fields.some(function (c) { return has(s.f[c.k]) && s.f[c.k] !== c.dflt; });
  }

  /* ---------------------------------------------------------------- results, rubric, checks */
  function compute(s) { return KITS[s.kit].compute(s); }
  function rubric(s, r) {
    var kit = KITS[s.kit]; r = r || compute(s);
    var rows = kit.rubric.map(function (c) { var score = c.id === "decision" ? decisionScore(s.d) : c.test(s, r); return { id: c.id, label: c.label, tip: c.tip, score: score }; });
    var total = rows.reduce(function (t, x) { return t + x.score; }, 0), max = rows.length * 2;
    return { rows: rows, total: total, max: max, level: total >= max - 1 ? "Strong" : total >= Math.ceil(max / 2) ? "Solid" : "Draft" };
  }
  function checks(s, r) {
    r = r || compute(s);
    var out = KITS[s.kit].checks(s, r);
    if (!has(s.d.sayNo) && hasWork(s)) out.push({ level: "info", text: "Finish with what you are saying no to and why. It is the part people ask about later." });
    return out;
  }

  /* ---------------------------------------------------------------- exports */
  function csvCell(v) { var t = v == null ? "" : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }
  function decisionRows(s) { return [[""], ["Decision", ""], ["We will", s.d.choice], ["We are saying no to, and why", s.d.sayNo], ["Owner", s.d.owner], ["Review on", s.d.review]]; }
  function toCSV(s) {
    var kit = KITS[s.kit], r = compute(s);
    var rows = [[kit.name + (s.title ? ": " + s.title : "")]].concat(kit.fields.map(function (c) { return [c.label, s.f[c.k] == null ? "" : s.f[c.k]]; }), [[""]], kit.csv(s, r), decisionRows(s));
    return rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n") + "\r\n";
  }
  function mdCell(v) { return String(v == null || v === "" ? " " : v).replace(/\|/g, "\\|").replace(/\n/g, " "); }
  function mdTable(rows) {
    if (!rows.length) return "";
    var head = rows[0], body = rows.slice(1).filter(function (x) { return x.some(function (c) { return c !== "" && c != null; }); });
    return "| " + head.map(mdCell).join(" | ") + " |\n| " + head.map(function () { return "---"; }).join(" | ") + " |\n" +
      body.map(function (x) { return "| " + head.map(function (_, i) { return mdCell(x[i]); }).join(" | ") + " |"; }).join("\n") + "\n";
  }
  function toMarkdown(s) {
    var kit = KITS[s.kit], r = compute(s), g = rubric(s, r), out = ["# " + (s.title || "Untitled " + kit.noun), "", "*" + kit.name + "*", ""];
    kit.fields.forEach(function (c) { if (has(s.f[c.k])) out.push("**" + c.label + ":** " + s.f[c.k] + "  "); });
    // the kit's table, split on the blank rows its CSV uses between sections
    var rows = kit.csv(s, r), part = [];
    rows.concat([[""]]).forEach(function (row) {
      if (row.length === 1 && row[0] === "") { if (part.length) { out.push(""); out.push(mdTable(part)); } part = []; }
      else part.push(row);
    });
    out.push("## Decision", "", "**We will:** " + (s.d.choice || " "), "", "**We are saying no to, and why:** " + (s.d.sayNo || " "), "", "**Owner:** " + (s.d.owner || " ") + "  ", "**Review on:** " + (s.d.review || " "), "");
    out.push("## Rubric: " + g.level + " (" + g.total + " of " + g.max + ")", "");
    g.rows.forEach(function (x) { out.push("- " + x.label + ": " + x.score + " of 2" + (x.score < 2 ? ". " + x.tip : "")); });
    var c = checks(s, r);
    if (c.length) { out.push("", "## Checks", ""); c.forEach(function (x) { out.push("- " + x.text); }); }
    return out.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
  }
  function toJSON(s) {
    var r = compute(s), g = rubric(s, r);
    return JSON.stringify({ toolkit: KITS[s.kit].name, exported: "Product Advisory", work: s, rubric: { level: g.level, total: g.total, max: g.max, criteria: g.rows.map(function (x) { return { criterion: x.label, score: x.score }; }) },
      checks: checks(s, r).map(function (x) { return x.text; }) }, null, 2) + "\n";
  }
  // Read a JSON export back in (the work inside it), or null when it is not one of ours.
  function fromJSON(text, kitId) {
    try { var o = JSON.parse(text); var w = o && o.work ? o.work : o; return w && w.kit === kitId ? normalize(kitId, w) : null; } catch (e) { return null; }
  }

  /* ---------------------------------------------------------------- AI helpers: prompts to paste into Compass or any assistant */
  function draftPrompt(s) {
    var kit = KITS[s.kit], g = rubric(s);
    return "I am working on a " + kit.name + " (" + kit.question.toLowerCase().replace(/\?$/, "") + "). Help me draft the parts that are missing or thin. " +
      "Keep every number and fact I already have, and mark anything you add as a suggestion for me to check. Return it in the same Markdown shape.\n\n" +
      "What still needs work: " + (g.rows.filter(function (x) { return x.score < 2; }).map(function (x) { return x.tip; }).join(" ") || "nothing major, so tighten the wording.") + "\n\n" + toMarkdown(s);
  }
  function critiquePrompt(s) {
    var kit = KITS[s.kit];
    return "Critique my " + kit.name + " like a demanding product lead. Score it against this rubric, 0 to 2 for each criterion, and explain each score in one sentence: " +
      kit.rubric.map(function (c, i) { return (i + 1) + ". " + c.label + " (" + c.tip + ")"; }).join(" ") + " " + kit.ai +
      " Then give the three changes that would improve it most.\n\n" + toMarkdown(s);
  }

  /* ---------------------------------------------------------------- links: share and save */
  function b64(t) {
    var bytes = new TextEncoder().encode(t), bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64(t) {
    var b = String(t || "").replace(/-/g, "+").replace(/_/g, "/"), bin = atob(b + "===".slice((b.length + 3) % 4)), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function encode(s) { return b64(JSON.stringify(normalize(s.kit, s))); }
  function decode(kitId, data) {
    try { var o = JSON.parse(unb64(data)); return o && o.kit === kitId ? normalize(kitId, o) : null; } catch (e) { return null; }
  }
  function fileName(s, ext) {
    var base = (s.title || KITS[s.kit].name).replace(/[^A-Za-z0-9 _]+/g, " ").trim().replace(/\s+/g, "_").toLowerCase() || s.kit;
    return base.slice(0, 60) + "." + ext;
  }

  var Core = { KITS: KITS, ORDER: ORDER, DECISION: DECISION, KANO_ANS: KANO_ANS, KANO_CAT: KANO_CAT, LANES: LANES, STAGES: STAGES,
    normalize: normalize, blank: blank, blankRow: blankRow, fromExample: fromExample, hasWork: hasWork, compute: compute, rubric: rubric, checks: checks,
    kanoClassify: kanoClassify, riceScore: riceScore, opportunity: opportunity,
    toCSV: toCSV, toMarkdown: toMarkdown, toJSON: toJSON, fromJSON: fromJSON, draftPrompt: draftPrompt, critiquePrompt: critiquePrompt,
    encode: encode, decode: decode, fileName: fileName,
    summary: function (s) { return KITS[s.kit].summary(s, compute(s)); } };
  root.PMKitsCore = Core;
  // One small object per toolkit, the shape Learning's My Toolkits expects from a tool's core (decode, toCSV).
  ORDER.forEach(function (id) {
    root[KITS[id].global] = { decode: function (data) { return decode(id, data); }, toCSV: toCSV, encode: encode, summary: Core.summary, blank: function () { return blank(id); } };
  });
})(typeof window !== "undefined" ? window : globalThis);

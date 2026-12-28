/* Playbook Templates: the data and the logic with no page in it, so Learning (assessment.productadvisory.co/my-tools)
   can read a saved template too, and tests can check it. BUILT by src/build.py from src/toolkits/playbook-templates.json
   and src/toolkits/playbook-templates-core.tpl.js: edit those, not assets/js/playbook-templates-core.js.

   One saved copy is one template: { t: template id, title, a: { fieldKey: answer } }. Field keys are the block and
   field numbers ("1-0", or "1-0-2" in a checklist), the same keys the page puts after the template id in data-k. */
(function (root) {
  'use strict';
  var TEMPLATES = [{"id":"problem-statement","letter":"A","title":"Problem statement","use":"Before you design anything: name who has the problem, what it costs them, and what would prove you wrong.","chapters":[{"n":2,"title":"Finding Problems Worth Solving"}],"fields":[{"k":"0-0","kind":"text","label":"Who","group":"Statement"},{"k":"0-1","kind":"text","label":"goal or job","group":"Statement"},{"k":"0-2","kind":"text","label":"obstacle","group":"Statement"},{"k":"0-3","kind":"text","label":"consequence, ideally measurable","group":"Statement"},{"k":"0-4","kind":"text","label":"current workaround","group":"Statement"},{"k":"0-5","kind":"text","label":"gap","group":"Statement"},{"k":"1-0-0","kind":"check","label":"It names a specific person, not \"users.\"","group":"Check it"},{"k":"1-0-1","kind":"check","label":"It contains no solution.","group":"Check it"},{"k":"1-0-2","kind":"check","label":"The consequence is something the customer cares about, in their terms.","group":"Check it"},{"k":"1-0-3","kind":"check","label":"Evidence could prove it wrong.","group":"Check it"}]},{"id":"one-page-product-strategy","letter":"B","title":"One-page product strategy","use":"To put the whole strategy on one page the team can read, argue with and act on.","chapters":[{"n":4,"title":"Vision, Strategy and Positioning"}],"fields":[{"k":"0-0","kind":"text","label":"Vision","group":""},{"k":"0-1","kind":"text","label":"Diagnosis","group":""},{"k":"0-2","kind":"text","label":"Where we play","group":""},{"k":"0-3","kind":"text","label":"How we win","group":""},{"k":"0-4","kind":"text","label":"Guiding policy","group":""},{"k":"0-5","kind":"text","label":"Key actions","group":""},{"k":"0-6","kind":"text","label":"Outcomes","group":""},{"k":"0-7","kind":"text","label":"Not doing","group":""}]},{"id":"product-brief","letter":"C","title":"Product brief","use":"When a piece of work is ready to build: one place for the problem, the measure, the risky assumptions and the decisions.","chapters":[{"n":9,"title":"From Requirements to Release, with Engineering and Design"}],"fields":[{"k":"0-0","kind":"text","label":"Title and owner","group":""},{"k":"0-1","kind":"text","label":"Problem","group":""},{"k":"0-2","kind":"text","label":"Outcome measure","group":""},{"k":"0-3","kind":"text","label":"Who it is for","group":""},{"k":"0-4","kind":"text","label":"What we know","group":""},{"k":"0-5","kind":"text","label":"What we assume","group":""},{"k":"0-6","kind":"text","label":"Scope","group":""},{"k":"0-7","kind":"text","label":"Out of scope","group":""},{"k":"0-8","kind":"text","label":"Must include","group":""},{"k":"0-9","kind":"text","label":"Open questions","group":""},{"k":"0-10","kind":"text","label":"Decision log","group":""}]},{"id":"one-page-roadmap","letter":"D","title":"One-page roadmap","use":"To show what is committed, what is likely and what you are still exploring, and how the quarter's capacity is split.","chapters":[{"n":5,"title":"Prioritization and Outcome Roadmaps"}],"fields":[{"k":"0-0","kind":"text","label":"Now (committed)","group":""},{"k":"0-1","kind":"text","label":"Next (likely)","group":""},{"k":"0-2","kind":"text","label":"Later (exploring)","group":""},{"k":"1-0","kind":"number","label":"New outcomes","group":"Capacity allocation this quarter"},{"k":"1-1","kind":"number","label":"Reliability and performance","group":"Capacity allocation this quarter"},{"k":"1-2","kind":"number","label":"Security and compliance","group":"Capacity allocation this quarter"},{"k":"1-3","kind":"number","label":"Technical debt","group":"Capacity allocation this quarter"},{"k":"1-4","kind":"number","label":"Discovery and experiments","group":"Capacity allocation this quarter"}]},{"id":"business-case","letter":"E","title":"Business case","use":"When you need money or people for an idea: the revenue, the cost to build and run, and how you will know.","chapters":[{"n":6,"title":"The Numbers: P&L, Unit Economics and Pricing"}],"fields":[{"k":"0-0","kind":"text","label":"Problem and customers","group":""},{"k":"0-1","kind":"text","label":"Revenue effect","group":""},{"k":"0-2","kind":"text","label":"Cost to build","group":""},{"k":"0-3","kind":"text","label":"Cost to run","group":""},{"k":"0-4","kind":"text","label":"Effect on unit economics","group":""},{"k":"0-5","kind":"text","label":"Risks","group":""},{"k":"0-6","kind":"text","label":"How we will know","group":""}]},{"id":"pilot-agreement","letter":"F","title":"Pilot agreement","use":"Before a pilot starts: agree what success means, who decides, and what happens if it works.","chapters":[{"n":3,"title":"Discovery and Validation, from Interviews to MVP"},{"n":13,"title":"Go-to-Market and Launch"}],"fields":[{"k":"0-0","kind":"text","label":"Problem and measure","group":""},{"k":"0-1","kind":"text","label":"Baseline","group":""},{"k":"0-2","kind":"text","label":"Success threshold","group":""},{"k":"0-3","kind":"text","label":"Scope and duration","group":""},{"k":"0-4","kind":"text","label":"Responsibilities","group":""},{"k":"0-5","kind":"text","label":"Price","group":""},{"k":"0-6","kind":"text","label":"Decision-maker and date","group":""},{"k":"0-7","kind":"text","label":"Expansion terms","group":""}]},{"id":"launch-readiness-checklist","letter":"G","title":"Launch readiness checklist","use":"In the weeks before a launch: check product, trust, customers, go-to-market and support are all ready.","chapters":[{"n":9,"title":"From Requirements to Release, with Engineering and Design"},{"n":13,"title":"Go-to-Market and Launch"}],"fields":[{"k":"0-0-0","kind":"check","label":"Acceptance criteria met; known issues documented.","group":"Product"},{"k":"0-0-1","kind":"check","label":"Outcome measures instrumented and baseline recorded.","group":"Product"},{"k":"0-0-2","kind":"check","label":"Feature flags and rollout plan in place.","group":"Product"},{"k":"0-1-0","kind":"check","label":"Testing complete, including accessibility.","group":"Quality, security and trust"},{"k":"0-1-1","kind":"check","label":"Security review and, where relevant, privacy impact assessment done.","group":"Quality, security and trust"},{"k":"0-1-2","kind":"check","label":"For AI features: evaluation results meet thresholds; monitoring in place.","group":"Quality, security and trust"},{"k":"0-2-0","kind":"check","label":"Release notes and help content ready.","group":"Customers"},{"k":"0-2-1","kind":"check","label":"Training materials ready; customer approvals obtained where required.","group":"Customers"},{"k":"0-3-0","kind":"check","label":"Launch tier agreed.","group":"Go-to-market"},{"k":"0-3-1","kind":"check","label":"Messaging by audience approved, with claims supported by evidence.","group":"Go-to-market"},{"k":"0-3-2","kind":"check","label":"Sales and customer success enabled: story, demo, objections, boundaries, practice.","group":"Go-to-market"},{"k":"0-4-0","kind":"check","label":"Support team trained; escalation paths clear.","group":"Support and operations"},{"k":"0-4-1","kind":"check","label":"Rollback plan tested.","group":"Support and operations"},{"k":"0-5-0","kind":"check","label":"Launch review scheduled, with the measures to check at 30, 60 and 90 days.","group":"After launch"}]},{"id":"customer-health-score","letter":"H","title":"Customer health score","use":"To spot at-risk accounts early, with the customer's own outcomes weighted highest.","chapters":[{"n":14,"title":"Customer Success and Retention"}],"fields":[{"k":"0-0","kind":"text","label":"Outcomes","group":"Your measures"},{"k":"0-1","kind":"text","label":"Adoption","group":"Your measures"},{"k":"0-2","kind":"text","label":"Relationship","group":"Your measures"},{"k":"0-3","kind":"text","label":"Support","group":"Your measures"},{"k":"0-4","kind":"text","label":"Commercial","group":"Your measures"}]},{"id":"ai-feature-evaluation-plan","letter":"I","title":"AI feature evaluation plan","use":"Before an AI feature ships: decide how good is good enough, how you will measure it, and who owns quality.","chapters":[{"n":17,"title":"Building AI Products and Leading with AI Agents"}],"fields":[{"k":"0-0","kind":"text","label":"Feature and purpose","group":""},{"k":"0-1","kind":"text","label":"Autonomy level","group":""},{"k":"0-2","kind":"text","label":"Cost of an error","group":""},{"k":"0-3","kind":"text","label":"Evaluation set","group":""},{"k":"0-4","kind":"text","label":"Quality criteria","group":""},{"k":"0-5","kind":"text","label":"Scoring method","group":""},{"k":"0-6","kind":"text","label":"Launch thresholds","group":""},{"k":"0-7","kind":"text","label":"Fairness checks","group":""},{"k":"0-8","kind":"text","label":"Production monitoring","group":""},{"k":"0-9","kind":"text","label":"Owner","group":""}]},{"id":"ai-agent-job-description","letter":"J","title":"AI agent job description","use":"Before an AI agent goes to work: what it may touch, who checks its work, and when its access is reviewed.","chapters":[{"n":8,"title":"Building and Leading the Product Team"},{"n":17,"title":"Building AI Products and Leading with AI Agents"}],"fields":[{"k":"0-0","kind":"text","label":"Name and purpose","group":""},{"k":"0-1","kind":"text","label":"Owner","group":""},{"k":"0-2","kind":"text","label":"Inputs","group":""},{"k":"0-3","kind":"text","label":"Outputs","group":""},{"k":"0-4","kind":"text","label":"Permissions","group":""},{"k":"0-5","kind":"text","label":"Human checkpoints","group":""},{"k":"0-6","kind":"text","label":"Quality measures","group":""},{"k":"0-7","kind":"text","label":"Escalation","group":""},{"k":"0-8","kind":"text","label":"Review date","group":""}]}];
  var MAX_TEXT = 600, MAX_TITLE = 100, MAX_DATA = 20000;
  var byId = {};
  TEMPLATES.forEach(function (t) { byId[t.id] = t; });

  function clean(s, max) { return String(s == null ? '' : s).slice(0, max); }
  function blank(t) { return { t: byId[t] ? t : '', title: '', a: {} }; }

  // Anything read from a link or a saved copy: only known keys, the right types, and within the limits.
  function normalize(o) {
    if (!o || typeof o !== 'object' || !byId[o.t]) return null;
    var t = byId[o.t], a = {}, src = o.a && typeof o.a === 'object' ? o.a : {};
    t.fields.forEach(function (f) {
      var v = src[f.k];
      if (f.kind === 'check') { if (v === true || v === 1) a[f.k] = true; }
      else if (f.kind === 'number') { var n = Number(v); if (v !== '' && v != null && isFinite(n) && n >= 0 && n <= 100) a[f.k] = String(Math.round(n)); }
      else if (typeof v === 'string' && v.trim()) a[f.k] = clean(v, MAX_TEXT);
    });
    return { t: t.id, title: clean(o.title, MAX_TITLE).replace(/\s+/g, ' ').trim(), a: a };
  }

  function b64(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64(str) {
    var s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    var bin = atob(s + '==='.slice((s.length + 3) % 4)), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function encode(state) {
    var s = normalize(state);
    return s ? b64(JSON.stringify({ v: 1, t: s.t, title: s.title, a: s.a })) : '';
  }
  function decode(data) {
    if (!/^[A-Za-z0-9_-]{1,40000}$/.test(String(data || ''))) return null;
    try { var o = JSON.parse(unb64(data)); return o && o.v === 1 ? normalize(o) : null; } catch (e) { return null; }
  }

  // How much is filled in: text and number fields count when they have an answer, a checklist when ticked.
  function progress(state) {
    var t = byId[state && state.t];
    if (!t) return { done: 0, total: 0 };
    return { done: t.fields.filter(function (f) { return state.a && state.a[f.k]; }).length, total: t.fields.length };
  }
  // The line shown with a saved copy in Learning.
  function summary(state) {
    var t = byId[state && state.t];
    if (!t) return 'No template chosen yet';
    var p = progress(state), checks = t.fields.filter(function (f) { return f.kind === 'check'; }).length;
    return t.title + ': ' + (p.done ? p.done + ' of ' + p.total + (checks === p.total ? ' ticked' : ' filled in') : 'not started');
  }

  // A cell that starts like a formula (= + - @, a tab or a return) gets a leading ' so Excel and Google Sheets show it as
  // text instead of running it; answers and titles come from people, and from shared links. Plain numbers stay numbers.
  function csvCell(v) {
    v = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?%?$/.test(v)) v = "'" + v;
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  // A spreadsheet of the template: one row per field, with its section, and the answer (Yes for a ticked box).
  function toCSV(state) {
    var t = byId[state && state.t];
    if (!t) return '';
    var rows = [['Template', t.letter + '. ' + t.title], ['Title', state.title || ''], [], ['Section', 'Field', 'Answer']];
    t.fields.forEach(function (f) {
      var v = state.a[f.k];
      rows.push([f.group || '', f.label, f.kind === 'check' ? (v ? 'Yes' : 'No') : f.kind === 'number' && v ? v + '%' : (v || '')]);
    });
    rows.push([], ['From The Product Manager\'s Playbook, ' + t.chapters.map(function (c) { return 'Chapter ' + c.n + ': ' + c.title; }).join(' and ')]);
    return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }

  root.PlaybookTemplatesCore = { TEMPLATES: TEMPLATES, byId: byId, MAX_TEXT: MAX_TEXT, MAX_DATA: MAX_DATA, blank: blank, normalize: normalize,
    encode: encode, decode: decode, progress: progress, summary: summary, toCSV: toCSV };
})(typeof window !== 'undefined' ? window : globalThis);

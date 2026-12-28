/* Playbook Templates: the data and the logic with no page in it, so Learning (assessment.productadvisory.co/my-tools)
   can read a saved template too, and tests can check it. BUILT by src/build.py from src/toolkits/playbook-templates.json
   and src/toolkits/playbook-templates-core.tpl.js: edit those, not assets/js/playbook-templates-core.js.

   One saved copy is one template: { t: template id, title, a: { fieldKey: answer } }. Field keys are the block and
   field numbers ("1-0", or "1-0-2" in a checklist), the same keys the page puts after the template id in data-k. */
(function (root) {
  'use strict';
  var TEMPLATES = /*DATA*/;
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

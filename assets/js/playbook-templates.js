/* Playbook Templates (/playbook-templates): the ten templates from The Product Manager's Playbook, to fill in.
   On the public page what you type is kept in this browser only (localStorage), never sent anywhere. Each template can
   be copied as plain text (to paste into Docs, Notion or Confluence), printed on its own, cleared, or saved to a
   Product Advisory Learning account (one saved copy is one template; see save.js).
   Inside Learning's toolkit (?embed=1) the page shows one template at a time, or a choice of the ten for a new one
   (or, with &pick=<template id>, that template),
   keeps it in the page only, and hands each change to Learning, which saves it.
   The page is built by src/build.py from src/toolkits/playbook-templates.json; the fields and the save-link encoding
   are in assets/js/playbook-templates-core.js, built from the same file. */
(function () {
  'use strict';
  var root = document.querySelector('.pt');
  if (!root) return;
  var C = window.PlaybookTemplatesCore, P = window.PASave || null;
  var EMBED = !!(P && P.embedded);
  var KEY = 'pa-playbook-templates-v1', DOCS = 'pa_saved_templates_docs';
  var PAGE = 'https://www.productadvisory.co/playbook-templates';
  var sections = Array.prototype.slice.call(root.querySelectorAll('.pt-tpl'));
  var data = {}, docs = {};
  if (!EMBED) {
    try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { data = {}; }
    try { docs = JSON.parse(localStorage.getItem(DOCS) || '{}') || {}; } catch (e) { docs = {}; }
  }
  function save() { if (EMBED) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: the page still works */ } }
  function saveDocs() { if (EMBED) return; try { localStorage.setItem(DOCS, JSON.stringify(docs)); } catch (e) { /* storage off */ } }
  function fields(scope) { return Array.prototype.slice.call((scope || root).querySelectorAll('[data-k]')); }
  function grow(el) { if (el.tagName === 'TEXTAREA') { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; } }
  function sectionOf(el) { return el.closest('.pt-tpl'); }
  // data-k is "<template id>-<field key>"; the core and Learning use the field key alone
  function fieldKey(el) { return el.getAttribute('data-k').slice(sectionOf(el).id.length + 1); }
  function totals(scope) {
    (scope || root).querySelectorAll('.pt-split').forEach(function (box) {
      var sum = 0;
      box.querySelectorAll('input').forEach(function (i) { sum += Number(i.value) || 0; });
      box.querySelector('[data-pt-total]').textContent = sum;
      box.classList.toggle('is-off', sum !== 0 && sum !== 100);
    });
  }
  function put(sec, answers) {
    fields(sec).forEach(function (el) {
      var v = answers[fieldKey(el)];
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v === undefined || v === true ? '' : v;
    });
    totals(sec);
    requestAnimationFrame(function () { fields(sec).forEach(grow); });
  }
  // one template as { t, title, a }: what Learning saves
  function stateOf(sec) {
    var a = {};
    fields(sec).forEach(function (el) {
      var v = el.type === 'checkbox' ? el.checked : el.value;
      if (v !== '' && v !== false) a[fieldKey(el)] = v;
    });
    return C.normalize({ t: sec.id, title: EMBED ? one.title : data[sec.id + ':title'] || '', a: a });
  }

  // ---------------------------------------------------------------- inside Learning: one template
  var one = { t: '', title: '' };
  var titleInput = root.querySelector('#pt-title');
  function told() {
    var sec = document.getElementById(one.t);
    if (!sec || !P) return;
    P.changed('templates', function () {
      var s = stateOf(sec), t = C.byId[s.t];
      return { data: C.encode(s), title: s.title || t.title, summary: C.summary(s) };
    });
  }
  function choose(s, fromUser) {
    one = { t: s.t, title: s.title || '' };
    root.classList.add('pt-one');
    sections.forEach(function (sec) { sec.classList.toggle('pt-on', sec.id === s.t); });
    if (titleInput) titleInput.value = one.title;
    put(document.getElementById(s.t), s.a);
    if (fromUser) told();
  }
  if (EMBED) {
    root.classList.add('pt-embedded');
    // Learning never links to the public site: the chapters are named, not linked
    root.querySelectorAll('.pt-from a').forEach(function (a) { var s = document.createElement('span'); s.textContent = a.textContent; a.replaceWith(s); });
    var h = P.readHash('t'), s = h ? C.decode(h.data) : null;
    // a new one opened from a lesson: ?embed=1&pick=<template id> goes straight to that template (saved on its first change)
    var pick = new URLSearchParams(location.search).get('pick');
    if (s) choose(s, false);
    else if (pick && C.byId[pick]) choose(C.blank(pick), false);
    else root.classList.add('pt-choosing');
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-pt-pick]');
      if (!b) return;
      e.preventDefault();
      root.classList.remove('pt-choosing');
      choose(C.blank(b.getAttribute('data-pt-pick')), true);
      window.scrollTo(0, 0);
    });
  } else {
    // ---------------------------------------------------------------- the public page: all ten, kept in this browser
    sections.forEach(function (sec) {
      var a = {};
      Object.keys(data).forEach(function (k) { if (k.indexOf(sec.id + '-') === 0) a[k.slice(sec.id.length + 1)] = data[k]; });
      put(sec, a);
    });
    // a link from Learning or from someone who shared one template: #t=<data>[&doc=<id>]
    var hh = P ? P.readHash('t') : null, shared = hh ? C.decode(hh.data) : null;
    if (shared) {
      var sec = document.getElementById(shared.t);
      Object.keys(data).forEach(function (k) { if (k.indexOf(shared.t + '-') === 0) delete data[k]; });
      Object.keys(shared.a).forEach(function (k) { data[shared.t + '-' + k] = shared.a[k]; });
      if (shared.title) data[shared.t + ':title'] = shared.title; else delete data[shared.t + ':title'];
      save(); put(sec, shared.a);
      if (hh.doc) docs[shared.t] = hh.doc; else delete docs[shared.t];
      saveDocs();
      P.noteShared(sec, '[data-pt-act="save"]', hh.doc);
      requestAnimationFrame(function () { sec.scrollIntoView(); });
    }
  }

  root.addEventListener('input', function (e) {
    var el = e.target;
    if (el === titleInput) { one.title = el.value.replace(/\s+/g, ' ').trim().slice(0, 100); told(); return; }
    var k = el.getAttribute && el.getAttribute('data-k');
    if (!k) return;
    grow(el);
    if (el.closest('.pt-split')) totals(el.closest('.pt-split').parentNode);
    if (EMBED) { told(); return; }
    var v = el.type === 'checkbox' ? el.checked : el.value;
    if (v === '' || v === false) delete data[k]; else data[k] = v;
    save();
  });

  // ---------------------------------------------------------------- a template as plain text
  function val(el, fallback) { var v = (el.value || '').trim(); return v || '[' + fallback + ']'; }
  function asText(sec) {
    var out = [sec.querySelector('.pt-letter').textContent + '. ' + sec.querySelector('h2').textContent];
    sec.querySelectorAll('[data-pt-block]').forEach(function (b) {
      var kind = b.getAttribute('data-pt-block'), lines = [];
      if (kind === 'sentence') {
        var s = '';
        b.childNodes.forEach(function (n) { s += n.nodeType === 3 ? n.textContent : val(n, n.getAttribute('aria-label')); });
        lines.push(s);
      } else if (kind === 'fields' || kind === 'columns') {
        b.querySelectorAll('.field').forEach(function (f, i) {
          var lab = f.querySelector('label').textContent, ta = f.querySelector('textarea');
          lines.push((kind === 'fields' && b.tagName === 'OL' ? (i + 1) + '. ' : '') + lab + ': ' + val(ta, ta.placeholder));
        });
      } else if (kind === 'checklist') {
        b.querySelectorAll('fieldset').forEach(function (g, i) {
          if (i) lines.push('');
          lines.push(g.querySelector('legend').textContent);
          g.querySelectorAll('.pt-check').forEach(function (c) { lines.push((c.querySelector('input').checked ? '[x] ' : '[ ] ') + c.textContent.trim()); });
        });
      } else if (kind === 'split') {
        lines.push(b.querySelector('legend').textContent + ':');
        b.querySelectorAll('.pt-split-row').forEach(function (r) { var v = r.querySelector('input').value; lines.push('- ' + r.querySelector('span').textContent + ': ' + (v === '' ? '__' : v) + '%'); });
      } else if (kind === 'table') {
        var head = Array.prototype.map.call(b.querySelectorAll('thead th'), function (th) { return th.textContent; });
        lines.push(head.join(' | '));
        b.querySelectorAll('tbody tr').forEach(function (tr) {
          var cells = Array.prototype.map.call(tr.querySelectorAll('th, td'), function (c) { var i = c.querySelector('input'); return i ? (i.value.trim() || '__') : c.textContent; });
          lines.push(cells.join(' | '));
        });
      } else if (kind === 'note') {
        lines.push(b.textContent);
      }
      out.push(lines.join('\n'));
    });
    var from = sec.querySelector('.pt-from').textContent.replace(/^From the book: /, "From The Product Manager's Playbook, ");
    out.push(EMBED ? from : from + '\n' + PAGE + '#' + sec.id);
    return out.join('\n\n') + '\n';
  }

  function status(sec, msg) {
    var s = sec.querySelector('[data-pt-status]');
    s.textContent = msg;
    clearTimeout(s._t); s._t = setTimeout(function () { s.textContent = ''; }, 4000);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? ok() : no(); } catch (e) { no(e); }
      ta.remove();
    });
  }

  root.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-pt-act]');
    if (!btn) return;
    var sec = sectionOf(btn), act = btn.getAttribute('data-pt-act');
    if (act === 'copy') {
      copy(asText(sec)).then(function () { status(sec, 'Copied. Paste it into your doc.'); }, function () { status(sec, 'Copying did not work here. Select the text and copy it instead.'); });
    } else if (act === 'print') {
      document.body.classList.add('pt-print-one');
      sec.classList.add('pt-print-on');
      var done = function () { document.body.classList.remove('pt-print-one'); sec.classList.remove('pt-print-on'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
      setTimeout(done, 1000);   // some browsers never send afterprint
    } else if (act === 'clear') {
      if (!window.confirm('Clear everything you typed in this template?')) return;
      fields(sec).forEach(function (el) { if (el.type === 'checkbox') el.checked = false; else el.value = ''; delete data[el.getAttribute('data-k')]; grow(el); });
      delete data[sec.id + ':title'];
      save(); totals(sec);
      if (EMBED) told();
      status(sec, 'Cleared.');
    } else if (act === 'save' && P && !EMBED) {
      var s = stateOf(sec), t = C.byId[s.t];
      // one saved copy per template: the next Save of this template updates the same copy
      P.remember('templates', docs[s.t] || '');
      P.go('templates', C.encode(s), s.title || t.title, C.summary(s));
    }
  });

  if (typeof module !== 'undefined') module.exports = { asText: asText };
})();

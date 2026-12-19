/* Playbook Templates (/playbook-templates): the ten templates from The Product Manager's Playbook, to fill in.
   What you type is kept in this browser only (localStorage), never sent anywhere. Each template can be copied as plain
   text (to paste into Docs, Notion or Confluence), printed on its own, or cleared. The page itself is built by
   src/build.py from src/toolkits/playbook-templates.json. */
(function () {
  'use strict';
  var root = document.querySelector('.pt');
  if (!root) return;
  var KEY = 'pa-playbook-templates-v1';
  var PAGE = 'https://www.productadvisory.co/playbook-templates';
  var data = {};
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { data = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: the page still works */ } }
  function fields(scope) { return Array.prototype.slice.call((scope || root).querySelectorAll('[data-k]')); }
  function grow(el) { if (el.tagName === 'TEXTAREA') { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; } }
  function totals(scope) {
    (scope || root).querySelectorAll('.pt-split').forEach(function (box) {
      var sum = 0;
      box.querySelectorAll('input').forEach(function (i) { sum += Number(i.value) || 0; });
      var out = box.querySelector('[data-pt-total]');
      out.textContent = sum;
      box.classList.toggle('is-off', sum !== 0 && sum !== 100);
    });
  }

  // put back what was typed last time
  fields().forEach(function (el) {
    var v = data[el.getAttribute('data-k')];
    if (v === undefined) return;
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
  });
  totals();
  requestAnimationFrame(function () { fields().forEach(grow); });

  root.addEventListener('input', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-k');
    if (!k) return;
    var v = el.type === 'checkbox' ? el.checked : el.value;
    if (v === '' || v === false) delete data[k]; else data[k] = v;
    save(); grow(el);
    if (el.closest('.pt-split')) totals(el.closest('.pt-split').parentNode);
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
    out.push(sec.querySelector('.pt-from').textContent.replace(/^From the book: /, "From The Product Manager's Playbook, ") + '\n' + PAGE + '#' + sec.id);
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
    var sec = btn.closest('.pt-tpl'), act = btn.getAttribute('data-pt-act');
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
      save(); totals(sec);
      status(sec, 'Cleared.');
    }
  });

  if (typeof module !== 'undefined') module.exports = { asText: asText };
})();

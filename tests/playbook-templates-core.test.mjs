// Tests for assets/js/playbook-templates-core.js: the fields match the page's data-k keys, a saved template round-trips,
// anything odd in a link is dropped, and a template filled to the limit stays under Learning's 20,000 characters.
// Run: node tests/playbook-templates-core.test.mjs   (after python3 src/build.py)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('..', import.meta.url).pathname;
await import(ROOT + 'assets/js/playbook-templates-core.js');
const C = globalThis.PlaybookTemplatesCore;
const page = readFileSync(ROOT + 'playbook-templates.html', 'utf8');

test('ten templates, and every field is a data-k on the page (and the other way round)', () => {
  assert.equal(C.TEMPLATES.length, 10);
  const onPage = [...page.matchAll(/data-k="([^"]+)"/g)].map(m => m[1]).sort();
  const inCore = C.TEMPLATES.flatMap(t => t.fields.map(f => t.id + '-' + f.k)).sort();
  assert.deepEqual(inCore, onPage);
});

test('every text field on the page is capped at the core limit', () => {
  const capped = [...page.matchAll(/<(textarea|input)(?![^>]*type="(checkbox|number)")[^>]*data-k="[^"]+"[^>]*>/g)].map(m => m[0]);
  assert.ok(capped.length > 60);
  for (const el of capped) assert.match(el, new RegExp('maxlength="' + C.MAX_TEXT + '"'));
});

test('a saved template round-trips', () => {
  const s = { t: 'business-case', title: 'Fake Co expansion', a: { '0-0': 'Clinics, "fast" & cheap, ünïcode', '0-3': 'x' } };
  assert.deepEqual(C.decode(C.encode(s)), s);
  assert.match(C.encode(s), /^[A-Za-z0-9_-]+$/);
  assert.equal(C.summary(s), 'Business case: 2 of 7 filled in');
  assert.equal(C.summary({ t: 'launch-readiness-checklist', a: { '0-0-0': true } }), 'Launch readiness checklist: 1 of 14 ticked');
});

test('anything odd in a link is dropped', () => {
  assert.equal(C.decode('not base64!'), null);
  assert.equal(C.decode(''), null);
  const raw = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  assert.equal(C.decode(raw({ v: 1, t: 'nope', a: {} })), null);
  assert.equal(C.decode(raw({ v: 2, t: 'problem-statement', a: {} })), null);
  const s = C.decode(raw({ v: 1, t: 'one-page-roadmap', title: 'x'.repeat(300), a: { '0-0': 'ok', 'zz': 'unknown', '1-0': '250', '1-1': '40', '0-1': { x: 1 } } }));
  assert.equal(s.title.length, 100);
  assert.deepEqual(s.a, { '0-0': 'ok', '1-1': '40' });
});

test('every template filled to the limit stays under 20,000 characters', () => {
  for (const t of C.TEMPLATES) {
    const a = {};
    for (const f of t.fields) a[f.k] = f.kind === 'check' ? true : f.kind === 'number' ? '100' : 'é'.repeat(C.MAX_TEXT);
    const e = C.encode({ t: t.id, title: 'é'.repeat(100), a });
    assert.ok(e.length <= C.MAX_DATA, t.id + ' ' + e.length);
  }
});

test('the CSV has a row per field and names the chapter', () => {
  const csv = C.toCSV({ t: 'customer-health-score', title: 'Q1', a: { '0-0': 'NPS, trended' } });
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'Template,H. Customer health score');
  assert.ok(lines.includes('Your measures,Outcomes,"NPS, trended"'));
  assert.match(csv, /Chapter 14: /);
});

test('a CSV cell that starts like a formula is kept as text, in Excel and Google Sheets alike', () => {
  const csv = C.toCSV({ t: 'customer-health-score', title: '=HYPERLINK("http://example.invalid","x")', a: { '0-0': '@SUM(A1)', '0-1': '+1+1', '0-2': '-2+3' } });
  assert.ok(csv.includes('Title,"\'=HYPERLINK(""http://example.invalid"",""x"")"'), 'the title');
  for (const v of ["'@SUM(A1)", "'+1+1", "'-2+3"]) assert.ok(csv.includes(v), v);
  assert.ok(!/(^|,)[=+@]/m.test(csv), 'no cell opens with a formula sign');
});

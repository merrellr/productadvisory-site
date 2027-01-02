// The six PM toolkits in a real browser: saving when you leave a field (Saving, Saved, Couldn't save with Retry),
// keeping the work after a reload, the exports, opening a JSON export, share links, the Kano answer helper, and
// running inside Product Advisory Learning (embedded: no browser storage, each change handed to Learning). Every
// toolkit at 390, 768, 820 and 1280 pixels, light and dark: no sideways scroll and no console errors.
//   npm install --no-save playwright@1 && npx playwright install chromium   (once)
//   node tests/ui/pm-kits.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const req = createRequire(path.join(process.cwd(), 'x.js'));
let chromium;
try { ({ chromium } = req('playwright')); } catch { console.error('Playwright is needed: npm install --no-save playwright@1 && npx playwright install chromium'); process.exit(2); }

const root = path.resolve('.');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
  if (u === '/learning-frame') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><title>Learning</title><iframe id="f" style="width:1000px;height:900px"></iframe>'); }
  let f = path.join(root, u);
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  if (fs.existsSync(f + '.html')) f += '.html';
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + srv.address().port;
const KITS = [['rice', 'rice-scoring'], ['moscow', 'moscow-prioritization'], ['kano', 'kano-model'], ['aarrr', 'aarrr-funnel'], ['jtbd', 'jobs-to-be-done'], ['swot', 'swot-analysis']];

let pass = 0, fail = 0;
const t = (label, ok, extra) => { if (ok) { pass++; console.log('PASS  ' + label); } else { fail++; console.log('FAIL  ' + label + (extra ? '   [' + extra + ']' : '')); } };
const browser = await chromium.launch();
async function open(file, opts = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }, opts));
  await ctx.route((url) => !url.href.startsWith(base), (rt) => rt.abort());
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  p.on('dialog', (d) => d.accept());
  if (file) await p.goto(base + '/' + file, { waitUntil: 'load' });
  return { ctx, p, errors };
}
const status = (p) => p.evaluate(() => [document.getElementById('pk-status').getAttribute('data-s'), document.getElementById('pk-status-text').textContent, document.getElementById('pk-retry').hidden]);

console.log('--- saving as you go (RICE) ---');
{
  const { ctx, p, errors } = await open('rice-scoring');
  t('a new sheet says it saves as you go', (await status(p))[1] === 'Saves as you go');
  await p.fill('[data-list="items"][data-i="0"][data-k="name"]', 'Fake initiative');
  t('typing shows Editing, and nothing is stored yet', (await status(p))[0] === 'editing' && await p.evaluate(() => localStorage.getItem('pa_pmkit_rice')) === null);
  await p.fill('[data-list="items"][data-i="0"][data-k="reach"]', '500');
  await p.selectOption('[data-list="items"][data-i="0"][data-k="impact"]', '2');
  await p.fill('[data-list="items"][data-i="0"][data-k="effort"]', '2');
  await p.locator('#pk-title').click();
  await p.waitForTimeout(400);
  const st = await status(p);
  t('leaving a field saves it: Saved in this browser', st[0] === 'saved' && st[1] === 'Saved in this browser' && st[2] === true, st.join());
  t('the stored copy has the new row', /Fake initiative/.test(await p.evaluate(() => localStorage.getItem('pa_pmkit_rice'))));
  t('the ranking updates from what was typed', /Fake initiative/.test(await p.textContent('#pk-results')) && /500/.test(await p.textContent('#pk-results')));
  await p.reload({ waitUntil: 'load' });
  t('the work is still there after a reload', await p.inputValue('[data-list="items"][data-i="0"][data-k="name"]') === 'Fake initiative' && (await status(p))[0] === 'saved');
  // storage breaks: Couldn't save, with Retry; fixing it and pressing Retry saves
  await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('full'); }; });
  await p.fill('#pk-title', 'Fake sheet');
  await p.locator('[data-list="items"][data-i="0"][data-k="name"]').click();
  await p.waitForTimeout(300);
  const bad = await status(p);
  t('when the browser cannot save, it says so and offers Retry', bad[0] === 'error' && /Couldn't save/.test(bad[1]) && bad[2] === false, bad.join());
  await p.evaluate(() => { Storage.prototype.setItem = window.__set; });
  await p.click('#pk-retry'); await p.waitForTimeout(400);
  t('Retry saves once storage works again', (await status(p))[0] === 'saved' && /Fake sheet/.test(await p.evaluate(() => localStorage.getItem('pa_pmkit_rice'))));
  // add and remove rows save straight away
  await p.click('[data-add="items"]'); await p.waitForTimeout(350);
  t('adding a row saves at once and focuses it', await p.evaluate(() => JSON.parse(localStorage.getItem('pa_pmkit_rice')).l.items.length) === 4 && await p.evaluate(() => document.activeElement.getAttribute('data-i')) === '3');
  await p.click('[data-rm="items"][data-i="3"]'); await p.waitForTimeout(350);
  t('removing a row saves at once', await p.evaluate(() => JSON.parse(localStorage.getItem('pa_pmkit_rice')).l.items.length) === 3);
  t('no page errors while saving', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

console.log('--- the worked example, rubric, exports and JSON import (every toolkit) ---');
for (const [id, file] of KITS) {
  const { ctx, p, errors } = await open(file);
  await p.click('[data-pk="example"]'); await p.waitForTimeout(350);
  t(id + ': the worked example scores Strong, 8 of 8', (await p.textContent('#pk-level')) === 'Strong · 8 of 8');
  const exports = {};
  for (const f of ['json', 'csv', 'md']) {
    await p.click('.dl-menu summary');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click(`[data-pk="${f}"]`)]);
    exports[f] = { name: dl.suggestedFilename(), text: fs.readFileSync(await dl.path(), 'utf8') };
  }
  t(id + ': JSON, CSV and Markdown download with matching names', ['json', 'csv', 'md'].every((f) => exports[f].name.endsWith('.' + f) && exports[f].text.length > 50));
  t(id + ': the Markdown has the decision and the rubric', /## Decision/.test(exports.md.text) && /## Rubric: Strong/.test(exports.md.text));
  t(id + ': the CSV opens with the toolkit name', /^\ufeff?[A-Z]/.test(exports.csv.text));
  // start over, then open the JSON file back in
  await p.click('[data-pk="reset"]'); await p.waitForTimeout(200);
  t(id + ': start over gives a Draft', /^Draft/.test(await p.textContent('#pk-level')));
  const tmp = path.join(process.env.TMPDIR || '/tmp', 'pmkit-' + id + '.json');
  fs.writeFileSync(tmp, exports.json.text);
  await p.setInputFiles('#pk-file', tmp); await p.waitForTimeout(400);
  t(id + ': opening the JSON export brings the whole thing back', (await p.textContent('#pk-level')) === 'Strong · 8 of 8' && /Opened/.test(await p.textContent('#pk-out')));
  fs.writeFileSync(tmp, '{"nope": 1}');
  await p.setInputFiles('#pk-file', tmp); await p.waitForTimeout(300);
  t(id + ': a file that is not an export is refused, and the work stays', /is not a/.test(await p.textContent('#pk-out')) && (await p.textContent('#pk-level')) === 'Strong · 8 of 8');
  // AI prompts go to the clipboard
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.click('[data-pk="critique"]'); await p.waitForTimeout(200);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  t(id + ': the critique prompt carries the rubric and the work', /Critique my/.test(clip) && /## Decision/.test(clip) && /copied/.test(await p.textContent('#pk-ai-out')));
  // share: a link that opens a copy in a fresh browser
  await p.click('[data-pk="share"]'); await p.waitForTimeout(200);
  const link = await p.inputValue('#pk-share-url');
  const fresh = await open('');
  await fresh.p.goto(link.replace(/^https?:\/\/[^/]+/, base), { waitUntil: 'load' });
  t(id + ': a shared link opens the same work in another browser', (await fresh.p.textContent('#pk-level')) === 'Strong · 8 of 8' && await fresh.p.inputValue('#pk-title') === await p.inputValue('#pk-title'));
  t(id + ': the link is cleared from the address bar once opened', !/#k=/.test(fresh.p.url()));
  await fresh.ctx.close();
  t(id + ': no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

console.log('--- Kano: counting one answer ---');
{
  const { ctx, p } = await open('kano-model');
  await p.fill('[data-list="features"][data-i="0"][data-k="name"]', 'Fake feature'); await p.locator('#pk-title').click();
  await p.selectOption('#pk-kyes', 'like'); await p.selectOption('#pk-kno', 'neutral');
  await p.click('[data-pk="kano-add"]'); await p.click('[data-pk="kano-add"]'); await p.waitForTimeout(350);
  t('two like and neutral answers count as two delighters', await p.inputValue('[data-list="features"][data-i="0"][data-k="a"]') === '2' && /Delighter for Fake feature/.test(await p.textContent('#pk-kano-out')));
  t('the count is saved', await p.evaluate(() => JSON.parse(localStorage.getItem('pa_pmkit_kano')).l.features[0].a) === 2);
  t('the helper lists the features by name', await p.evaluate(() => document.querySelector('#pk-kf option').textContent) === 'Fake feature');
  await ctx.close();
}

console.log('--- inside Product Advisory Learning (embedded) ---');
{
  const { ctx, p, errors } = await open('');
  await p.goto(base + '/learning-frame', { waitUntil: 'load' });
  await p.evaluate(() => { window.msgs = []; addEventListener('message', (e) => window.msgs.push(e.data)); });
  await p.evaluate((u) => { document.getElementById('f').src = u; }, base + '/swot-analysis?embed=1&start=example');
  const frame = await (await p.waitForSelector('#f')).contentFrame();
  await frame.waitForSelector('#pk-level'); await p.waitForTimeout(600);
  t('start=example opens the worked example', (await frame.textContent('#pk-level')) === 'Strong · 8 of 8');
  t('the in page status is hidden (Learning shows its own)', await frame.evaluate(() => getComputedStyle(document.getElementById('pk-status')).display) === 'none');
  await frame.fill('#pk-title', 'Fake embedded SWOT'); await frame.locator('[data-list="items"][data-i="0"][data-k="text"]').click();
  await p.waitForTimeout(900);
  const change = await p.evaluate(() => window.msgs.filter((m) => m && m.type === 'pa-tool-change').pop());
  t('each change is handed to Learning as the swot tool, with its title and summary', change && change.tool === 'swot' && change.title === 'Fake embedded SWOT' && /strengths/.test(change.summary) && /^[A-Za-z0-9_-]+$/.test(change.data));
  t('nothing is kept in the browser while embedded', await frame.evaluate(() => localStorage.getItem('pa_pmkit_swot')) === null);
  t('the frame reports it is ready and its height', await p.evaluate(() => window.msgs.some((m) => m && m.type === 'pa-ready') && window.msgs.some((m) => m && m.type === 'pa-size' && m.h > 500)));
  t('no page errors embedded', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

console.log('--- the Question First selector, and its hand off to a toolkit ---');
{
  const { ctx, p, errors } = await open('which-framework');
  const sel = () => p.evaluate(() => [document.getElementById('ps-status').getAttribute('data-s'), document.getElementById('ps-status-text').textContent]);
  t('selector: six questions, nothing picked, no toolkit yet', await p.locator('#ps-questions input').count() === 6 && await p.locator('#ps-follow-card').isHidden() && await p.locator('#ps-open').isHidden());
  await p.check('input[name="ps-q"][value="order"]');
  t('selector: picking a question shows its follow up and a toolkit to open', await p.locator('#ps-follow-card').isVisible() && /RICE Scoring/.test(await p.textContent('#ps-result')) && await p.locator('#ps-open').isVisible());
  t('selector: and saves at once', (await sel())[0] === 'saved' || (await sel())[0] === 'saving');
  await p.check('input[name="ps-f"][value="date"]');
  t('selector: a fixed date moves it to MoSCoW, and says why', /MoSCoW Scope Triage/.test(await p.textContent('#ps-result')) && /fixed date/.test(await p.textContent('#ps-result')));
  await p.fill('#ps-context', 'Fake March release');
  t('selector: typing shows Editing', (await sel())[0] === 'editing');
  await p.fill('#ps-sayno', 'We are not adding the fake export');
  t('selector: a note without a reason asks for one', /Add why/.test(await p.textContent('#ps-sayno-hint')));
  await p.fill('#ps-sayno', 'We are not adding the fake export, because the date is fixed');
  await p.locator('#ps-context').click(); await p.waitForTimeout(400);
  t('selector: a reasoned note is called out as good', /Good/.test(await p.textContent('#ps-sayno-hint')));
  t('selector: leaving the field saves it', (await sel()).join() === 'saved,Saved in this browser' && /fake export/.test(await p.evaluate(() => localStorage.getItem('pa_pmselector'))));
  t('selector: nothing left to flag', /Nothing to flag/.test(await p.textContent('#ps-checks')));
  await p.reload({ waitUntil: 'load' });
  t('selector: the choice is still there after a reload', await p.isChecked('input[name="ps-f"][value="date"]') && await p.inputValue('#ps-context') === 'Fake March release');
  await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('full'); }; });
  await p.fill('#ps-context', 'Fake April release'); await p.locator('#ps-sayno').click(); await p.waitForTimeout(300);
  t('selector: when the browser cannot save it offers Retry', (await sel())[0] === 'error' && await p.locator('#ps-retry').isVisible());
  await p.evaluate(() => { Storage.prototype.setItem = window.__set; });
  await p.click('#ps-retry'); await p.waitForTimeout(400);
  t('selector: Retry saves', (await sel())[0] === 'saved' && /April/.test(await p.evaluate(() => localStorage.getItem('pa_pmselector'))));
  // Save to my account hands the choice to Learning's My Toolkits, as the selector
  await p.evaluate(() => { window.__go = null; PASave.go = function () { window.__go = [].slice.call(arguments); }; });
  await p.click('[data-ps="save"]');
  const go = await p.evaluate(() => window.__go && [window.__go[0], window.__go[2], window.__go[3], PMSelectorCore.decode(window.__go[1]).context]);
  t('selector: Save to my account hands it to My Toolkits with its name and summary', go && go[0] === 'selector' && go[1] === 'Fake April release' && /MoSCoW/.test(go[2]) && go[3] === 'Fake April release', JSON.stringify(go));
  await p.click('.dl-menu summary');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-ps="md"]')]);
  t('selector: Markdown export names the pick and the say no', /MoSCoW Scope Triage/.test(fs.readFileSync(await dl.path(), 'utf8')) && dl.suggestedFilename() === 'fake_april_release.md');
  // the hand off: a new MoSCoW with the name and the say no filled in
  await Promise.all([p.waitForNavigation(), p.click('#ps-open')]);
  t('hand off: it opens the MoSCoW toolkit', /moscow-prioritization/.test(p.url()) && !/#q=/.test(p.url()));
  t('hand off: the name becomes the title', await p.inputValue('#pk-title') === 'Fake April release');
  t('hand off: the say no note lands in the decision', /because the date is fixed/.test(await p.locator('#pk-decision textarea').nth(1).inputValue()));
  t('hand off: and it is saved', /Fake April release/.test(await p.evaluate(() => localStorage.getItem('pa_pmkit_moscow'))));
  // with work already there, it asks first; saying no keeps the work
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('pa_pmkit_moscow')); s.l.items[0].name = 'Fake kept item'; localStorage.setItem('pa_pmkit_moscow', JSON.stringify(s)); });
  await p.goto(base + '/which-framework', { waitUntil: 'load' });
  await Promise.all([p.waitForNavigation(), p.click('#ps-open')]);
  await p.waitForTimeout(300);
  t('hand off: with work already there it asks on the page, and changes nothing yet', await p.locator('#pk-pick').isVisible() && /Fake kept item/.test(await p.evaluate(() => localStorage.getItem('pa_pmkit_moscow'))));
  await p.click('[data-pk="pick-keep"]');
  t('hand off: Keep the one I have keeps it', await p.locator('#pk-pick').count() === 0 && /Fake kept item/.test(await p.evaluate(() => localStorage.getItem('pa_pmkit_moscow'))) && await p.locator('[data-list="items"][data-i="0"][data-k="name"]').inputValue() === 'Fake kept item');
  await p.goto(base + '/which-framework', { waitUntil: 'load' });
  await Promise.all([p.waitForNavigation(), p.click('#ps-open')]);
  await p.click('[data-pk="pick-new"]'); await p.waitForTimeout(400);
  t('hand off: Start a new one replaces it with the answers', await p.inputValue('#pk-title') === 'Fake April release' && !/Fake kept item/.test(await p.evaluate(() => localStorage.getItem('pa_pmkit_moscow'))));
  t('selector: no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}
for (const scheme of ['light', 'dark']) for (const w of [390, 768, 820, 1280]) {
  const { ctx, p, errors } = await open('which-framework', { viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce' });
  await p.check('input[name="ps-q"][value="dropoff"]'); await p.check('input[name="ps-f"][value="why"]'); await p.waitForTimeout(150);
  const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth);
  t(`selector ${w} ${scheme}: no sideways scroll, no errors`, over <= 0 && errors.length === 0, 'over ' + over + ' ' + errors.join(' | '));
  if (process.env.SHOTS && (w === 390 || w === 1280)) await p.screenshot({ path: process.env.SHOTS + '/ps-' + scheme + '-' + w + '.png', fullPage: true });
  await ctx.close();
}

console.log('--- every toolkit at 390, 768, 820 and 1280, light and dark ---');
for (const scheme of ['light', 'dark']) for (const [id, file] of KITS) for (const w of [390, 768, 820, 1280]) {
  const { ctx, p, errors } = await open(file, { viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce' });
  await p.click('[data-pk="example"]'); await p.waitForTimeout(150);
  const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth);
  t(`${id} ${w} ${scheme}: no sideways scroll, no errors`, over <= 0 && errors.length === 0, 'over ' + over + ' ' + errors.join(' | '));
  await ctx.close();
}

await browser.close(); srv.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

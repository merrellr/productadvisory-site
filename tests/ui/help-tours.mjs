// Help's Tours list and Ask Compass on www.productadvisory.co, run in headless Chromium at 1280px and 390px.
//   Tours: with none taken every tour is listed and there is no Show all. Taken tours are hidden and counted on
//   Show all ("Show all (2 taken)"); a tour that changed since it was taken stays listed, marked New. Show all lists
//   them again marked Taken, and is off again the next time Help opens. With every tour taken Help says so.
//   Ask Compass: closes Help and opens the corner Compass (focus in its box) on most pages, and presses Learning's
//   Compass button on articles.
// It serves the repo itself and blocks every other host, so nothing is sent anywhere.
// Run:  node tests/ui/help-tours.mjs        (needs Playwright: npm install --no-save playwright@1 && npx playwright install chromium)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch (e) { console.log('Playwright is needed:  npm install --no-save playwright@1 && npx playwright install chromium'); process.exit(1); }

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0].split('#')[0]), f = path.join(root, u);
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  if (!u.endsWith('/') && fs.existsSync(f + '.html')) f += '.html';
  else if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((res) => server.listen(0, '127.0.0.1', res));
const base = 'http://127.0.0.1:' + server.address().port;

let pass = 0, fail = 0;
const t = (label, ok, extra) => { if (ok) { pass++; console.log('PASS  ' + label); } else { fail++; console.log('FAIL  ' + label + (extra ? '   [' + extra + ']' : '')); } };

const article = fs.readdirSync(path.join(root, 'insights')).find(f => f.endsWith('.html') && fs.readFileSync(path.join(root, 'insights', f), 'utf8').includes('post-body'));
const browser = await chromium.launch();

for (const [w, h] of [[1280, 900], [390, 844]]) {
  const at = (s) => w + 'px: ' + s;
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (rt) => rt.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/services');
  await page.waitForSelector('.help-btn', { state: 'attached' });

  const open = async () => {
    await page.evaluate(() => document.querySelector('.help-btn').click());
    await page.waitForSelector('.help-backdrop.open');
  };
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForSelector('.help-backdrop.open', { state: 'detached', timeout: 2000 }).catch(() => {}); };
  const listed = () => page.$$eval('.help-tours a', (l) => l.map((a) => ({ id: a.getAttribute('data-id'), tag: (a.querySelector('.help-new, .help-done') || {}).textContent || '' })));
  const taken = (list) => page.evaluate((l) => localStorage.setItem('pa-tours-taken', JSON.stringify(l)), list);

  // the tours Help can list here: every tour but this page's own
  const hereId = await page.evaluate(() => { const b = document.querySelector('[data-guide]'); return b ? b.getAttribute('data-tour') : ''; });
  const tours = (await page.$eval('.help-btn', (b) => JSON.parse(b.getAttribute('data-tours')))).filter((x) => x.id !== hereId);
  t(at('there are at least three other tours to test with'), tours.length >= 3, tours.length);
  const [a, b, c] = tours;

  await taken([]);
  await open();
  let l = await listed();
  t(at('with none taken, every tour is listed'), l.length === tours.length, l.length + ' of ' + tours.length);
  t(at('and there is no Show all'), await page.$eval('.help-all', (e) => e.hidden));
  await close();

  // a and b taken at their current version; c taken at an older one (its tour has changed since)
  await page.evaluate((cid) => {
    const btn = document.querySelector('.help-btn'), list = JSON.parse(btn.getAttribute('data-tours'));
    list.forEach((x) => { if (x.id === cid) x.v = 2; });
    btn.setAttribute('data-tours', JSON.stringify(list));
  }, c.id);
  await taken([a.id + '@' + a.v, b.id + '@' + b.v, c.id]);
  await open();
  l = await listed();
  t(at('taken tours are hidden'), !l.some((x) => x.id === a.id || x.id === b.id), l.map((x) => x.id).join(' '));
  t(at('a tour that changed since it was taken is still listed, marked New'), l.some((x) => x.id === c.id && x.tag === 'New'));
  t(at('Show all appears, counting the taken tours'), !(await page.$eval('.help-all', (e) => e.hidden)) && (await page.$eval('.help-all span', (e) => e.textContent)) === 'Show all (2 taken)',
    await page.$eval('.help-all span', (e) => e.textContent));
  t(at('Show all starts off'), !(await page.$eval('.help-all-cb', (e) => e.checked)));

  await page.click('.help-all');
  l = await listed();
  t(at('Show all lists every tour again'), l.length === tours.length, l.length + ' of ' + tours.length);
  t(at('the taken ones are marked Taken and can be started'), [a, b].every((x) => l.some((y) => y.id === x.id && /Taken/.test(y.tag))) &&
    await page.$$eval('.help-tours a', (as) => as.every((e) => !!e.getAttribute('href'))));
  t(at('the toggle is reachable from the keyboard'), await page.evaluate(() => { const cb = document.querySelector('.help-all-cb'); cb.focus(); return document.activeElement === cb; }));
  await close();

  await open();
  t(at('the next time Help opens, Show all is off again'), !(await page.$eval('.help-all-cb', (e) => e.checked)) && (await listed()).length === tours.length - 2);
  await close();

  await taken(tours.map((x) => x.id + '@9'));
  await open();
  t(at('with every tour taken, the list is empty and Help says so'), (await listed()).length === 0 && !(await page.$eval('.help-tours-done', (e) => e.hidden)));
  t(at('and Show all is there to take one again'), !(await page.$eval('.help-all', (e) => e.hidden)));

  // Ask Compass: the corner Compass
  t(at('Help has an Ask Compass button'), /Ask Compass/.test(await page.$eval('.help-compass', (e) => e.textContent)));
  await page.click('.help-compass');
  await page.waitForTimeout(150);
  t(at('Ask Compass closes Help and opens the corner Compass'), !(await page.$('.help-backdrop.open')) && !(await page.$eval('#cwPanel', (e) => e.hidden)));
  t(at('with the cursor in its question box'), await page.evaluate(() => document.activeElement && document.activeElement.id === 'cw-input'));
  t(at('no page errors'), errors.length === 0, errors.join(' | '));
  await ctx.close();
}

// on an article, Ask Compass presses Learning's Compass button (assets/js/compass-www.js)
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (rt) => rt.abort());
  const page = await ctx.newPage();
  await page.goto(base + '/insights/' + article);
  await page.waitForSelector('#paCompassFab', { state: 'attached' });
  await page.evaluate(() => { document.getElementById('paCompassFab').addEventListener('click', () => { window.__pressed = true; }); document.querySelector('.help-btn').click(); });
  await page.waitForSelector('.help-backdrop.open');
  await page.click('.help-compass');
  t('article: Ask Compass presses the article\u2019s Compass button', await page.evaluate(() => window.__pressed === true));
  await ctx.close();
}

await browser.close();
server.close();
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

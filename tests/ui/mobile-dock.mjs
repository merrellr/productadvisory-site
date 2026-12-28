// Mobile bottom bar and layout checks for www.productadvisory.co, run in headless Chromium at 390px (phone), 768px and
// 820px (tablet) and 1280px (desktop). It serves the repo itself, so it checks what a pull request would publish.
//   At 390px: the bar shows all six destinations (Home, Services, Toolkits, Insights, About, Contact) in one row, no
//   label is clipped or wraps, each is a real tap target, the current page is marked and styled, and the bar pads for
//   the phone's safe area. From 768px up the bar is hidden.
//   At every width: no horizontal overflow, no page errors, one vertical scroll bar (also with Help open), the header
//   has no search (Go to) trigger, the Make it yours button is unchanged, and the header buttons are evenly spaced.
// Screenshots of each page and width go to tests/ui/out/ for a pull request to attach.
// Run:  node tests/ui/mobile-dock.mjs        (needs Playwright: npm install --no-save playwright@1 && npx playwright install chromium)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch (e) { console.log('Playwright is needed:  npm install --no-save playwright@1 && npx playwright install chromium'); process.exit(1); }

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = path.join(root, 'tests', 'ui', 'out');
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.xml': 'application/xml', '.woff2': 'font/woff2', '.txt': 'text/plain', '.ico': 'image/x-icon' };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0].split('#')[0]), f = path.join(root, u);
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  // as GitHub Pages does: /insights is insights.html even though an insights/ folder exists
  if (!u.endsWith('/') && fs.existsSync(f + '.html')) f += '.html';
  else if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404, { 'content-type': 'text/html' }); return fs.createReadStream(path.join(root, '404.html')).pipe(r); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((res) => server.listen(0, '127.0.0.1', res));
const base = 'http://127.0.0.1:' + server.address().port;

const PAGES = ['/', '/services', '/toolkits', '/insights', '/about', '/contact', '/scorecard', '/books/playbook/essentials'];
const CURRENT = { '/': 'Home', '/services': 'Services', '/toolkits': 'Toolkits', '/insights': 'Insights', '/about': 'About', '/contact': 'Contact' };
const WIDTHS = [390, 768, 820, 1280];
const WANT = ['Home', 'Services', 'Toolkits', 'Insights', 'About', 'Contact'];
const MIY_ICON = '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"></path><circle cx="16" cy="6" r="2"></circle><circle cx="10" cy="12" r="2"></circle><circle cx="18" cy="18" r="2"></circle>';

let pass = 0, fail = 0;
const results = [];
const t = (scn, label, ok, extra) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS  ' : 'FAIL  ') + '[' + scn + '] ' + label + (ok || !extra ? '' : '   [' + extra + ']')); return ok; };

const browser = await chromium.launch();
for (const w of WIDTHS) {
  let widthOk = true;
  for (const pg of PAGES) {
    const scn = w + 'px ' + pg;
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : w < 1000 ? 1100 : 800 }, deviceScaleFactor: 1, hasTouch: w === 390 });
    // outside hosts (analytics, fonts, Firebase) are cut off so the run is the same offline and in CI
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED|ERR_INTERNET|ERR_NAME/.test(m.text())) errs.push(m.text()); });
    await page.goto(base + pg, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const r = await page.evaluate(({ MIY_ICON }) => {
      const de = document.documentElement, body = document.body, bar = document.querySelector('.pa-bnav');
      const shown = bar && getComputedStyle(bar).display !== 'none';
      const items = bar ? [...bar.querySelectorAll('.pa-bnav-item')] : [];
      const box = (el) => el.getBoundingClientRect();
      const bodyScrolls = /auto|scroll/.test(getComputedStyle(body).overflowY) && body.scrollHeight > body.clientHeight + 1;
      const miy = document.querySelector('header .prefs-btn');
      const tools = [...document.querySelectorAll('header .nav-tools > .icon-btn')].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
      const gaps = tools.slice(1).map((x, i) => Math.round(box(x).left - box(tools[i]).right));
      const cta = document.querySelector('header .nav-tools > .nav-cta'), last = tools[tools.length - 1];
      const ctaGap = cta && cta.getClientRects().length && last ? Math.round(box(cta).left - box(last).right) : null;
      const css = [...document.styleSheets].filter((s) => /pa-bottom-nav\.css/.test(s.href || '')).flatMap((s) => { try { return [...s.cssRules].map((c) => c.cssText); } catch (e) { return []; } }).join(' ');
      return {
        over: de.scrollWidth - de.clientWidth,
        bodyOver: body.scrollWidth - de.clientWidth,
        shown, labels: items.map((a) => a.querySelector('.pa-bnav-lbl').textContent),
        rows: new Set(items.map((a) => Math.round(box(a).top))).size,
        clipped: items.filter((a) => { const l = a.querySelector('.pa-bnav-lbl'); return l.scrollWidth > l.clientWidth + 0.5 || box(l).height > parseFloat(getComputedStyle(l).lineHeight || '16') * 1.4 + 1 || box(l).right > box(a).right + 0.5 || box(l).left < box(a).left - 0.5; }).map((a) => a.textContent),
        minTap: items.length ? Math.min(...items.map((a) => Math.min(box(a).height, box(a).width))) : 0,
        fits: bar ? box(bar).left >= 0 && Math.round(box(bar).right) <= de.clientWidth && Math.round(box(bar).bottom) <= innerHeight : false,
        current: items.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent),
        currentStyled: (() => { const c = items.find((a) => a.getAttribute('aria-current') === 'page'), o = items.find((a) => !a.getAttribute('aria-current')); return !c || !o || getComputedStyle(c).color !== getComputedStyle(o).color; })(),
        safe: /env\(safe-area-inset-bottom/.test(css), barLabel: bar && bar.getAttribute('aria-label'),
        bodyPad: shown ? parseFloat(getComputedStyle(body).paddingBottom) >= box(bar).height - 1 : true,
        bodyScrolls, goTo: !!document.querySelector('header [data-action="palette"]'),
        miy: !!miy && miy.getAttribute('aria-label') === 'Make it yours: change how this site looks' && miy.getAttribute('title') === 'Make it yours' && /preferences/.test(miy.getAttribute('href')) && miy.querySelector('svg').innerHTML === MIY_ICON,
        gaps, ctaGap, headerCurrent: [...document.querySelectorAll('header .nav-links a[aria-current="page"]')].map((a) => a.textContent.trim()), helpBtn: !!document.querySelector('header .help-btn') && document.querySelector('header .help-btn').getClientRects().length > 0,
      };
    }, { MIY_ICON });
    let ok = true;
    ok = t(scn, 'no horizontal overflow', r.over <= 0 && r.bodyOver <= 0, 'page ' + r.over + 'px, body ' + r.bodyOver + 'px') && ok;
    ok = t(scn, 'no page errors', !errs.length, errs.slice(0, 2).join(' | ')) && ok;
    ok = t(scn, 'one vertical scroll bar (the page, not the body as well)', !r.bodyScrolls) && ok;
    ok = t(scn, 'the header has no search (Go to) trigger', !r.goTo) && ok;
    ok = t(scn, 'the Make it yours button, label, tooltip and icon are unchanged', r.miy) && ok;
    // icon buttons sit 6px apart; Book a call keeps its own extra 6px. A removed button that left space behind breaks this.
    ok = t(scn, 'the header buttons are evenly spaced, with no leftover gap', (r.gaps.length === 0 || (Math.max(...r.gaps) - Math.min(...r.gaps) <= 1 && Math.max(...r.gaps) <= 12))
      && (r.ctaGap === null || r.ctaGap <= 2 * Math.max(6, ...r.gaps) + 1), 'icons ' + r.gaps.join(',') + ', before Book a call ' + r.ctaGap) && ok;
    if (w === 390) {
      ok = t(scn, 'the bottom bar shows', r.shown) && ok;
      ok = t(scn, 'it has the six destinations, in order', JSON.stringify(r.labels) === JSON.stringify(WANT), r.labels.join(',')) && ok;
      ok = t(scn, 'in a single row', r.rows === 1, String(r.rows)) && ok;
      ok = t(scn, 'no label is clipped or wraps', !r.clipped.length, r.clipped.join(',')) && ok;
      ok = t(scn, 'each item is at least a 44px tap target', r.minTap >= 44, String(Math.round(r.minTap))) && ok;
      ok = t(scn, 'the bar sits inside the screen', r.fits) && ok;
      ok = t(scn, 'it pads for the safe area at the bottom', r.safe) && ok;
      ok = t(scn, 'the page leaves room for it, so nothing hides behind it', r.bodyPad) && ok;
      ok = t(scn, 'its aria label has no hyphens or dashes', r.barLabel && !/[-\u2010-\u2015\u2212]/.test(r.barLabel), r.barLabel) && ok;
      ok = t(scn, 'the current page is marked and looks different', JSON.stringify(r.current) === JSON.stringify(CURRENT[pg] ? [CURRENT[pg]] : r.headerCurrent) && r.currentStyled, r.current.join(',') + ' vs header ' + r.headerCurrent.join(',')) && ok;
    } else {
      ok = t(scn, 'the bottom bar is hidden', !r.shown) && ok;
    }
    // Help open: the page behind stops scrolling, so the only scroll bar is the panel's
    const help = await page.$('header .help-btn');
    if (help && await help.isVisible()) {
      await help.click();
      await page.waitForSelector('.help-backdrop.open', { timeout: 3000 }).catch(() => {});
      const h = await page.evaluate(() => {
        const de = document.documentElement, panel = document.querySelector('.help-backdrop.open .help-body') || document.querySelector('.help-backdrop.open .help-panel');
        const scrollers = [de, document.body].filter((x) => getComputedStyle(x === de ? de : x).overflowY !== 'hidden' && x.scrollHeight > x.clientHeight + 1 && (x !== document.body || /auto|scroll/.test(getComputedStyle(x).overflowY)));
        return { open: !!panel, page: scrollers.length, bar: !!document.querySelector('.pa-bnav') && getComputedStyle(document.querySelector('.pa-bnav')).display !== 'none' && document.querySelector('.help-backdrop').getBoundingClientRect().height < innerHeight };
      });
      ok = t(scn, 'with Help open only the Help panel scrolls (one scroll bar)', h.open && h.page === 0, 'open ' + h.open + ', page scrollers ' + h.page) && ok;
      await page.keyboard.press('Escape');
    }
    await page.screenshot({ path: path.join(out, w + (pg === '/' ? '-home' : pg.replace(/\//g, '-')) + '.png') });
    if (!ok) widthOk = false;
    await ctx.close();
  }
  results.push(w + 'px: ' + (widthOk ? 'pass' : 'FAIL'));
}
await browser.close();
server.close();
console.log('\n== by viewport ==\n' + results.join('\n'));
console.log('\n' + pass + ' passed, ' + fail + ' failed   (screenshots in tests/ui/out)');
process.exit(fail ? 1 : 0);

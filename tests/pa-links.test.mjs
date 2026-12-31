// pa-links.js in a real browser: links decorated at click time, events sent, nothing typed is sent.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
const js = fs.readFileSync(process.argv[2] || new URL('../assets/js/pa-links.js', import.meta.url), 'utf8');
const b = await chromium.launch(); const p = await b.newPage(); let fail = 0;
const t = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : '  ' + JSON.stringify(x))); if (!ok) fail++; };
await p.route('https://www.productadvisory.co/**', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head>
<link rel="canonical" href="https://www.productadvisory.co/toolkits"></head><body>
<a id="cross" href="https://assessment.productadvisory.co/templates">Learning</a>
<a id="kept" href="https://guide.productadvisory.co/?src=site-toolkits">Guide</a>
<section data-asset="Datum Tile"><a id="datum" href="https://datum.productadvisory.co/">Datum</a></section>
<a id="same" href="/services">Services</a> <a id="ext" href="https://example.com/x">Ext</a>
<a id="csv" href="/assets/toolkits/rice-tracker.csv?x=1">CSV</a> <a id="dl" href="/files/x" download>DL</a>
<a id="book" href="/book">Book</a> <a id="blob" href="blob:https://www.productadvisory.co/abc" download="x.csv">Built</a> <a id="mail" href="mailto:hello@example.com">Mail</a>
<form id="f" data-inquiry="contact" onsubmit="event.preventDefault()"><input name="email" value="fake@example.com"><button>Send</button></form>
<form id="s" data-signup="datum" onsubmit="event.preventDefault()"><input name="pw" value="Secret123"><button>Go</button></form>
<script>window.dataLayer = []; window.__ev = []; window.PAEvent = (n, p) => __ev.push([n, p]);</script>
<script>${js}</script></body></html>` }));
await p.goto('https://www.productadvisory.co/toolkits');
const href = (id) => p.getAttribute('#' + id, 'href');
t('no link changes before it is used', (await href('cross')) === 'https://assessment.productadvisory.co/templates');
await p.click('#cross', { modifiers: ['Control'] }).catch(() => {}); await p.dispatchEvent('#cross', 'contextmenu');
const u = new URL(await href('cross'));
t('a cross site link gets src, host and asset', u.searchParams.get('src') === 'www' && u.searchParams.get('host') === 'www.productadvisory.co' && u.searchParams.get('asset') === 'toolkits', u.href);
await p.dispatchEvent('#kept', 'contextmenu'); const k = new URL(await href('kept'));
t('a src already on the link is kept', k.searchParams.get('src') === 'site-toolkits' && k.searchParams.get('host') === 'www.productadvisory.co', k.href);
await p.dispatchEvent('#datum', 'contextmenu');
t('data-asset names the asset', new URL(await href('datum')).searchParams.get('asset') === 'datum_tile');
for (const id of ['same', 'ext']) { await p.dispatchEvent('#' + id, 'contextmenu'); t(id + ' link is left alone', !/[?&]src=/.test(await href(id))); }
t('the canonical stays clean', (await p.getAttribute('link[rel=canonical]', 'href')) === 'https://www.productadvisory.co/toolkits');
await p.evaluate(() => { __ev.length = 0; dataLayer.length = 0; document.addEventListener('click', (e) => e.preventDefault()); });
for (const id of ['csv', 'dl', 'blob', 'book', 'mail']) await p.click('#' + id);
await p.evaluate(() => { f.requestSubmit(); s.requestSubmit(); });
const ev = await p.evaluate(() => __ev), dl = await p.evaluate(() => dataLayer.length);
const names = ev.map((e) => e[0]);
t('toolkit_download for a file and a download link', names.filter((n) => n === 'toolkit_download').length === 2 && ev[0][1].file === 'rice_tracker' && ev[0][1].type === 'csv', ev);
t('advisory_inquiry for /book, mailto and the contact form', names.filter((n) => n === 'advisory_inquiry').length === 3, names);
t('signup for a signup form', names.includes('signup'), names);
t('the dataLayer gets the same events', dl === ev.length, dl);
const all = JSON.stringify(ev);
t('no address or typed value is sent', !/example\.com|Secret123|fake@|hello@/.test(all), all);
await b.close(); console.log(fail ? fail + ' failed' : 'all passed'); process.exit(fail ? 1 : 0);

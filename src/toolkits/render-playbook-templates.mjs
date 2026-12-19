// Prints /playbook-templates (after python3 src/build.py) to assets/toolkits/playbook-templates.pdf: the ten templates
// from The Product Manager's Playbook, blank, to print and fill in by hand.
//   node src/toolkits/render-playbook-templates.mjs     (needs playwright; serves the site from a local port while it runs)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// PLAYWRIGHT=/path/to/playwright/index.js points at a global install
const pw0 = await import(process.env.PLAYWRIGHT || 'playwright');
const chromium = pw0.chromium ?? pw0.default?.chromium;

const root = process.env.SITE_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.extname(p)) p += '.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
const b = await chromium.launch({ args: ['--no-proxy-server'] });
const p = await b.newPage();
await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
await p.goto(`http://localhost:${port}/playbook-templates`, { waitUntil: 'load' });
await p.addStyleTag({ content: `
  .reveal { opacity: 1 !important; transform: none !important; translate: none !important; }
  .consent, .tool-links, .page-head .btn-row, .page-head .art, .pt-jump, .pt-saved, .tool-files, .sc-tips, .pt-foot .btn-row, footer.site, .ask { display: none !important; }
  .pt-tpl { break-before: page; }
  .pt-tpl .pt-head .muted { display: block !important; }
  .page-head { padding: 0 !important; } .page-head .wrap { display: block !important; } .page-head p { max-width: none !important; }` });
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: path.join(root, 'assets', 'toolkits', 'playbook-templates.pdf'), format: 'Letter', printBackground: true, margin: { top: '0.5in', bottom: '0.5in', left: '0.45in', right: '0.45in' } });
await b.close(); server.close();
console.log('Wrote assets/toolkits/playbook-templates.pdf');

"""Indexability and route checks for www.productadvisory.co, the repo side of docs/search_console_audit.md.
Every sitemap address is a real public page whose canonical is that address; robots.txt names this host's sitemap;
llms.txt exists and every www link in it resolves; the old Google Sites redirects land on real pages in one hop;
the header keeps the Make it yours button and no longer has the search (Go to) trigger; and every page carries the
six item mobile bottom bar with links to real pages.
Run:  python3 tests/indexability.test.py"""
import glob
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
HOST = open(os.path.join(ROOT, "CNAME")).read().strip()
SITE = f"https://{HOST}/"
passed = failed = 0


def t(label, ok, extra=""):
    global passed, failed
    if ok:
        passed += 1
        print("PASS  " + label)
    else:
        failed += 1
        print("FAIL  " + label + (f"   [{extra}]" if extra else ""))


def read(f):
    with open(os.path.join(ROOT, f), encoding="utf-8") as fh:
        return fh.read()


def file_for(url):
    """The file GitHub Pages serves for a www address, or None."""
    path = url[len(SITE):].split("#")[0].split("?")[0].strip("/")
    for f in ([path + ".html", path + "/index.html", path] if path else ["index.html"]):
        if os.path.isfile(os.path.join(ROOT, f)):
            return f
    return None


SKIP = ("src/", "tests/", "node_modules/", "apps-script/", ".git/")
pages = [f for f in sorted(glob.glob("**/*.html", root_dir=ROOT, recursive=True)) if not f.startswith(SKIP)]
noindex = lambda h: re.search(r'<meta name="robots" content="[^"]*noindex', h) is not None
canon = lambda h: (re.search(r'<link rel="canonical" href="([^"]+)"', h) or [None, ""])[1]

print("== sitemap addresses are public routes ==")
xml, robots = read("sitemap.xml"), read("robots.txt")
locs = re.findall(r"<loc>([^<]+)</loc>", xml)
t("the sitemap has entries, all on this host", locs and all(u.startswith(SITE) for u in locs), HOST)
missing = [u for u in locs if not file_for(u)]
t("every sitemap address is a page that exists", not missing, ", ".join(missing[:5]))
found = [(u, read(file_for(u))) for u in locs if file_for(u)]
t("no sitemap address says noindex", not [u for u, h in found if noindex(h)], ", ".join(u for u, h in found if noindex(h)))
wrong = [u for u, h in found if canon(h) != u]
t("each sitemap address is its own page's canonical (so Google's choice can match)", not wrong, ", ".join(wrong[:5]))
t("no address is listed twice", len(set(locs)) == len(locs))

print("== robots.txt and llms.txt ==")
t("robots.txt names this host's sitemap", f"Sitemap: {SITE}sitemap.xml" in robots)
t("robots.txt does not block the whole site", not re.search(r"^Disallow:\s*/\s*$", robots, re.M))
t("llms.txt exists and is not empty", os.path.isfile(os.path.join(ROOT, "llms.txt")) and len(read("llms.txt").strip()) > 200)
llinks = sorted(set(re.findall(re.escape(SITE) + r"[^\s)\"'<>]*", read("llms.txt"))))
dead = [u for u in llinks if not file_for(u)]
t("every www link in llms.txt resolves to a file", not dead, ", ".join(dead[:5]))
gated = [u for u in llinks if file_for(u) and file_for(u).endswith(".html") and noindex(read(file_for(u)))]
t("llms.txt lists no noindex page", not gated, ", ".join(gated))

print("== redirects (old Google Sites paths, in 404.html) ==")
m = re.search(r"var map = (\{.*?\});", read("404.html"), re.S)
rmap = dict(re.findall(r'"([^"]+)":\s*"([^"]*)"', m.group(1))) if m else {}
t("the redirect map was found", bool(rmap))
bad = [k for k, v in rmap.items() if not file_for(SITE + v)]
t("every redirect lands on a page that exists", not bad, ", ".join(bad))
chain = [k for k, v in rmap.items() if v.split("#")[0] in rmap and v.split("#")[0] != ""]
t("no redirect lands on another redirect (one hop only)", not chain, ", ".join(chain))
anchors = [k for k, v in rmap.items() if "#" in v and f'id="{v.split("#")[1]}"' not in read(file_for(SITE + v))]
t("a redirect to a section finds that section", not anchors, ", ".join(anchors))
t("no sitemap address is a redirect source", not [u for u in locs if u[len(SITE):].strip("/") in rmap and u != SITE])
stub = lambda k: f"{k}.html" if os.path.isfile(os.path.join(ROOT, f"{k}.html")) else None
nostub = [k for k in rmap if not stub(k)]
t("every old path has its own redirect page, so Google sees a redirect and not a Not found", not nostub, ", ".join(nostub))
wrongto = [k for k in rmap if stub(k) and f'<meta http-equiv="refresh" content="0; url=/{rmap[k]}">' not in read(stub(k))]
t("each redirect page sends at once to the same place as 404.html", not wrongto, ", ".join(wrongto))
t("each redirect page is noindex and names its new page as canonical", all(noindex(read(stub(k))) and canon(read(stub(k))) == SITE + rmap[k].split("#")[0] for k in rmap if stub(k)))

print("== header and mobile bar on every page ==")
built = [f for f in pages if '<header class="nav">' in read(f)]
t("the pages with the site header were found", len(built) > 20, str(len(built)))
t("no header has the search (Go to) trigger", not [f for f in built if 'data-action="palette"' in read(f).split("</header>")[0]])
MIY = re.compile(r'<a class="icon-btn prefs-btn" href="[^"]*preferences[^"]*" aria-label="Make it yours: change how this site looks" title="Make it yours"><svg[^>]*>'
                 r'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg></a>')
t("every header keeps the Make it yours button, label, tooltip and icon unchanged", all(MIY.search(read(f)) for f in built), ", ".join(f for f in built if not MIY.search(read(f)))[:200])
WANT = ["Home", "Services", "Toolkits", "Insights", "About", "Contact"]
nobar = []
for f in built:
    b = re.search(r'<nav class="pa-bnav" aria-label="([^"]+)">(.*?)</nav>', read(f), re.S)
    labels = re.findall(r'<span class="pa-bnav-lbl">([^<]+)</span>', b.group(2)) if b else []
    hrefs = re.findall(r'href="([^"]+)"', b.group(2)) if b else []
    if labels != WANT or len(hrefs) != 6 or not all(file_for(SITE + h.lstrip("/").replace("../", "")) or h in ("/", "./", "index.html") or file_for(SITE + os.path.normpath(os.path.join(os.path.dirname(f), h)).replace("\\", "/")) for h in hrefs):
        nobar.append(f)
t("every page has the bottom bar with the six destinations, in order, linking to real pages", not nobar, ", ".join(nobar[:5]))
cur = [f for f in ("index.html", "services.html", "toolkits.html", "insights.html", "about.html", "contact.html")
       if not re.search(r'aria-current="page"[^>]*>|<a class="pa-bnav-item"[^>]*aria-current="page"', read(f).split('class="pa-bnav"')[1])]
t("the six main pages mark their own bar item as the current page", not cur, ", ".join(cur))
DASH = re.compile(r"[\u2010-\u2015\u2212]|\w-\w|\s-\s")
lbls = set(re.findall(r'<nav class="pa-bnav" aria-label="([^"]+)"', read("index.html"))) | set(WANT)
t("bar labels and its aria label use no hyphens or dashes", not [w for w in lbls if DASH.search(w)])
css = read("assets/css/pa-bottom-nav.css")
t("the bar is hidden by default and shown only below 768px", re.search(r"^\.pa-bnav\s*\{[^}]*display:\s*none", css, re.M) and "@media (max-width: 767px)" in css and not re.search(r"@media[^{]*min-width", css))
t("the bar pads for the phone's safe area at the bottom", "env(safe-area-inset-bottom" in css)

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)

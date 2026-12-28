"""SEO and GEO checks for www.productadvisory.co: unique titles and descriptions, valid and honest JSON-LD, self
referencing canonicals, sitemap coverage with every lastmod and no private routes, words people see free of dashes,
and the links that tie this site to assessment.productadvisory.co and guide.productadvisory.co.
Run:  python3 tests/seo-geo.test.py"""
import glob
import html
import json
import os
import re
import sys
from collections import Counter
from datetime import date

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "src"))
from books import pages as book  # noqa: E402

SITE = "https://www.productadvisory.co/"
LEARN = "https://assessment.productadvisory.co/"
GUIDE = "https://guide.productadvisory.co/"
DASH = re.compile(r"[\u2010-\u2015\u2212]|\w-\w|\s-\s")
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
    return open(os.path.join(ROOT, f), encoding="utf-8").read()


def meta(h, attr, key):
    m = re.search(r'<meta %s="%s" content="([^"]*)"' % (attr, re.escape(key)), h)
    return html.unescape(m.group(1)) if m else None


SKIP = ("src/", "tests/", "node_modules/", "apps-script/", ".git/")
pages = []
for f in sorted(glob.glob("**/*.html", root_dir=ROOT, recursive=True)):
    if f.startswith(SKIP):
        continue
    h = read(f)
    body = re.sub(r"<head>.*?</head>", "", h, flags=re.S)
    body_noscript = re.sub(r"<script.*?</script>|<style.*?</style>", "", body, flags=re.S)
    lds = []
    for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        try:
            lds.append(json.loads(m))
        except ValueError as e:
            lds.append({"bad": str(e)})
    canon = (re.search(r'<link rel="canonical" href="([^"]+)"', h) or [None, ""])[1]
    pages.append({"f": f, "h": h, "body": body_noscript, "idx": 'name="robots" content="noindex' not in h, "canon": canon, "lds": lds,
                  "title": html.unescape((re.search(r"<title>([^<]*)</title>", h) or [None, ""])[1]), "desc": meta(h, "name", "description"),
                  "heads": [html.unescape(re.sub(r"<[^>]+>", "", x)).strip() for x in re.findall(r"<h[1-3]\b[^>]*>(.*?)</h[1-3]>", body_noscript, re.S)],
                  "arias": [html.unescape(x) for x in re.findall(r'aria-label="([^"]+)"', h)]})
idx = [p for p in pages if p["idx"]]
nodes = lambda p: [n for ld in p["lds"] for n in ld.get("@graph", [ld])]
by = {p["f"]: p for p in pages}
want = lambda f: SITE + ("" if f == "index.html" else f[:-5])

print("--- titles, descriptions, canonical and sharing tags ---")
titles = [p["title"] for p in idx]
t("titles are unique", len(set(titles)) == len(titles), "; ".join(x for x, n in Counter(titles).items() if n > 1))
t("titles are at most 70 characters", all(len(x) <= 70 for x in titles), "; ".join(x for x in titles if len(x) > 70))
t("the requested titles are present", all(any(p["title"] == x for p in idx) for x in [
    "Product Management Toolkits and Free Templates | Product Advisory", "Build Buy or Partner Decision Matrix | Product Advisory"]))
t("no title is reused on the Learning site (its home and tool titles)", not any(p["title"] in (
    "Seven Domain Product and AI Skill Assessment | Product Advisory", "AI PRD and Guardrail Builder | Product Advisory",
    "Clinical AI Risk and Governance Register | Product Advisory") for p in idx))
descs = [p["desc"] for p in idx]
t("every indexable page has a description of 50 to 160 characters", all(d and 50 <= len(d) <= 160 for d in descs), "; ".join(p["f"] for p in idx if not p["desc"] or not 50 <= len(p["desc"]) <= 160))
t("descriptions are unique", len(set(descs)) == len(descs), "; ".join(x for x, n in Counter(descs).items() if n > 1)[:300])
t("every indexable page has a self referencing canonical on the production origin", all(p["canon"] == want(p["f"]) for p in idx), "; ".join(p["f"] for p in idx if p["canon"] != want(p["f"])))
t("og:url matches the canonical", all(meta(p["h"], "property", "og:url") == p["canon"] for p in idx))
t("og:title matches the title, and og:description, og:image and og:type are set", all(meta(p["h"], "property", "og:title") == p["title"] and all(meta(p["h"], "property", k) for k in ("og:description", "og:image", "og:type", "og:site_name")) for p in idx))
t("Twitter cards carry the same title, the description and the image", all(meta(p["h"], "name", "twitter:card") == "summary_large_image" and meta(p["h"], "name", "twitter:title") == p["title"]
                                                                           and meta(p["h"], "name", "twitter:description") == p["desc"] and meta(p["h"], "name", "twitter:image") == meta(p["h"], "property", "og:image") for p in idx))
t("every sharing image exists", all(os.path.exists(os.path.join(ROOT, meta(p["h"], "property", "og:image")[len(SITE):])) for p in idx),
  "; ".join(p["f"] for p in idx if not os.path.exists(os.path.join(ROOT, meta(p["h"], "property", "og:image")[len(SITE):]))))

print("--- words people see use no hyphens or dashes ---")
bad = []
for p in idx:
    words = [p["title"], p["desc"], meta(p["h"], "property", "og:title"), meta(p["h"], "property", "og:description"), meta(p["h"], "name", "twitter:description"),
             meta(p["h"], "property", "og:image:alt")] + p["heads"] + p["arias"] + [n["name"] for n in nodes(p) if n.get("@type") == "Question" for n in [n]]
    words += [q["name"] for n in nodes(p) if n.get("@type") == "FAQPage" for q in n["mainEntity"]]
    bad += [f'{p["f"]}: {w}' for w in words if w and DASH.search(w)]
t("titles, descriptions, sharing tags, headings, aria labels and FAQ questions", not bad, " | ".join(bad[:6]))

print("--- JSON-LD ---")
t("every block parses", all("bad" not in ld for p in pages for ld in p["lds"]), "; ".join(p["f"] for p in pages if any("bad" in ld for ld in p["lds"])))
t("every block names schema.org", all(ld.get("@context") == "https://schema.org" for p in pages for ld in p["lds"]))
t("every indexable page has JSON-LD", all(p["lds"] for p in idx), "; ".join(p["f"] for p in idx if not p["lds"]))
t("no invented ratings or reviews", not any(re.search(r'"(aggregateRating|review|ratingValue|reviewCount)"', json.dumps(ld)) for p in pages for ld in p["lds"]))
home = nodes(by["index.html"])
t("the home page has the Organization and a WebSite", any(n.get("@id") == SITE + "#org" and n.get("@type") in ("Organization", "ProfessionalService") for n in home) and any(n.get("@type") == "WebSite" and n.get("@id") == SITE + "#website" for n in home))
t("the WebSite names the Learning and Guide sites as part of the ecosystem", {n.get("url") for n in home if n.get("@type") == "WebSite"} >= {SITE, LEARN, GUIDE}
  and all(n.get("publisher") == {"@id": SITE + "#org"} for n in home if n.get("@type") == "WebSite"))
apps = [(p["f"], n) for p in idx for n in nodes(p) if n.get("@type") in ("WebApplication", "SoftwareApplication") and p["f"] != "toolkits.html"]
t("every interactive tool page is an application", {f for f, _ in apps} >= {"scorecard.html", "ai-use-cases.html", "build-buy-partner.html", "impact-score.html", "ai-readiness.html", "playbook-templates.html"})
t("applications are BusinessApplication with a free offer at price \"0\" USD", all(n.get("applicationCategory") == "BusinessApplication" and n.get("offers", {}).get("price") == "0" and n["offers"].get("priceCurrency") == "USD" for _, n in apps))
arts = [(p, n) for p in idx for n in nodes(p) if n.get("@type") in ("Article", "TechArticle", "BlogPosting", "Chapter")]
t("every article and book chapter names Robert Merrell as author", arts and all(n.get("author", {}).get("name") == "Robert Merrell" for _, n in arts))
t("and shows a date on the page that matches its JSON-LD", all(f'<time datetime="{n.get("dateModified") or n.get("datePublished")}">' in p["body"] or f'<time datetime="{n.get("datePublished")}">' in p["body"] for p, n in arts),
  "; ".join(p["f"] for p, n in arts if f'<time datetime="{n.get("dateModified") or n.get("datePublished")}">' not in p["body"] and f'<time datetime="{n.get("datePublished")}">' not in p["body"]))
t("book chapters show the author and Last reviewed", all("By <a" in p["body"] and "Last reviewed <time" in p["body"] for p, n in arts if n["@type"] == "Chapter"))
t("no date is in the future", all((n.get("dateModified") or "") <= date.today().isoformat() for p in pages for n in nodes(p)))
faq_ok = all(html.unescape(q["name"]) in html.unescape(p["body"]) for p in pages for n in nodes(p) if n.get("@type") == "FAQPage" for q in n["mainEntity"])
t("FAQPage appears only where every question is visible on the page", faq_ok)

print("--- context and links across the three properties ---")
tk = by["toolkits.html"]["h"]
t("Toolkits links to the companion playbooks on Learning", all(f'href="{LEARN}{s}"' in tk for s in ("when-agile-stops-being-agile", "turning-ai-doubt-into-ai-strategy", "healthcare-and-regulated-ai-governance-starter-kit")))
t("Toolkits links to the AI Plugin Packs and the downloadable prompts", all(f'href="{LEARN}{s}"' in tk for s in ("ai-prd-and-guardrail-builder", "executive-portfolio-health-and-roi-pack", "templates")))
t("Toolkits links to the skill check and to Guided LMS", f'href="{LEARN}"' in tk and f'href="{GUIDE}"' in tk)
chapters = [e for e in book.pages() if e["kind"] == "chapter"]
t("every book chapter links to its matching live tools, packs or prompts", all("Put this chapter to work" in read(f"books/playbook/{e['slug']}.html") for e in chapters))
www_tools = {"/scorecard", "/impact-score", "/build-buy-partner", "/ai-readiness", "/ai-use-cases", "/playbook-templates"}
links = {v[1] for v in book._T.values()}
t("each of those links is a real www page or a Learning catalog page", all(l in www_tools or l.startswith(LEARN) for l in links) and all(os.path.exists(os.path.join(ROOT, l[1:] + ".html")) for l in links if l in www_tools))
t("every chapter in the map is a real chapter", set(book.TOOLS_FOR) <= {e["slug"] for e in chapters} and set(book.TOOLS_FOR) >= {e["slug"] for e in chapters})

print("--- sitemap, robots.txt and llms.txt ---")
xml, robots, llms = read("sitemap.xml"), read("robots.txt"), read("llms.txt")
rows = re.findall(r"<url><loc>([^<]+)</loc>(?:<lastmod>([^<]+)</lastmod>)?</url>", xml)
t("every sitemap entry has a lastmod in year month day form", rows and all(re.fullmatch(r"\d{4}-\d{2}-\d{2}", d or "") and d <= date.today().isoformat() for _, d in rows))
t("the sitemap lists exactly the indexable pages", sorted(u for u, _ in rows) == sorted(p["canon"] for p in idx), str(set(u for u, _ in rows) ^ set(p["canon"] for p in idx)))
t("no private, admin or noindex route is listed", not any(not p["idx"] and want(p["f"]) in {u for u, _ in rows} for p in pages) and not any(re.search(r"/(src|apps-script|admin)/", u) for u, _ in rows))
t("robots.txt points at its own sitemap", f"Sitemap: {SITE}sitemap.xml" in robots)
t("robots.txt does not block public assets", not re.search(r"^Disallow:\s*/(assets|books|insights|images)?/?\s*$", robots, re.M))
t("llms.txt points at the Learning and Guide sites", LEARN in llms and GUIDE in llms and f"{LEARN}llms.txt" in llms)

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)

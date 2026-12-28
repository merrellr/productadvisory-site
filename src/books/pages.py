"""The Product Manager's Playbook on the site: a landing page, one page per chapter, and The Essentials on one page,
built from src/books/playbook.json (src/books/make_book.py writes it from the book's Markdown)."""
import json
import os
import re
from html import escape

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DATA = json.load(open(os.path.join(HERE, "playbook.json")))

NOTES_JS = '<script src="assets/js/notes.js" defer></script>\n<script src="assets/js/compass-www.js" defer></script>\n'   # highlights, notes and tags (assets/js/notes.js)
TITLE = "The Product Manager's Playbook"
SUBTITLE = "Second Edition: Building Products in the Age of AI"
AUTHOR = "Robert Merrell"
LANDING = "books/product-managers-playbook"   # its chapters live in books/playbook/ (a page and a folder can't share a name)
DIR = "books/playbook"
ASSETS = "assets/books/playbook"
PDF = f"{ASSETS}/the-product-managers-playbook-second-edition.pdf"
ESS_PDF = f"{ASSETS}/the-product-managers-playbook-essentials.pdf"
PDF_PAGES = 219
EPUB = f"{ASSETS}/the-product-managers-playbook-second-edition.epub"      # e-books: src/books/make_epubs.py
ESS_EPUB = f"{ASSETS}/the-product-managers-playbook-essentials.epub"
ESSAYS = "assets/insights/product-plus-essays.epub"
GUIDE = "books/read-on-your-e-reader"
BLURB = ("A practical guide to product management in the age of AI: finding problems worth solving, strategy, the numbers, "
         "teams, trust, customers and growth, with AI inside every chapter. Eighteen chapters, 49 figures, ten templates "
         "and a checklist for every chapter. Free to read online or download.")


def start():
    return url(pages()[0])


def pages():
    return [e for e in DATA["chapters"] if e["kind"] != "part"]


def chapters():
    return [e for e in DATA["chapters"] if e["kind"] == "chapter"]


START = None  # set below



def chapter_body(e):
    """A chapter's text, as on its page (also what src/books/make_book_audio.py reads aloud)."""
    return e["html"].replace('role="doc-endnotes">\n<hr />', 'role="doc-endnotes">\n<h2>Notes</h2>')


def essentials_body():
    """The Essentials' text, as on its page (also what src/books/make_book_audio.py reads aloud)."""
    by_num = {c["num"]: c for c in chapters()}
    out = []
    for b in DATA["essentials"]:
        if b["kind"] == "part":
            out.append(f'<p class="ess-part">Part {b["num"]}: {escape(b["title"])}</p>')
            continue
        num = b["title"].split(".")[0]
        more = by_num.get(int(num)) if num.isdigit() else None
        link = f'<p class="ess-more"><a href="{url(more)}">Read the full chapter →</a></p>' if more else ""
        out.append(f'<section class="ess-sec"><h2 id="{b["id"]}">{escape(b["title"])}</h2>{b["html"]}{link}</section>')
    return "".join(out)

def part_of(entry):
    part = None
    for e in DATA["chapters"]:
        if e["kind"] == "part":
            part = e
        if e is entry:
            return part if entry["kind"] == "chapter" else None


def url(e):
    return f"/{DIR}/{e['slug']}"


def label(e):
    return f"Chapter {e['num']}" if e["kind"] == "chapter" else ("Appendix" if e["kind"] == "appendix" else "Front matter")


def minutes(n):
    return max(1, round(n / 230))


def size(path):
    p = os.path.join(ROOT, path)
    return f"{os.path.getsize(p) / 1e6:.1f} MB" if os.path.exists(p) else ""


DL = ('<svg class="dl-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>')


def download_buttons(cls="btn", epub=True):
    return (f'<a class="{cls}" href="{PDF}" download>{DL}Download the PDF <small>{size(PDF)}</small></a>'
            + (f'<a class="{cls}" href="{EPUB}" download title="For Kindle, Kobo, Apple Books and other e-readers">{DL}E-book (EPUB) <small>{size(EPUB)}</small></a>' if epub and size(EPUB) else ""))


def ess_download(cls="btn ghost", epub=True):
    return (f'<a class="{cls}" href="{ESS_PDF}" download>{DL}Essentials PDF <small>{size(ESS_PDF)}</small></a>'
            + (f'<a class="{cls}" href="{ESS_EPUB}" download title="For Kindle, Kobo, Apple Books and other e-readers">{DL}Essentials e-book <small>{size(ESS_EPUB)}</small></a>' if epub and size(ESS_EPUB) else ""))


def how_link(text="Reading on a Kindle, Kobo or iPad? Here's how"):
    return f'<a class="ereader-how" href="/{GUIDE}">{text} →</a>'


def toc_list(current=None, numbered=True):
    """The whole book, grouped by part; the page you're on is marked."""
    out, open_ol = [], False
    for e in DATA["chapters"]:
        if e["kind"] == "part":
            if open_ol:
                out.append("</ol>")
            out.append(f'<h3>Part {e["num"]}: {escape(e["title"])}</h3><ol>')
            open_ol = True
            continue
        if e["kind"] == "appendix" and open_ol:
            out.append("</ol><ol>")
        if not open_ol:
            out.append("<ol>")
            open_ol = True
        cur = ' aria-current="page"' if e is current else ""
        num = f'<span class="bt-n">{e["num"]}</span>' if e["kind"] == "chapter" and numbered else '<span class="bt-n"></span>'
        out.append(f'<li><a href="{url(e)}"{cur}>{num}<span>{escape(e["title"])}</span></a></li>')
    out.append("</ol>")
    return "".join(out)


def book_ld(ORG, SITE):
    return {"@type": "Book", "@id": SITE + LANDING + "#book", "name": TITLE, "alternativeHeadline": SUBTITLE,
            "author": {"@type": "Person", "@id": SITE + "about#robert-merrell", "name": AUTHOR, "url": "https://portfolio.productadvisory.co/"}, "publisher": ORG, "bookEdition": "Second edition",
            "inLanguage": "en", "isAccessibleForFree": True, "url": SITE + LANDING, "image": f"{SITE}{ASSETS}/cover-og.jpg",
            "numberOfPages": PDF_PAGES, "description": BLURB,
            "workExample": [{"@type": "Book", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf", "url": SITE + PDF}],
            "hasPart": [{"@type": "Chapter", "name": e["title"], "position": e["num"], "url": SITE + url(e)[1:]} for e in chapters()]}


def rail(current, sections, back=(f"/{LANDING}", "← The Playbook")):
    toc = "".join(f'<li><a href="#{s["id"]}">{escape(s["title"])}</a></li>' for s in sections)
    return (f'<aside class="post-rail book-rail" aria-label="About this book"><div class="post-rail-in">'
            f'<a class="link-back" href="{back[0]}">{back[1]}</a>'
            f'<details class="book-toc-m"><summary>Contents</summary><nav class="book-toc" aria-label="Book contents (menu)">{toc_list(current)}</nav></details>'
            + (f'<nav class="post-toc" aria-label="On this page"><h2>On this page</h2><ol>{toc}</ol></nav>' if toc else "")
            + f'<nav class="book-toc book-toc-w" aria-label="Book contents"><h2>The book</h2>{toc_list(current)}</nav>'
            f'<div class="book-rail-dl"><a href="{PDF}" download>{DL}PDF, {size(PDF)}</a><a href="{EPUB}" download>{DL}E-book, {size(EPUB)}</a><a href="/{DIR}/essentials">The Essentials</a><a href="/{GUIDE}">On a Kindle, Kobo or iPad</a></div>'
            '</div></aside>')


def landing(page, write, ld, ORG, SITE, cta_band):
    ess = [e for e in DATA["essentials"] if e["kind"] == "section"]
    words = sum(e["words"] for e in pages())
    first = pages()[0]
    contents = []
    for e in DATA["chapters"]:
        if e["kind"] == "part":
            contents.append(f'<div class="bk-part"><span>Part {e["num"]}</span><b>{escape(e["title"])}</b></div>')
        else:
            n = f'<span class="bk-n">{e["num"]}</span>' if e["kind"] == "chapter" else '<span class="bk-n"></span>'
            contents.append(f'<a class="bk-ch" href="{url(e)}">{n}<span class="bk-t">{escape(e["title"])}</span>'
                            f'<small>{minutes(e["words"])} min</small></a>')
    from books import audiobook
    audio_line = (' Free audio edition too: <a href="#listen">listen to the book</a>.' if audiobook.totals()[0] and audiobook.TOOLS else " Audio edition coming soon.")
    body = f'''<section class="book-hero">
  <div class="wrap">
    <div class="book-cover"><img src="{ASSETS}/cover.webp" alt="Cover: {TITLE}, second edition, by {AUTHOR}" width="720" height="1080" fetchpriority="high"></div>
    <div class="book-intro">
      <a class="link-back" href="insights.html">← Insights</a>
      <div class="eyebrow">Free book · Second edition</div>
      <h1>{TITLE}</h1>
      <p class="book-sub">{SUBTITLE}</p>
      <p>{BLURB}</p>
      <ul class="book-stats"><li><b>18</b> chapters</li><li><b>49</b> figures</li><li><b>10</b> templates</li><li><b>{words // 1000}k</b> words</li></ul>
      <div class="btn-row"><a class="btn" href="{url(first)}">Read online</a>{download_buttons("btn ghost")}</div>
      <p class="book-by">By {AUTHOR}, Product Advisory. The e-book works on Kindle, Kobo, Apple Books and other e-readers.{audio_line}</p>
      <p class="book-by">{how_link()}</p>
      <p class="book-tpl"><a href="/playbook-templates"><b>Use the 10 templates</b> Fill them in online, or download them for Word or as a PDF →</a></p>
    </div>
  </div>
</section>
{audiobook.listen_section()}
<section class="band">
  <div class="wrap">
    <div class="ess-card reveal">
      <img src="{ASSETS}/cover-essentials.webp" alt="Cover: The Essentials" width="720" height="1080" loading="lazy">
      <div>
        <div class="eyebrow">The short version</div>
        <h2>The Essentials</h2>
        <p>Every chapter's big idea, key points, one figure, the checklist and one thing to try this week. The whole book in about {minutes(sum(len(re.sub(r"<[^>]+>", " ", e["html"]).split()) for e in ess))} minutes: read it before the book to see the map, or after it as a refresher.</p>
        <div class="btn-row"><a class="btn" href="/{DIR}/essentials">Read The Essentials</a>{ess_download()}</div>
      </div>
    </div>
  </div>
</section>
<section>
  <div class="wrap">
    <div class="section-head reveal"><h2>Contents</h2><p>Every chapter follows Brindlepath, a fictional healthcare software company, and ends with common mistakes, something to try, how AI changes the work, and a checklist.</p></div>
    <div class="bk-contents">{"".join(contents)}</div>
  </div>
</section>
{cta_band("Want help putting the playbook to work?", "We help product teams turn these ideas into a strategy, a roadmap and a rhythm that fits how you actually work.")}'''
    write(f"{LANDING}.html", page(f"{LANDING}.html", f"{TITLE} (free book)", BLURB, body,
          extra_head=ld(book_ld(ORG, SITE), crumbs=[("Insights", "insights"), (TITLE, LANDING)]),
          image=f"{ASSETS}/cover-og.jpg", nav="insights.html", og_type="book"))


# The appendix's templates, to fill in on the site (/playbook-templates, on the Toolkits page).
TEMPLATES_ASIDE = ('<aside class="post-foot book-foot book-tpl-foot"><p><b>Fill these in online.</b> All ten templates are on the Toolkits page: '
                   'type into them, copy them into your own docs, print them, or download them as a Word file or a PDF. Free, no sign-up.</p>'
                   '<div class="btn-row"><a class="btn sm" href="/playbook-templates">Open the Playbook Templates</a></div></aside>')


REVIEWED = ("2026-12-28", "December 28, 2026")   # when the online chapters were last reviewed (shown on each page)
_L = "https://assessment.productadvisory.co/"
# Each chapter's live tools, AI Plugin Packs and downloadable prompts, across productadvisory.co and Product Advisory
# Learning. (label, href, what it does). Only pages that exist: see tests/seo-geo.test.py.
_T = {"scorecard": ("Feature Prioritization Scorecard", "/scorecard", "weighted scoring and RICE side by side"),
      "impact": ("Organizational Impact Score", "/impact-score", "rate initiatives against your KPIs"),
      "bbp": ("Build Buy or Partner Decision Matrix", "/build-buy-partner", "score the three options on ten criteria"),
      "ready": ("AI Readiness Checklist", "/ai-readiness", "24 statements and your next three moves"),
      "usecases": ("AI Use Case Prioritization", "/ai-use-cases", "find the first AI pilot to run"),
      "templates": ("Playbook Templates", "/playbook-templates", "the ten templates from this book"),
      "check": ("Seven domain skill check", _L, "free, scores you across seven product and AI domains"),
      "ost": ("Opportunity Solution Tree", _L + "opportunity-solution-tree", "free template on Product Advisory Learning"),
      "roi": ("Initiative ROI Scorecard", _L + "initiative-roi-scorecard", "free template on Product Advisory Learning"),
      "health": ("Portfolio Health Check", _L + "portfolio-health-check", "free template on Product Advisory Learning"),
      "roipack": ("Executive Portfolio Health and ROI Pack", _L + "executive-portfolio-health-and-roi-pack", "AI Plugin Pack with ready commands"),
      "prd": ("AI PRD and Guardrail Builder", _L + "ai-prd-and-guardrail-builder", "AI Plugin Pack: PRD, risks, evals and fallbacks"),
      "kit": ("Healthcare and Regulated AI Governance Starter Kit", _L + "healthcare-and-regulated-ai-governance-starter-kit", "register, vendor checklist and escalation flow"),
      "guardrails": ("AI Evaluation and Guardrails Kit", _L + "ai-guardrails-kit", "define good and test real cases before launch"),
      "feedback": ("Clinical and Customer Feedback Intelligence", _L + "clinical-and-customer-feedback-intelligence", "AI Plugin Pack for masked feedback"),
      "metrics": ("Product Growth Metrics Cheat Sheet", _L + "product-growth-metrics-cheat-sheet", "free template on Product Advisory Learning"),
      "loops": ("AI Driven Growth Loops Canvas", _L + "ai-driven-growth-loops-canvas", "free template on Product Advisory Learning"),
      "first90": ("First 90 Days Plan", _L + "first-90-days-plan", "free template on Product Advisory Learning"),
      "interview": ("Executive Product Interview Prep Kit", _L + "executive-product-interview-prep-kit", "free template on Product Advisory Learning"),
      "agile": ("When Agile Stops Being Agile", _L + "when-agile-stops-being-agile", "free playbook on Product Advisory Learning"),
      "doubt": ("Turning AI Doubt into AI Strategy", _L + "turning-ai-doubt-into-ai-strategy", "free playbook on Product Advisory Learning"),
      "oversight": ("AI User Flow and Human Oversight Map", _L + "ai-user-flow-and-human-oversight-map", "free template on Product Advisory Learning"),
      "evals": ("Prompt and Eval Sheet", _L + "prompt-and-eval-sheet", "free template on Product Advisory Learning")}
TOOLS_FOR = {
    "the-product-leaders-job-now": ["check", "first90", "doubt"],
    "finding-problems-worth-solving": ["ost", "feedback", "templates"],
    "discovery-and-validation-from-interviews-to-mvp": ["ost", "feedback", "templates"],
    "vision-strategy-and-positioning": ["impact", "templates", "check"],
    "prioritization-and-outcome-roadmaps": ["scorecard", "roi", "impact"],
    "the-numbers-pl-unit-economics-and-pricing": ["roi", "impact", "templates"],
    "managing-a-product-portfolio": ["health", "roipack", "impact"],
    "building-and-leading-the-product-team": ["check", "first90", "interview"],
    "from-requirements-to-release-with-engineering-and-design": ["templates", "prd", "agile"],
    "data-analytics-and-evidence-based-decisions": ["metrics", "scorecard", "evals"],
    "trust-by-design-security-privacy-and-compliance": ["kit", "guardrails", "oversight"],
    "designing-with-empathy": ["oversight", "feedback", "ost"],
    "go-to-market-and-launch": ["templates", "metrics", "bbp"],
    "customer-success-and-retention": ["metrics", "loops", "feedback"],
    "partnerships-and-ecosystems": ["bbp", "impact", "templates"],
    "scaling-the-product-and-the-company": ["impact", "health", "agile"],
    "building-ai-products-and-leading-with-ai-agents": ["prd", "usecases", "ready", "guardrails"],
    "the-integrated-playbook": ["check", "templates", "roipack"],
}


def tools_aside(slug):
    """The chapter's matching live tools, packs and prompts, as a plain list of links (empty for front matter)."""
    keys = TOOLS_FOR.get(slug)
    if not keys:
        return ""
    ext = lambda h: ' target="_blank" rel="noopener"' if h.startswith("http") else ""
    items = "".join(f'<li><a href="{_T[k][1]}"{ext(_T[k][1])}>{_T[k][0]}</a>, {_T[k][2]}</li>' for k in keys)
    return (f'<aside class="post-foot book-tools" aria-labelledby="tools-{slug}"><h2 id="tools-{slug}">Put this chapter to work</h2>'
            f'<ul class="check">{items}</ul></aside>')


def chapter_page(e, page, write, ld, ORG, SITE):
    ps = pages()
    i = ps.index(e)
    prev, nxt = (ps[i - 1] if i else None), (ps[i + 1] if i + 1 < len(ps) else None)
    part = part_of(e)
    eyebrow = f'{label(e)}' + (f' · Part {part["num"]}: {escape(part["title"])}' if part else "")
    epi = f'<blockquote class="epigraph">{e["epigraph"]}</blockquote>' if e["epigraph"] else ""
    from books import audiobook
    html, player, fmts = audiobook.player_for(e, chapter_body(e))
    pager = '<nav class="book-pager" aria-label="Chapters">' + \
        (f'<a class="prev" href="{url(prev)}"><small>← Previous</small><b>{escape(prev["title"])}</b></a>' if prev else '<span></span>') + \
        (f'<a class="next" href="{url(nxt)}"><small>Next →</small><b>{escape(nxt["title"])}</b></a>' if nxt else
         f'<a class="next" href="/{DIR}/essentials"><small>Next →</small><b>The Essentials</b></a>') + '</nav>'
    name = f"{label(e)}. {e['title']}" if e["kind"] == "chapter" else e["title"]
    node = {"@type": "Chapter", "name": e["title"], "url": SITE + url(e)[1:], "isPartOf": {"@id": SITE + LANDING + "#book"}, "author": {"@type": "Person", "@id": SITE + "about#robert-merrell", "name": AUTHOR, "url": "https://portfolio.productadvisory.co/"},
            "dateModified": REVIEWED[0], "publisher": ORG}
    if e["num"]:
        node["position"] = e["num"]
    body = f'''<article class="post book-page">
 <div class="post-grid">
  {rail(e, e["sections"])}
  <div class="post-main">
  <header class="post-head">
    <div class="wrap narrow">
      <div class="eyebrow">{eyebrow}</div>
      <h1>{escape(e["title"])}</h1>
      {epi}
      <p class="byline">By <a href="/about">{AUTHOR}</a> · Last reviewed <time datetime="{REVIEWED[0]}">{REVIEWED[1]}</time> · <a href="/{LANDING}">{TITLE}</a> · {minutes(e["words"])} min read</p>
      {fmts}
    </div>
  </header>
  <div class="wrap narrow" id="read">
    {player}
    <div class="prose post-body">
{html}
    </div>
    {pager}
    {TEMPLATES_ASIDE if e["kind"] == "appendix" else ""}
    {tools_aside(e["slug"])}
    <aside class="post-foot book-foot">
      <p><b>Read it your way.</b> Download the whole book as a PDF or an e-book for your Kindle, Kobo or iPad, or read The Essentials: every chapter on a page or two. {how_link("How to send it to your e-reader")}</p>
      <div class="btn-row">{download_buttons("btn sm")}<a class="btn sm ghost" href="/{DIR}/essentials">The Essentials</a></div>
    </aside>
  </div>
  </div>
 </div>
</article>'''
    desc = f"{name}, from {TITLE}: {SUBTITLE}. Free to read online."
    write(f"{DIR}/{e['slug']}.html", page(f"{DIR}/{e['slug']}.html", f"{e['title']} | {TITLE}" if len(e["title"]) < 40 else e["title"], desc, body,
          extra_head=NOTES_JS + ld(node, crumbs=[("Insights", "insights"), (TITLE, LANDING), (e["title"], f"{DIR}/{e['slug']}")]),
          image=f"{ASSETS}/cover-og.jpg", nav="insights.html", og_type="article"))


def essentials_page(page, write, ld, ORG, SITE):
    secs = [{"id": b["id"], "title": b["title"]} for b in DATA["essentials"] if b["kind"] != "part"]
    from books import audiobook
    html, player, fmts = audiobook.player_for(None, essentials_body())
    body = f'''<article class="post book-page">
 <div class="post-grid">
  {rail(None, secs)}
  <div class="post-main">
  <header class="post-head">
    <div class="wrap narrow">
      <div class="eyebrow">The short version</div>
      <h1>The Essentials</h1>
      <p class="dek">{TITLE}, chapter by chapter: the big idea, key points, one figure, the checklist and one thing to try this week.</p>
      <div class="btn-row">{ess_download("btn sm")}<a class="btn sm ghost" href="{START}">The full book</a></div>
      <p class="byline" style="margin-top:10px">{how_link()}</p>
      {fmts}
    </div>
  </header>
  <div class="wrap narrow" id="read">
    {player}
    <div class="prose post-body">
{html}
    </div>
    <aside class="post-foot book-foot">
      <p><b>Want the whole story?</b> The full book explains each idea in depth, with worked examples, common mistakes, templates and sources.</p>
      <div class="btn-row"><a class="btn sm" href="{url(pages()[0])}">Read the book online</a>{download_buttons("btn sm ghost")}</div>
    </aside>
  </div>
  </div>
 </div>
</article>'''
    write(f"{DIR}/essentials.html", page(f"{DIR}/essentials.html", f"The Essentials | {TITLE}",
          f"{TITLE} in brief: every chapter's big idea, key points, checklist and one thing to try this week. Free online and as a PDF.", body,
          extra_head=NOTES_JS + ld({"@type": "Book", "name": f"{TITLE}: The Essentials", "author": {"@type": "Person", "@id": SITE + "about#robert-merrell", "name": AUTHOR, "url": "https://portfolio.productadvisory.co/"}, "publisher": ORG,
                         "isAccessibleForFree": True, "url": SITE + DIR + "/essentials", "isBasedOn": {"@id": SITE + LANDING + "#book"}},
                        crumbs=[("Insights", "insights"), (TITLE, LANDING), ("The Essentials", f"{DIR}/essentials")]),
          image=f"{ASSETS}/cover-essentials-og.jpg", nav="insights.html", og_type="book"))


def promo():
    """The Books block on the Insights page."""
    return f'''<aside class="books-promo reveal" aria-label="Free book" data-ask="{TITLE}: free book" data-kind="Book" data-keywords="book ebook pdf playbook essentials guide download free">
      <a class="bp-covers" href="/{LANDING}" tabindex="-1" aria-hidden="true"><img src="{ASSETS}/cover.webp" alt="Cover of {TITLE}" width="720" height="1080" loading="lazy"><img src="{ASSETS}/cover-essentials.webp" alt="Cover of {TITLE}: The Essentials" width="720" height="1080" loading="lazy"></a>
      <div class="bp-text">
        <div class="eyebrow">New · Free book</div>
        <h2><a href="/{LANDING}">{TITLE}</a></h2>
        <p>{SUBTITLE}. Eighteen chapters on building and leading products, with AI inside every one. Read it online, listen to it, download it, or start with The Essentials.</p>
        <div class="btn-row"><a class="btn sm" href="{START}">Read online</a><a class="btn sm ghost" href="/{LANDING}#listen">Listen</a><a class="btn sm ghost" href="/{DIR}/essentials">The Essentials</a></div>
        <p class="bp-dl"><span>Download:</span> <a href="{PDF}" download>PDF <small>{size(PDF)}</small></a> · <a href="{EPUB}" download>E-book <small>{size(EPUB)}</small></a> · <a href="{ESS_PDF}" download>Essentials PDF <small>{size(ESS_PDF)}</small></a> · <a href="{ESS_EPUB}" download>Essentials e-book <small>{size(ESS_EPUB)}</small></a> · <a href="/{GUIDE}">Kindle, Kobo or iPad?</a></p>
      </div>
    </aside>'''


def guide(page, write, ld, ORG, SITE, articles):
    """How to read the e-books on a Kindle, Kobo, iPad or phone, and every e-book in one list."""
    def row(href, title, sub):
        return (f'<li><a href="{href}" download>{DL}<span><b>{escape(title)}</b><small>{escape(sub)} · EPUB, {size(href)}</small></span></a></li>' if size(href) else "")
    arts = "".join(row(f"assets/insights/{a['slug']}/{a['slug']}.epub", a["title"], a["topic"]) for a in articles)
    body = f'''<section class="ereader">
  <div class="wrap narrow">
    <a class="link-back" href="insights.html">← Insights</a>
    <div class="eyebrow">Free e-books</div>
    <h1>Read on your Kindle, Kobo or iPad</h1>
    <p class="dek">Every Product+ article and <i>{TITLE}</i> come as e-books (EPUB files). The text fits your screen, and your reader's own fonts, sizes and night mode all work.</p>
    <div class="seg er-pick" role="radiogroup" aria-label="Show the steps for" data-er-pick>
      <button type="button" role="radio" aria-checked="true" data-device="all">All</button>
      <button type="button" role="radio" aria-checked="false" data-device="kindle">Kindle</button>
      <button type="button" role="radio" aria-checked="false" data-device="apple">Apple</button>
      <button type="button" role="radio" aria-checked="false" data-device="kobo">Kobo</button>
      <button type="button" role="radio" aria-checked="false" data-device="android">Android</button>
    </div>
    <div class="er-steps" id="er-steps" aria-live="polite">
      <section data-device="apple"><h2>iPad, iPhone or Mac</h2><ol><li>Tap <b>Download</b> on the e-book you want.</li><li>Open the file and choose <b>Books</b> (on iPhone and iPad, from the Share button).</li><li>It's in your library, on every Apple device you use.</li></ol></section>
      <section data-device="kindle"><h2>Kindle</h2><ol><li>Download the e-book.</li><li>Send it with Amazon's <b>Send to Kindle</b>: drag it onto <a href="https://www.amazon.com/sendtokindle" target="_blank" rel="noopener">amazon.com/sendtokindle</a>, share it to the Kindle app on your phone, or email it to your Kindle's address.</li><li>Amazon converts it, and it appears on your Kindle and in the Kindle app.</li></ol><p class="small">Emailing it? Add your own address to the approved list in your Amazon account first (Manage your content and devices, then Preferences, then Personal document settings).</p></section>
      <section data-device="kobo"><h2>Kobo</h2><ol><li>Download the e-book on your computer.</li><li>Connect your Kobo by USB and drag the file onto it, or save it to your Dropbox or Google Drive if you've linked one to your Kobo.</li><li>Eject the Kobo; the book is in your library.</li></ol></section>
      <section data-device="android"><h2>Android and others</h2><ol><li>Download the e-book.</li><li>Open it in Google Play Books (choose <b>Upload files</b>) or any e-book app.</li></ol><p class="small">Prefer a fixed page you can print? Every book is also a PDF.</p></section>
    </div>
    <h2 id="all">Every e-book</h2>
    <ul class="er-list">
      {row(EPUB, TITLE, "The full book, second edition")}
      {row(ESS_EPUB, "The Essentials", "The book in brief")}
      {row(ESSAYS, "Product+ Essays", "Every Product+ article in one book")}
    </ul>
    <h3>Each article on its own</h3>
    <ul class="er-list compact">{arts}</ul>
  </div>
</section>'''
    write(f"{GUIDE}.html", page(f"{GUIDE}.html", "Read on your Kindle, Kobo or iPad",
          "Free e-books of every Product+ article and The Product Manager's Playbook, with how to read them on a Kindle, Kobo, iPad or phone.", body,
          extra_head=ld({"@type": "WebPage", "name": "Read on your Kindle, Kobo or iPad", "url": SITE + GUIDE, "publisher": ORG},
                        crumbs=[("Insights", "insights"), ("Read on your e-reader", GUIDE)]),
          image=f"{ASSETS}/cover-og.jpg", nav="insights.html"))


def build(page, write, ld, ORG, SITE, cta_band, articles=(), tools=None, xml_escape=None):
    from books import audiobook
    audiobook.TOOLS.clear()
    audiobook.TOOLS.update(tools or {})
    if xml_escape:
        audiobook.feeds(xml_escape)
    landing(page, write, ld, ORG, SITE, cta_band)
    guide(page, write, ld, ORG, SITE, articles)
    for e in pages():
        chapter_page(e, page, write, ld, ORG, SITE)
    essentials_page(page, write, ld, ORG, SITE)


def sitemap_paths():
    return [LANDING] + [url(e)[1:] for e in pages()] + [f"{DIR}/essentials", GUIDE]


def llms_lines(SITE):
    return "\n".join([f"- [{TITLE}]({SITE}{LANDING}): {SUBTITLE}. A free book, online and as a PDF ({SITE}{PDF}).",
                      f"- [The Essentials]({SITE}{DIR}/essentials): the book in brief, every chapter's big idea, key points and checklist (PDF: {SITE}{ESS_PDF}).",
                      f"- [Read on your Kindle, Kobo or iPad]({SITE}{GUIDE}): free e-books (EPUB) of the book, The Essentials and every Product+ article ({SITE}{ESSAYS})."]
                     + [f"  - [{label(e)}: {e['title']}]({SITE}{url(e)[1:]})" for e in pages()])


START = start()

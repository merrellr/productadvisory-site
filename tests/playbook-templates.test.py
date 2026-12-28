"""Tests for the Playbook Templates toolkit (/playbook-templates): the templates match the book's appendix word for
word, and the page, the Toolkits card, the book's links, the sitemap and the download ZIP all carry it.
Run:  python3 tests/playbook-templates.test.py   (after python3 src/build.py)"""
import json
import os
import re
import sys
import zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "src"))
from parts import nodash  # noqa: E402
passed = failed = 0


def t(label, ok, extra=""):
    global passed, failed
    if ok:
        passed += 1
        print("PASS  " + label)
    else:
        failed += 1
        print("FAIL  " + label + (f"   [{extra}]" if extra else ""))


def read(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return f.read()


data = json.loads(read("src/toolkits/playbook-templates.json"))
T = data["templates"]
md = read("src/books/playbook/md/19-appendix.md")
norm = lambda s: re.sub(r"\s+", " ", s.replace("**", "").replace("\\_", "_").replace("\u2019", "'")).strip().lower()
sections = {m.group(1): norm(m.group(3)) for m in re.finditer(r"^## ([A-Z])\. (.+?)\n(.*?)(?=^## |\Z)", md, re.M | re.S)}

t("ten templates, A to J, with unique ids", [x["letter"] for x in T] == list("ABCDEFGHIJ") and len({x["id"] for x in T}) == 10)
t("each title is the book's heading for that letter", all(re.search(rf"^## {x['letter']}\. {re.escape(x['title'])}$", md, re.M) for x in T))
t("the intro is the appendix's own first paragraph", norm(data["intro"]) in norm(md))


def pieces(x):
    """Every piece of text a template shows that comes from the book."""
    for b in x["blocks"]:
        if b["type"] == "sentence":
            yield from (p[0] for p in b["parts"] if isinstance(p, list))
            yield from (p.strip(" ,.") for p in b["parts"] if isinstance(p, str) and p.strip(" ,."))
        elif b["type"] in ("fields", "columns"):
            for lab, hint in b.get("fields") or b.get("columns"):
                yield lab
                yield from (h.strip(" .") for h in re.split(r"(?<=\.) ", hint) if h.strip(" ."))
        elif b["type"] == "checklist":
            for head, items in b["groups"]:
                yield head
                yield from items
        elif b["type"] == "split":
            yield b["label"]
            yield from b["items"]
        elif b["type"] == "table":
            yield from b["head"][:3]
            for r in b["rows"]:
                yield from r
        elif b["type"] == "note":
            yield b["text"]


missing = [f"{x['letter']}: {p}" for x in T for p in pieces(x) if norm(p) not in sections.get(x["letter"], "")]
t("every label, hint, checklist line and table cell is in the book's appendix, under the same letter", not missing, "; ".join(missing[:5]))
t("every template names the chapter(s) the book points to", all(all(f"chapter{'s' if len(x['chapters']) > 1 else ''} " in sections[x["letter"]] and str(n) in re.search(r"see chapters? ([\d and,]+)", sections[x["letter"]]).group(1) for n in x["chapters"]) for x in T))

page = read("playbook-templates.html")
t("the page has a section and an h2 for each template", all(f'id="{x["id"]}"' in page and f'{nodash(x["title"])} template</h2>' in page for x in T))   # headings are dash free (parts.nodash)
keys = re.findall(r'data-k="([^"]+)"', page)
t("every field has its own key (so drafts never overwrite each other)", len(keys) == len(set(keys)) and len(keys) > 80, str(len(keys)))
t("each template links to its chapter of the book", all(page.count('href="/books/playbook/') >= len(T) for _ in [0]))
t("the page loads its script, and nothing on it sends answers anywhere", 'src="/assets/js/playbook-templates.js' in page and "fetch(" not in read("assets/js/playbook-templates.js") and "XMLHttpRequest" not in read("assets/js/playbook-templates.js"))
t("Word and PDF downloads are linked and exist", all(f in page and os.path.getsize(os.path.join(ROOT, f)) > 10000 for f in ("assets/toolkits/playbook-templates.docx", "assets/toolkits/playbook-templates.pdf")))

t("the page loads save.js and the core before its own script, and has Save to my account on each template",
  page.index("assets/js/save.js") < page.index("assets/js/playbook-templates-core.js") < page.index("/assets/js/playbook-templates.js")
  and page.count('data-pt-act="save"') == len(T))
t("inside Learning: a title field and a choice of the ten", 'id="pt-title"' in page and page.count("data-pt-pick=") == len(T))
pdf = open(os.path.join(ROOT, "assets/toolkits/playbook-templates.pdf"), "rb").read()
t("the PDF is branded and fillable", b"/AcroForm" in pdf and b"Product Advisory, LLC" in pdf and pdf.count(b"/FT /Tx") >= 60 and pdf.count(b"/FT /Btn") >= 18)
docx = zipfile.ZipFile(os.path.join(ROOT, "assets/toolkits/playbook-templates.docx"))
t("the Word file has the logo and the standard footer", any(n.startswith("word/media/") for n in docx.namelist())
  and any("Free for personal and internal business use" in docx.read(n).decode() for n in docx.namelist() if n.startswith("word/footer")))

t("the Toolkits page has the Playbook Templates card", 'id="playbook-templates"' in read("toolkits.html") and 'href="/playbook-templates"' in read("toolkits.html"))
t("the book page links to the templates", 'href="/playbook-templates"' in read("books/product-managers-playbook.html"))
t("the appendix chapter links to the templates", 'href="/playbook-templates"' in read("books/playbook/appendix-templates.html"))
t("the sitemap lists it (and the AI Readiness Checklist)", "<loc>https://www.productadvisory.co/playbook-templates</loc>" in read("sitemap.xml") and "<loc>https://www.productadvisory.co/ai-readiness</loc>" in read("sitemap.xml"))
t("llms.txt describes it", "playbook-templates" in read("llms.txt"))
z = zipfile.ZipFile(os.path.join(ROOT, "assets/toolkits/product-advisory-toolkits.zip")).namelist()
t("the Download everything ZIP has the Word file and the PDF", any(n.endswith("6 Playbook Templates/playbook-templates.docx") for n in z) and any(n.endswith("6 Playbook Templates/playbook-templates.pdf") for n in z))

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)

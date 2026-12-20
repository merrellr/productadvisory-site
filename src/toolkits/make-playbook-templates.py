"""Writes assets/toolkits/playbook-templates.docx: the ten templates from The Product Manager's Playbook as a Word document
to fill in (it opens in Google Docs too), from src/toolkits/playbook-templates.json, the same data as /playbook-templates.

    python3 src/toolkits/make-playbook-templates.py        (needs python-docx: pip install python-docx)

Branded like the PDF (src/toolkits/make-playbook-templates-pdf.py) and the other Product Advisory downloads: the logo
(src/toolkits/brand/), navy headings, boxes outlined in cyan to type in, and the standard footer."""
import datetime
import re
import json
import os

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_BREAK, WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor, Cm

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
NAVY, GREY, CYAN = RGBColor(0x1A, 0x45, 0x84), RGBColor(0x5F, 0x6A, 0x7A), RGBColor(0x09, 0x6C, 0x90)
INK = RGBColor(0x3E, 0x55, 0x73)
CYAN_HEX, CARD_HEX, FIELD_HEX = "35C2E8", "E4EDF9", "EAF7FC"
BRAND = os.path.join(ROOT, "src", "toolkits", "brand")
FOOT = "Product Advisory  |  productadvisory.co  |  Free for personal and internal business use. Not for resale."
VERSION = "Version 1.0  |  December 2026"
SITE = "https://www.productadvisory.co/"
BOOK = "The Product Manager's Playbook"

data = json.load(open(os.path.join(ROOT, "src", "toolkits", "playbook-templates.json")))
def chapter_titles():
    """Chapter number -> title, from the book's Markdown (each chapter file starts with '# <title>')."""
    out, md = {}, os.path.join(ROOT, "src", "books", "playbook", "md")
    for n in range(1, 19):
        with open(os.path.join(md, f"{n:02d}.md")) as f:
            out[n] = re.search(r"^#\s*Chapter \d+\.\s*(.+)$", f.read(), re.M).group(1).strip()
    return out


TITLES = chapter_titles()

doc = Document()
st = doc.styles["Normal"]
st.font.name, st.font.size = "Arial", Pt(10.5)
st.font.color.rgb = INK
for name, size in (("Title", 26), ("Heading 1", 17)):
    hs = doc.styles[name]
    hs.font.name, hs.font.size, hs.font.bold, hs.font.color.rgb = "Arial", Pt(size), True, NAVY
    rpr = hs.element.get_or_add_rPr()
    for tag in ("w:rFonts",):
        f = rpr.find(qn(tag))
        if f is not None:
            for a in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
                f.attrib.pop(qn(a), None)
            f.set(qn("w:ascii"), "Arial"), f.set(qn("w:hAnsi"), "Arial")
    ppr = hs.element.get_or_add_pPr()
    for bd in ppr.findall(qn("w:pBdr")):     # the default Title has a blue rule under it: ours is the cyan one
        ppr.remove(bd)


def cyan_rule(p):
    """A short cyan rule under a paragraph, like the one under the logo on the PDF."""
    ppr = p._p.get_or_add_pPr()
    bd = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    b.set(qn("w:val"), "single"), b.set(qn("w:sz"), "18"), b.set(qn("w:space"), "4"), b.set(qn("w:color"), CYAN_HEX)
    bd.append(b)
    ppr.append(bd)
    p.paragraph_format.right_indent = Cm(15.5)


for s in doc.sections:
    s.left_margin = s.right_margin = Cm(2)
    s.top_margin, s.bottom_margin = Cm(1.4), Cm(1.6)
    s.header_distance, s.footer_distance = Cm(0.8), Cm(0.8)
    s.different_first_page_header_footer = True
    # every page but the cover: the logo, with the document's name on the right
    hp = s.header.paragraphs[0]
    hp.add_run().add_picture(os.path.join(BRAND, "logo-head.png"), width=Cm(4.2))
    r = hp.add_run("\t\tPlaybook Templates")   # the Header style's right tab
    r.font.size, r.font.color.rgb = Pt(8), INK
    for ft in (s.footer, s.first_page_footer):
        p = ft.paragraphs[0]
        r = p.add_run(FOOT + "  |  " + VERSION)
        r.font.size, r.font.color.rgb = Pt(7), INK

# fixed document properties, so the same data always gives the same file
cp = doc.core_properties
cp.author, cp.title, cp.subject = "Product Advisory", "Playbook Templates", f"The ten templates from {BOOK}"
cp.created = cp.modified = datetime.datetime(2026, 1, 1)
cp.last_modified_by, cp.revision = "Product Advisory", 1


def shade(cell, fill=CARD_HEX):
    tc = cell._tc.get_or_add_tcPr()
    sh = OxmlElement("w:shd")
    sh.set(qn("w:val"), "clear"), sh.set(qn("w:color"), "auto"), sh.set(qn("w:fill"), fill)
    tc.append(sh)


def run(p, text, bold=False, italic=False, color=None, size=None):
    r = p.add_run(text)
    r.bold, r.italic = bold, italic
    if color:
        r.font.color.rgb = color
    if size:
        r.font.size = Pt(size)
    return r


def borders(t, color=CYAN_HEX):
    """Thin borders in the brand cyan, like the fields on the PDF."""
    tpr = t._tbl.tblPr
    bd = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{side}")
        e.set(qn("w:val"), "single"), e.set(qn("w:sz"), "6"), e.set(qn("w:space"), "0"), e.set(qn("w:color"), color)
        bd.append(e)
    tpr.append(bd)


def table(rows, cols, widths):
    t = doc.add_table(rows=rows, cols=cols)
    t.style = "Table Grid"
    borders(t)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for row in t.rows:
        for i, w in enumerate(widths):
            row.cells[i].width = Cm(w)
    return t


def space(cell, lines=2):
    """An empty cell tall enough to write in, shaded like a field on the PDF."""
    shade(cell, FIELD_HEX)
    p = cell.paragraphs[0]
    for _ in range(lines - 1):
        p.add_run().add_break()


# title page: the logo with its tagline, a cyan rule, the title
p = doc.add_paragraph()
p.add_run().add_picture(os.path.join(BRAND, "logo-cover.png"), width=Cm(6))
cyan_rule(p)
h = doc.add_heading("Playbook Templates", 0)
h.paragraph_format.space_before = Pt(14)
p = doc.add_paragraph()
run(p, f"The ten templates from {BOOK}, Second Edition, by Robert Merrell.", size=12)
p = doc.add_paragraph()
run(p, data["intro"], italic=True, color=GREY)
p = doc.add_paragraph()
run(p, "Fill them in online: ", bold=True)
run(p, SITE + "playbook-templates")
p = doc.add_paragraph()
run(p, "Read the book, free: ", bold=True)
run(p, SITE + "books/product-managers-playbook")
doc.add_paragraph()
for t in data["templates"]:
    p = doc.add_paragraph(style="List Bullet")
    run(p, f'{t["letter"]}. {t["title"]}', bold=True)
    run(p, f'  ({", ".join("Chapter " + str(n) for n in t["chapters"])})', color=GREY)

for t in data["templates"]:
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    h = doc.add_heading(f'{t["letter"]}. {t["title"]}', 1)
    h.paragraph_format.space_before = Pt(16)
    p = doc.add_paragraph()
    run(p, t["use"], italic=True, color=GREY)
    for b in t["blocks"]:
        if b["type"] == "sentence":
            p = doc.add_paragraph()
            p.paragraph_format.line_spacing = 1.6
            for part in b["parts"]:
                if isinstance(part, list):
                    run(p, f"[{part[0]}]", bold=True, color=CYAN)
                else:
                    run(p, part)
        elif b["type"] == "fields":
            tb = table(len(b["fields"]), 2, [6, 11])
            for i, (lab, hint) in enumerate(b["fields"]):
                c = tb.rows[i].cells[0]
                shade(c)
                run(c.paragraphs[0], (f"{i + 1}. " if b.get("numbered") else "") + lab, bold=True)
                run(c.add_paragraph(), hint, color=GREY, size=9)
                space(tb.rows[i].cells[1], 3)
        elif b["type"] == "checklist":
            for head, items in b["groups"]:
                p = doc.add_paragraph()
                p.paragraph_format.space_before = Pt(8)
                run(p, head, bold=True, color=NAVY)
                for it in items:
                    p = doc.add_paragraph()
                    p.paragraph_format.space_after = Pt(2)
                    p.paragraph_format.left_indent = Cm(0.4)
                    run(p, "☐  ", size=12)
                    run(p, it)
        elif b["type"] == "columns":
            tb = table(2, len(b["columns"]), [17 / len(b["columns"])] * len(b["columns"]))
            for i, (lab, hint) in enumerate(b["columns"]):
                c = tb.rows[0].cells[i]
                shade(c)
                run(c.paragraphs[0], lab, bold=True)
                run(c.add_paragraph(), hint, color=GREY, size=9)
                space(tb.rows[1].cells[i], 10)
        elif b["type"] == "split":
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(10)
            run(p, b["label"], bold=True)
            tb = table(len(b["items"]) + 1, 2, [12, 5])
            for i, it in enumerate(b["items"]):
                tb.rows[i].cells[0].text = it
                tb.rows[i].cells[1].text = "%"
                tb.rows[i].cells[1].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT
                shade(tb.rows[i].cells[1], FIELD_HEX)
            run(tb.rows[-1].cells[0].paragraphs[0], "Total", bold=True)
            run(tb.rows[-1].cells[1].paragraphs[0], "100 %", bold=True)
        elif b["type"] == "table":
            tb = table(len(b["rows"]) + 1, len(b["head"]), [3.2, 6.3, 2.5, 5])
            for i, hd in enumerate(b["head"]):
                shade(tb.rows[0].cells[i])
                run(tb.rows[0].cells[i].paragraphs[0], hd, bold=True)
            for r, row in enumerate(b["rows"], 1):
                for i, v in enumerate(row):
                    tb.rows[r].cells[i].text = v
                space(tb.rows[r].cells[3], 2)
        elif b["type"] == "note":
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(8)
            run(p, b["text"], bold=True)
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    run(p, "From the book: ", color=GREY, size=9)
    run(p, " and ".join(f"Chapter {n}: {TITLES[n]}" for n in t["chapters"]) + ". Free at productadvisory.co/books/product-managers-playbook", color=GREY, size=9)

out = os.path.join(ROOT, "assets", "toolkits", "playbook-templates.docx")
doc.save(out)
print("Wrote assets/toolkits/playbook-templates.docx")

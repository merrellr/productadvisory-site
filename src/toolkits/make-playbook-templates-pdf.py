"""Writes assets/toolkits/playbook-templates.pdf: the ten templates from The Product Manager's Playbook as one fillable,
branded PDF, in the same style as the other Product Advisory downloads (the Build, Buy, or Partner matrix): landscape
Letter, the logo and a cyan rule on every page, fields outlined in cyan to type into, and the standard footer.
From src/toolkits/playbook-templates.json, the same data as /playbook-templates and the Word file.

    python3 src/toolkits/make-playbook-templates-pdf.py        (needs reportlab: pip install reportlab)

The logos are in src/toolkits/brand/ (taken from the Build, Buy, or Partner matrix PDF)."""
import json
import os
import re

from reportlab.lib.colors import Color, HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
BRAND = os.path.join(ROOT, "src", "toolkits", "brand")
OUT = os.path.join(ROOT, "assets", "toolkits", "playbook-templates.pdf")
W, H = landscape(letter)            # 792 x 612
M = 40                               # side margin
NAVY, CYAN, INK, MUTED = HexColor("#1A4584"), HexColor("#35C2E8"), HexColor("#3E5573"), HexColor("#6B7A90")
LINE, CARD, FIELD, CALLOUT = HexColor("#D7DEE8"), HexColor("#E4EDF9"), HexColor("#EAF7FC"), HexColor("#F4F8FD")
BOOK = "The Product Manager's Playbook"
DOC = "Playbook Templates"
VERSION = "Version 1.0  |  December 2026"
FOOT = "Product Advisory  |  productadvisory.co  |  Free for personal and internal business use. Not for resale."

data = json.load(open(os.path.join(ROOT, "src", "toolkits", "playbook-templates.json")))
TPL = data["templates"]


def chapter_titles():
    """Chapter number -> title, from the book's Markdown (the '# Chapter N. <title>' line)."""
    out, md = {}, os.path.join(ROOT, "src", "books", "playbook", "md")
    for n in range(1, 19):
        with open(os.path.join(md, f"{n:02d}.md")) as f:
            out[n] = re.search(r"^#\s*Chapter \d+\.\s*(.+)$", f.read(), re.M).group(1).strip()
    return out


TITLES = chapter_titles()
PAGES = 1 + len(TPL)


def style(size, color=INK, bold=False, leading=None):
    return ParagraphStyle("s", fontName="Helvetica-Bold" if bold else "Helvetica", fontSize=size, leading=leading or size * 1.3,
                          textColor=color, alignment=TA_LEFT)


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def para(c, text, x, y_top, w, st):
    """Draws a paragraph with its top at y_top; returns the y of its bottom."""
    p = Paragraph(text, st)
    _, h = p.wrap(w, 1000)
    p.drawOn(c, x, y_top - h)
    return y_top - h


class Doc:
    def __init__(self):
        self.c = canvas.Canvas(OUT, pagesize=(W, H), invariant=1)
        self.c.setTitle(DOC)
        self.c.setAuthor("Product Advisory, LLC")
        self.c.setCreator("Product Advisory, LLC")
        self.c.setSubject(f"The ten templates from {BOOK}, free and fillable")
        self.c.setKeywords("product management, templates, product strategy, roadmap, business case, AI")
        self.page = 0
        self.n = 0                     # field names: unique in the whole file

    def name(self, tid):
        self.n += 1
        return f"{tid}_{self.n}"

    # ---------------------------------------------------------------- the frame every page shares
    def footer(self):
        c = self.c
        c.setStrokeColor(LINE)
        c.setLineWidth(.6)
        c.line(M, 46, W - M, 46)
        c.setFont("Helvetica", 7)
        c.setFillColor(INK)
        c.drawString(M, 34, FOOT)
        c.drawRightString(W - M, 34, f"{VERSION}  |  Page {self.page} of {PAGES}")

    def header(self):
        c = self.c
        c.drawImage(ImageReader(os.path.join(BRAND, "logo-head.png")), M, H - 62, width=130, height=130 * 179 / 1152, mask="auto")
        c.setFillColor(CYAN)
        c.rect(M, H - 72, 31, 3, stroke=0, fill=1)
        c.setFont("Helvetica", 8)
        c.setFillColor(INK)
        c.drawRightString(W - M, H - 46, DOC)

    def new_page(self):
        if self.page:
            self.c.showPage()
        self.page += 1

    # ---------------------------------------------------------------- pieces
    def box(self, tid, x, y, w, h, tooltip, multiline=True, max_len=0):
        """A text field outlined in cyan; (x, y) is its bottom left."""
        self.c.acroForm.textfield(name=self.name(tid), tooltip=tooltip, x=x, y=y, width=w, height=h,
                                  borderColor=CYAN, fillColor=FIELD, textColor=HexColor("#0B1F3A"), borderWidth=.8,
                                  fontName="Helvetica", fontSize=0 if multiline else 9, maxlen=max_len,
                                  fieldFlags="multiline" if multiline else "")

    def check(self, tid, x, y, tooltip):
        self.c.acroForm.checkbox(name=self.name(tid), tooltip=tooltip, x=x, y=y, size=11, buttonStyle="check",
                                 borderColor=CYAN, fillColor=FIELD, textColor=NAVY, borderWidth=.8)

    def callout(self, title, text, y=64, h=None):
        c = self.c
        st = style(8.5, INK)
        p = Paragraph(text, st)
        _, ph = p.wrap(W - 2 * M - 36, 500)
        h = h or ph + 34
        c.setFillColor(CALLOUT)
        c.roundRect(M, y, W - 2 * M, h, 8, stroke=0, fill=1)
        c.setFillColor(CYAN)
        c.rect(M, y, 4, h, stroke=0, fill=1)
        c.setFillColor(NAVY)
        c.setFont("Helvetica-Bold", 8)
        c.drawString(M + 18, y + h - 16, title.upper())
        p.drawOn(c, M + 18, y + h - 22 - ph)
        return y + h

    @staticmethod
    def label_para(w, lab, hint="", num=""):
        t = f'<font name="Helvetica-Bold" color="#1A4584">{esc(num + lab)}</font>'
        if hint:
            t += f'&nbsp;&nbsp;<font color="#6B7A90">{esc(hint)}</font>'
        p = Paragraph(t, style(8, INK, leading=10))
        return p, p.wrap(w, 1000)[1]

    def cells(self, tid, items, x0, top, width, bottom, cols):
        """Labelled boxes in a grid; every box in a row starts at the same height, under the row's tallest label."""
        rows = -(-len(items) // cols)
        gx, gy = 16, 10
        cw = (width - gx * (cols - 1)) / cols
        rh = (top - bottom - gy * (rows - 1)) / rows
        for r in range(rows):
            row = items[r * cols:(r + 1) * cols]
            y = top - r * (rh + gy)
            paras = [self.label_para(cw, *it[1:]) for it in row]
            lh = max(h for _, h in paras) + 4
            for col, ((p, h), it) in enumerate(zip(paras, row)):
                x = x0 + col * (cw + gx)
                p.drawOn(self.c, x, y - h)
                self.box(tid, x, y - rh, cw, rh - lh, it[0])

    def letter(self, x, y, s, size=26):
        c = self.c
        c.setFillColor(NAVY)
        c.roundRect(x, y, size, size, 5, stroke=0, fill=1)
        c.setFillColor(HexColor("#FFFFFF"))
        c.setFont("Helvetica-Bold", size * .52)
        c.drawCentredString(x + size / 2, y + size * .31, s)

    # ---------------------------------------------------------------- the cover
    def cover(self):
        c = self.c
        self.new_page()
        c.drawImage(ImageReader(os.path.join(BRAND, "logo-cover.png")), M, H - 96, width=150, height=150 * 255 / 1152, mask="auto")
        c.setFillColor(CYAN)
        c.rect(M, H - 112, 31, 3, stroke=0, fill=1)
        c.setFillColor(NAVY)
        c.setFont("Helvetica-Bold", 24)
        c.drawString(M, H - 146, DOC)
        y = para(c, esc(f"The ten templates from {BOOK}. {data['intro']}"), M, H - 158, W - 2 * M - 120, style(10, INK, leading=13.5))
        # the ten, two rows of five cards
        y -= 16
        cw, ch, gap = (W - 2 * M - 4 * 10) / 5, 104, 10
        for i, t in enumerate(TPL):
            x = M + (i % 5) * (cw + gap)
            top = y - (i // 5) * (ch + gap)
            c.setFillColor(CARD)
            c.roundRect(x, top - ch, cw, ch, 8, stroke=0, fill=1)
            self.letter(x + 10, top - 34, t["letter"], 22)
            para(c, esc(t["title"]), x + 38, top - 13, cw - 46, style(9, NAVY, bold=True, leading=11))
            para(c, esc(t["use"]), x + 10, top - 44, cw - 20, style(7, INK, leading=9))
            c.setFont("Helvetica", 7)
            c.setFillColor(MUTED)
            c.drawString(x + 10, top - ch + 9, f"Page {i + 2}")
        y -= 2 * ch + gap + 14
        c.setFillColor(NAVY)
        c.setFont("Helvetica-Bold", 8)
        c.drawString(M, y, "HOW TO USE THEM")
        steps = [("Pick one", "Start with the template for the decision in front of you. You don't need all ten."),
                 ("Fill it in", "Keep it short. A template that nobody fills in is worse than none."),
                 ("Adapt it", "Rename the headings, drop what you don't need, and add what your organization requires."),
                 ("Read the chapter", "Each template names the chapter of the book that explains when and why to use it.")]
        sw = (W - 2 * M - 3 * 16) / 4
        for i, (h, tx) in enumerate(steps):
            x = M + i * (sw + 16)
            c.setFillColor(NAVY)
            c.circle(x + 8, y - 20, 8, stroke=0, fill=1)
            c.setFillColor(HexColor("#FFFFFF"))
            c.setFont("Helvetica-Bold", 8)
            c.drawCentredString(x + 8, y - 23, str(i + 1))
            c.setFillColor(NAVY)
            c.setFont("Helvetica-Bold", 8.5)
            c.drawString(x + 22, y - 23, h)
            para(c, esc(tx), x, y - 34, sw - 4, style(7.5, INK, leading=9.5))
        self.callout("Fill it in on screen",
                     "Click any field and type. Fields outlined in cyan are yours to fill in, and the boxes tick. This works in Adobe Reader and most "
                     "desktop PDF viewers. You can also fill the templates in on the web at productadvisory.co/playbook-templates, or download them as a Word file.",
                     y=62)
        self.footer()

    # ---------------------------------------------------------------- one template
    def template(self, t):
        c = self.c
        self.new_page()
        self.header()
        tid = t["id"]
        self.letter(M, H - 110, t["letter"])
        c.setFillColor(NAVY)
        c.setFont("Helvetica-Bold", 15)
        c.drawString(M + 36, H - 102, f'{t["title"]} template')
        para(c, esc(t["use"]), M + 36, H - 108, W - 2 * M - 36, style(8.5, INK))
        chapters = " and ".join(f"Chapter {n}: {TITLES[n]}" for n in t["chapters"])
        bottom = self.callout("From the book", esc(f"{BOOK}, {chapters}. Read it free at productadvisory.co/books/product-managers-playbook."))
        self.area(t, H - 136, bottom + 14)
        self.footer()

    def area(self, t, top, bottom):
        """The blocks of a template between top and bottom."""
        tid, blocks = t["id"], t["blocks"]
        kinds = [b["type"] for b in blocks]
        width = W - 2 * M
        if kinds == ["fields"]:
            self.grid(tid, blocks[0], M, top, width, bottom)
        elif kinds == ["sentence", "checklist"]:
            self.sentence(tid, blocks[0], top, bottom + 120)
            self.checklist(tid, blocks[1], bottom + 104, bottom, 1)
        elif kinds == ["checklist"]:
            self.checklist(tid, blocks[0], top, bottom, 3)
        elif kinds == ["columns", "split"]:
            self.columns(tid, blocks[0], top, bottom + 128)
            self.split(tid, blocks[1], bottom + 116, bottom)
        elif kinds == ["table", "note"]:
            y = self.table(tid, blocks[0], top)
            c = self.c
            c.setFillColor(NAVY)
            c.setFont("Helvetica-Bold", 9.5)
            c.drawString(M, y - 22, blocks[1]["text"])
        else:
            raise ValueError(kinds)

    def grid(self, tid, b, x0, top, width, bottom):
        n = len(b["fields"])
        items = [(lab, lab, hint, f"{i + 1}. " if b.get("numbered") else "") for i, (lab, hint) in enumerate(b["fields"])]
        self.cells(tid, items, x0, top, width, bottom, 2 if n <= 8 else 3)

    def sentence(self, tid, b, top, bottom):
        c = self.c
        # the statement, with each blank named
        text = "".join(esc(p) if isinstance(p, str) else f'<font name="Helvetica-Bold" color="#1A4584">[{esc(p[0])}]</font>' for p in b["parts"])
        c.setFillColor(CARD)
        p = Paragraph(text, style(10.5, INK, leading=15))
        _, ph = p.wrap(W - 2 * M - 28, 200)
        c.roundRect(M, top - ph - 22, W - 2 * M, ph + 22, 8, stroke=0, fill=1)
        p.drawOn(c, M + 14, top - ph - 11)
        y = top - ph - 36
        blanks = [p[0] for p in b["parts"] if isinstance(p, list)]
        self.cells(tid, [(lab, lab[0].upper() + lab[1:]) for lab in blanks], M, y, W - 2 * M, bottom, 3)

    def checklist(self, tid, b, top, bottom, cols):
        c = self.c
        groups = b["groups"]
        gx = 22
        cw = (W - 2 * M - gx * (cols - 1)) / cols
        rows = -(-len(groups) // cols)
        y_row = top
        for r in range(rows):
            low = y_row
            for col in range(cols):
                i = r * cols + col
                if i >= len(groups):
                    break
                head, items = groups[i]
                x, y = M + col * (cw + gx), y_row
                c.setFillColor(NAVY)
                c.setFont("Helvetica-Bold", 9)
                c.drawString(x, y - 10, head)
                y -= 20
                per = 2 if cols == 1 else 1
                iw = (cw - 20 * per) / per
                for j0 in range(0, len(items), per):
                    hs = []
                    for j, it in enumerate(items[j0:j0 + per]):
                        xx = x + j * (iw + 20)
                        self.check(tid, xx, y - 11, it)
                        hs.append(y - para(c, esc(it), xx + 18, y - 1, iw - 18, style(8.5, INK, leading=10.5)))
                    y -= max(hs + [11]) + 9
                low = min(low, y)
            y_row = low - 14

    def columns(self, tid, b, top, bottom):
        c = self.c
        cols = b["columns"]
        gx = 14
        cw = (W - 2 * M - gx * (len(cols) - 1)) / len(cols)
        for i, (lab, hint) in enumerate(cols):
            x = M + i * (cw + gx)
            c.setFillColor(CARD)
            c.roundRect(x, bottom, cw, top - bottom, 8, stroke=0, fill=1)
            c.setFillColor(NAVY)
            c.setFont("Helvetica-Bold", 10)
            c.drawString(x + 10, top - 18, lab)
            under = para(c, esc(hint), x + 10, top - 24, cw - 20, style(7.5, MUTED, leading=9.5)) - 6
            self.box(tid, x + 8, bottom + 8, cw - 16, under - bottom - 8, lab)

    def split(self, tid, b, top, bottom):
        c = self.c
        c.setFillColor(NAVY)
        c.setFont("Helvetica-Bold", 9)
        c.drawString(M, top - 10, b["label"])
        c.setFont("Helvetica", 7.5)
        c.setFillColor(MUTED)
        c.drawString(M + c.stringWidth(b["label"], "Helvetica-Bold", 9) + 10, top - 10, "Percent of the team's time. Should add up to 100.")
        items = b["items"]
        gx = 12
        cw = (W - 2 * M - gx * (len(items) - 1)) / len(items)
        for i, it in enumerate(items):
            x = M + i * (cw + gx)
            c.setFillColor(CARD)
            c.roundRect(x, top - 82, cw, 62, 8, stroke=0, fill=1)
            para(c, f'<font name="Helvetica-Bold" color="#1A4584">{esc(it)}</font>', x + 10, top - 28, cw - 20, style(8.5, NAVY, leading=10.5))
            self.box(tid, x + 10, top - 74, 52, 20, it + ", percent", multiline=False, max_len=3)
            c.setFont("Helvetica-Bold", 9)
            c.setFillColor(INK)
            c.drawString(x + 66, top - 68, "%")

    def table(self, tid, b, top):
        c = self.c
        widths = [110, 260, 70, W - 2 * M - 440]
        xs = [M + sum(widths[:i]) for i in range(len(widths))]
        c.setFont("Helvetica-Bold", 7.5)
        c.setFillColor(MUTED)
        for x, h in zip(xs, b["head"]):
            c.drawString(x + 6, top - 12, h.upper())
        y = top - 20
        c.setStrokeColor(LINE)
        c.setLineWidth(.6)
        c.line(M, y, W - M, y)
        rh = 46
        for r in b["rows"]:
            c.setFillColor(NAVY)
            c.setFont("Helvetica-Bold", 9.5)
            c.drawString(xs[0] + 6, y - rh / 2 - 3, r[0])
            para(c, esc(r[1]), xs[1] + 6, y - rh / 2 + 6, widths[1] - 12, style(8.5, INK, leading=10.5))
            c.setFillColor(HexColor("#096C90"))
            c.setFont("Helvetica-Bold", 8.5)
            c.drawString(xs[2] + 6, y - rh / 2 - 3, r[2])
            self.box(tid, xs[3] + 6, y - rh + 7, widths[3] - 6, rh - 14, "Your measure for " + r[0])
            y -= rh
            c.setStrokeColor(LINE)
            c.line(M, y, W - M, y)
        return y

    def save(self):
        self.c.showPage()
        self.c.save()


d = Doc()
d.cover()
for t in TPL:
    d.template(t)
d.save()
print("Wrote assets/toolkits/playbook-templates.pdf")

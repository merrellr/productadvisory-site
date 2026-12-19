"""Checks for src/indexnow.py: run with python3 tests/indexnow.test.py"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src"))
import indexnow as I  # noqa: E402

S = I.SITE
fails = 0


def t(name, ok):
    global fails
    print(("PASS  " if ok else "FAIL  ") + name)
    fails += 0 if ok else 1


t("the home page is the site root", I.url_for("index.html") == S)
t("a page is served without .html", I.url_for("services.html") == S + "services")
t("an article keeps its folder", I.url_for("insights/invite-button.html") == S + "insights/invite-button")
t("files that are not pages are ignored", I.url_for("assets/css/site.css") is None and I.url_for("sitemap.xml") is None)

listed = I.sitemap_urls(open(os.path.join(I.ROOT, "sitemap.xml")).read())
t("the sitemap lists the home page and an article", S in listed and S + "insights/invite-button" in listed)
got = I.changed_urls(["index.html", "404.html", "preferences.html", "src/insights.py", "insights/invite-button.html",
                      "insights/invite-button.html", "assets/js/site.js"], listed)
t("only listed pages are sent, once each (no 404, preferences, source or assets)", got == [S, S + "insights/invite-button"])
t("the key file at the root is found", len(I.key()) == 32)

print(f"\n{'all passed' if not fails else f'{fails} failed'}")
sys.exit(1 if fails else 0)

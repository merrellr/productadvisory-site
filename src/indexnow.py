"""Tell Bing (and the other IndexNow engines) which pages changed in a push.

Run by .github/workflows/indexnow.yml after every push to main:
    python3 src/indexnow.py BEFORE_SHA AFTER_SHA [--dry-run]

Only pages listed in sitemap.xml are sent, so noindex pages (404, preferences, draft previews) never are.
It waits until the live site serves the new version of a changed page, so Bing does not fetch the old one.
"""
import glob
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

SITE = "https://www.productadvisory.co/"
HOST = "www.productadvisory.co"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENDPOINT = "https://api.indexnow.org/indexnow"


def url_for(path):
    """The clean address a built file is served at: index.html is /, services.html is /services."""
    if not path.endswith(".html"):
        return None
    path = path[:-5]
    if path == "index":
        return SITE
    if path.endswith("/index"):
        path = path[:-6]
    return SITE + path


def sitemap_urls(text):
    return set(re.findall(r"<loc>([^<]+)</loc>", text))


def changed_urls(files, listed):
    """Addresses of the changed pages that the sitemap lists, in a stable order, without repeats."""
    out = []
    for f in files:
        u = url_for(f)
        if u and u in listed and u not in out:
            out.append(u)
    return out


def key():
    """The key file at the root: its name (before .txt) is its content."""
    for p in glob.glob(os.path.join(ROOT, "*.txt")):
        name = os.path.basename(p)[:-4]
        if re.fullmatch(r"[0-9a-f]{32}", name) and open(p).read().strip() == name:
            return name
    raise SystemExit("No IndexNow key file found at the site root.")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "productadvisory-indexnow"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def wait_until_live(file, url, version, limit=600):
    """Wait until the live page matches the committed file (GitHub Pages deploys a minute or two after a push)."""
    want = open(os.path.join(ROOT, file), "rb").read()
    deadline = time.time() + limit
    while time.time() < deadline:
        try:
            if fetch(f"{url}?v={version}") == want:
                return True
        except Exception as e:  # not deployed yet, or a passing network error
            print(f"  waiting ({e.__class__.__name__})")
        time.sleep(20)
    return False


def main(argv):
    dry = "--dry-run" in argv
    before, after = [a for a in argv if not a.startswith("--")][:2]
    files = subprocess.run(["git", "diff", "--name-only", before, after], cwd=ROOT,
                           capture_output=True, text=True, check=True).stdout.split()
    listed = sitemap_urls(open(os.path.join(ROOT, "sitemap.xml")).read())
    urls = changed_urls(files, listed)
    if not urls:
        print("No listed page changed; nothing to send.")
        return 0
    print(f"{len(urls)} changed page(s):", *urls, sep="\n  ")
    if dry:
        return 0
    first = next(f for f in files if url_for(f) == urls[0])
    if not wait_until_live(first, urls[0], after[:12]):
        print("The site did not show the new version within 10 minutes; sending anyway.")
    k = key()
    body = json.dumps({"host": HOST, "key": k, "keyLocation": f"{SITE}{k}.txt", "urlList": urls[:10000]}).encode()
    req = urllib.request.Request(ENDPOINT, data=body, method="POST",
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=30) as r:
        print(f"IndexNow answered {r.status}.")
        return 0 if r.status in (200, 202) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

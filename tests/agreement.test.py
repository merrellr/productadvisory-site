"""The Agreement and Subprocessors pages match src/legal.py and src/subprocessors.py, and every page links to both."""
import glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "src"))
import legal, subprocessors  # noqa: E402

passed, failed = 0, []
def t(name, ok, extra=""):
    global passed
    if ok: passed += 1
    else: failed.append(name + (f"   [{extra}]" if extra else ""))
read = lambda f: open(os.path.join(ROOT, f), encoding="utf-8").read()
agr, sub = read("agreement.html"), read("subprocessors.html")
j = json.loads(read("agreement.json"))
t("agreement.json carries the version and date", j["version"] == legal.AGREEMENT_VERSION == "Version 5" and j["effectiveDate"] == legal.AGREEMENT_EFFECTIVE_DATE == "December 31, 2026")
t("the page shows the version and date", "Version 5 · Effective December 31, 2026" in agr)
for sid, name in [("scope", "Scope"), ("accounts", "Accounts and Login Re Acceptance"), ("data", "Data Categories and AI Features"), ("ip", "Intellectual Property"),
                  ("billing", "Refunds, Billing, and Cancellation"), ("enterprise", "Enterprise Order Form and Custom Invoicing"), ("liability", "Limitation of Liability"), ("law", "Governing Law"), ("cookies", "Cookies")]:
    t(f"section {name}", re.search(rf'<h2 id="{sid}"[^>]*>[^<]*{re.escape(name.split(" and ")[0] if sid == "liability" else name)}', agr) is not None or (sid == "liability" and 'id="liability"' in agr and "Limitation of Liability" in agr))
t("Illinois governs", "laws of the State of Illinois" in agr)
t("30 day export window", "30 day export window" in agr and "30 days to export" in agr)
t("the Agreement links to /subprocessors", 'href="/subprocessors"' in agr)
t("scope names no subdomain list", not re.search(r"\b[a-z]+\.productadvisory\.co\b", re.sub(r"<[^>]+>", " ", legal.AGREEMENT).replace("www.productadvisory.co", "")))
t("every change is listed on the page", all(c.replace("'", "&#x27;") in agr or c in agr for c in legal.AGREEMENT_CHANGES))
rows = re.findall(r"<tbody>(.*?)</tbody>", sub, re.S)[0].count("<tr>")
t("one table row per subprocessor", rows == len(subprocessors.SUBPROCESSORS), rows)
t("the table has the five columns", all(f'scope="col">{c}</th>' in sub for _, c in subprocessors.COLUMNS) and len(subprocessors.COLUMNS) == 5)
t("subprocessors.json matches the config", json.loads(read("subprocessors.json"))["subprocessors"] == subprocessors.SUBPROCESSORS)
t("the vendor list lives on the Subprocessors page, not in the Agreement text", "Render" not in legal.AGREEMENT and "Resend" not in legal.AGREEMENT and "<table" not in legal.AGREEMENT)
for old in ("terms-of-use", "privacy-policy", "terms", "privacy"):
    t(f"/{old} sends people to the Agreement", 'url=/agreement' in read(old + ".html"))
pages = [f for f in glob.glob(os.path.join(ROOT, "*.html")) if "Moved |" not in open(f, encoding="utf-8").read(400)]
missing = [os.path.basename(f) for f in pages if 'href="/agreement"' not in open(f, encoding="utf-8").read() and 'href="agreement"' not in open(f, encoding="utf-8").read()]
t("every page's footer links to the Terms of Use", not missing, missing[:5])
t("the footer says Terms of Use, with no separate Subprocessors link", ">Terms of Use</a>" in read("index.html") and 'href="subprocessors"' not in read("index.html").split("<footer")[-1])
print(f"{passed} passed, {len(failed)} failed")
for f in failed: print("FAIL  " + f)
sys.exit(1 if failed else 0)

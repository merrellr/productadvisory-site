#!/usr/bin/env python3
"""Release check for the Agreement (src/legal.py).

Fails when the Agreement text changes but its recorded fingerprint does not, which is the reminder to bump
AGREEMENT_VERSION and AGREEMENT_EFFECTIVE_DATE (and AGREEMENT_CHANGES) for a material change, and then to copy them
into each app's gate. Vendors live in src/subprocessors.py and never count as a change.

  python3 scripts/check_agreement_version.py            check (CI runs this on every push and pull request)
  python3 scripts/check_agreement_version.py --update   record the fingerprint after you bump the version
"""
import hashlib
import os
import re
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src", "legal.py")
sys.path.insert(0, os.path.join(ROOT, "src"))
import legal  # noqa: E402


def fingerprint(text):
    return hashlib.sha256(re.sub(r"\s+", " ", text).strip().encode()).hexdigest()[:16]


def main():
    problems = []
    if not re.fullmatch(r"Version \d+", legal.AGREEMENT_VERSION):
        problems.append(f'AGREEMENT_VERSION should look like "Version 4", not {legal.AGREEMENT_VERSION!r}')
    try:
        day = datetime.strptime(legal.AGREEMENT_EFFECTIVE_DATE, "%B %d, %Y")
        if day.strftime("%Y-%m-%d") != legal.AGREEMENT_EFFECTIVE_ISO:
            problems.append("AGREEMENT_EFFECTIVE_DATE and AGREEMENT_EFFECTIVE_ISO name different days")
    except ValueError:
        problems.append(f'AGREEMENT_EFFECTIVE_DATE should look like "December 31, 2026", not {legal.AGREEMENT_EFFECTIVE_DATE!r}')
    if not legal.AGREEMENT_CHANGES:
        problems.append("AGREEMENT_CHANGES is empty: say what changed in this version")
    if re.search(r"[\u2010-\u2015]", legal.AGREEMENT + "".join(legal.AGREEMENT_CHANGES)):
        problems.append("the Agreement contains an en dash or em dash")

    now = fingerprint(legal.AGREEMENT)
    if "--update" in sys.argv:
        src = open(SRC, encoding="utf-8").read()
        src = re.sub(r'^AGREEMENT_TEXT_HASH = .*$', f'AGREEMENT_TEXT_HASH = "{now}"', src, count=1, flags=re.M)
        open(SRC, "w", encoding="utf-8").write(src)
        print(f"recorded fingerprint {now} for {legal.AGREEMENT_VERSION}, effective {legal.AGREEMENT_EFFECTIVE_DATE}")
        print("Now copy the version, date and changes into each app's gate:")
        for a in legal.AGREEMENT_APPS:
            print("  " + a)
    elif now != legal.AGREEMENT_TEXT_HASH:
        problems.append(
            "The Agreement text changed, but its fingerprint did not.\n"
            "  If the change is material: bump AGREEMENT_VERSION and AGREEMENT_EFFECTIVE_DATE in src/legal.py, update\n"
            "  AGREEMENT_CHANGES, then run python3 scripts/check_agreement_version.py --update and copy the new version\n"
            "  into each app's gate (AGREEMENT_APPS). If it is not material (a typo), just run --update.")
    if problems:
        print("agreement check failed:\n" + "\n".join("  " + p for p in problems))
        sys.exit(1)
    if "--update" not in sys.argv:
        print(f"agreement check: {legal.AGREEMENT_VERSION}, effective {legal.AGREEMENT_EFFECTIVE_DATE}, text unchanged")


if __name__ == "__main__":
    main()

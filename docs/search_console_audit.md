# Search Console audit checklist

One checklist for every Product Advisory web property. The repo checks below run on every pull request and push to
main, so most of this is proven automatically. What only a person can do in Google Search Console, Excel or Google
Sheets is marked **Manual**. Tick each box, write the date and initials, and commit the file.

| Property | Repo | Hosting | Repo check |
| --- | --- | --- | --- |
| www.productadvisory.co | productadvisory-site | GitHub Pages | `python3 tests/indexability.test.py`, `python3 tests/seo-geo.test.py` |
| assessment.productadvisory.co | PAAssessment | GitHub Pages | `node --experimental-default-type=module tests/sitemap.test.mjs` and `tests/seo-geo.test.mjs` |
| guide.productadvisory.co | guided-lms | Firebase Hosting | `npm test` (`apps/web-portal/src/data/seoHead.test.ts`) |
| portfolio.productadvisory.co | portfolio | GitHub Pages | `node tests/indexability.test.mjs` |
| games.productadvisory.co | off-the-clock | GitHub Pages | `node tests/indexability.test.mjs` |

This file is served as plain text at `/docs/search_console_audit.md` (the site has `.nojekyll`), and `robots.txt`
keeps `/docs/` out of search.

Mobile layout on www (bottom bar, overflow, scroll bars, header) is checked by `node tests/ui/mobile-dock.mjs`. See the
last section.

## 1. Property verification

The simplest setup is one **Domain property** for `productadvisory.co`, verified by a DNS TXT record. It covers every
host and both http and https. A URL prefix property per host is still useful, so each host gets its own reports.

- [ ] **Manual** Domain property `productadvisory.co` is verified (Search Console, Settings, Ownership verification).
- [ ] **Manual** URL prefix property for each host, verified:
  - [ ] `https://www.productadvisory.co/`
  - [ ] `https://assessment.productadvisory.co/`
  - [ ] `https://guide.productadvisory.co/`
  - [ ] `https://portfolio.productadvisory.co/`
  - [ ] `https://games.productadvisory.co/`
- [ ] **Manual** The verification method is one that will not disappear in a redeploy. DNS is safest. An HTML file must
  stay in its repo: www keeps `10a86598af0fae78e09f1263b210b423.txt` for IndexNow, so do not delete it.
- [ ] **Manual** Each property has at least two owners, so losing one account does not lose the property.

## 2. Sitemap submission

Each host serves its own `sitemap.xml`, and its `robots.txt` names it. The repo checks prove that every address in each
sitemap is a real public page whose canonical is that address, nothing noindex is listed, and every entry has a lastmod.

| Host | Sitemap to submit | robots.txt names it | llms.txt |
| --- | --- | --- | --- |
| www | `https://www.productadvisory.co/sitemap.xml` | checked | present, checked |
| assessment | `https://assessment.productadvisory.co/sitemap.xml` | checked | present, checked |
| guide | `https://guide.productadvisory.co/sitemap.xml` | checked | present, checked |
| portfolio | `https://portfolio.productadvisory.co/sitemap.xml` | checked | not configured |
| games | `https://games.productadvisory.co/sitemap.xml` | checked | not configured |

- [ ] **Manual** Each sitemap above is submitted in its URL prefix property (Indexing, Sitemaps) and its status is
  Success.
- [ ] **Manual** Discovered pages roughly matches the number of `<loc>` entries in the file.
- [ ] **Manual** No sitemap shows "Couldn't fetch" or "Has errors". If one does, open the file in a browser first.

## 3. Canonical spot checks (declared canonical vs Google selected canonical)

Use URL Inspection on each address. "User declared canonical" and "Google selected canonical" should match. A mismatch
usually means a duplicate (an old `.html` address, a trailing slash, a query string) is winning.

- [ ] **Manual** www: `/`, `/services`, `/toolkits`, `/insights`, `/books/playbook/essentials`, one insights article
- [ ] **Manual** www: `/services.html` and `/services?help=1` both select `https://www.productadvisory.co/services`
  (the old file name and the Help panel query must not become their own pages)
- [ ] **Manual** assessment: `/`, `/framework`, `/templates`, one catalog page (for example `/ai-prd-and-guardrail-builder`)
- [ ] **Manual** guide: `/` selects `https://guide.productadvisory.co/`
- [ ] **Manual** portfolio: `/`, `/work`, `/resume`, `/contact`; also `/work.html` selects `/work`
- [ ] **Manual** games: `/` selects `https://games.productadvisory.co/`; `/#merge` is not reported as its own page

## 4. Noindex verification for signed in, gated and modal routes

The repo checks prove that each of these pages carries `noindex` in its own HTML, is not in a sitemap, and (on
assessment, guide and portfolio) carries no canonical. In Search Console they should show as "Excluded by noindex tag",
never as Indexed.

- **www**: `404.html`, `preferences` (Make it yours). The Help panel and search are overlays on the same address
  (`?help=1`), not routes.
- **assessment**: the account, owner and company pages, including `lms-dashboard`, `profile`, `lesson`, `owner`,
  `owner-tools`, `owner-pilot`, `owner-coach`, `reports`, `company`, `join`, `request-info`, `assessment-dashboard`,
  `my-tools`, `my-learning`, `my-notes`, `saved`, `snapshot`, `compass`, `workspace`, `email-settings`,
  `team-session`, `guide-studio`, `coach`, `practice`, `check`, `feedback`, `games`, `listen`, `guides`,
  `notes-bridge`, `slack-connected`, `work-styles` and the `badge-*` previews.
- **guide**: every route but Home (`/guides`, `/record`, `/pdf-builder`, `/admin`, `/connect`, `/mcp`) says noindex
  when it renders. All of them but `/mcp` are also `Disallow`ed in `robots.txt`.
- **portfolio**: `404.html`, `preferences`.
- **games**: `404.html`.

- [ ] **Manual** URL Inspection on `https://assessment.productadvisory.co/lms-dashboard` and `/owner` shows
  "Excluded by noindex tag" (or "URL is unknown to Google").
- [ ] **Manual** URL Inspection on `https://www.productadvisory.co/preferences` and
  `https://portfolio.productadvisory.co/preferences` shows "Excluded by noindex tag".
- [ ] **Manual** Pages report, "Indexed, though blocked by robots.txt": no guide routes appear. If any do, Google
  found a link but cannot read the noindex, because robots.txt blocks the page. The fix is to remove that route's
  `Disallow` so Google can read the noindex, then request removal. Decide this per route. It is not done
  automatically.
- [ ] **Manual** Use "Test live URL" on one guide route (for example `/guides`) to confirm the rendered page has
  `<meta name="robots" content="noindex">`.

## 5. Redirect chains after the recent navigation removals

The recent removals deleted no public page and no address. www removed the header search (Go to) button, the search
opens from Help and Ctrl K. games removed its links to Learning. The portfolio Contact page lost only its photo. So
nothing new needs a redirect. The checks below prove that the old redirects still land in one hop.

- www: old Google Sites paths. `/home`, `/learning` (to `/toolkits#learning`), `/toolkit`, `/about-us`,
  `/contact-us`, `/privacy`, `/terms`, `/partners`. Each has its own small page (`about-us.html` and so on, built from
  `OLD_SITES_PATHS` in `src/build.py`) with an instant meta refresh, so Google reports it as "Page with redirect" and
  links to the old page count for the new one. `404.html` keeps the same map for other spellings. Checked: every target
  exists, one hop, the `#learning` section exists, every old path has its page, each page is noindex with the new
  page as canonical.
- portfolio (`404.html`): `/home`, `/portfolio`, `/blog`. Checked: every target exists, one hop.
- games (`404.html`): `/merge`, `/strata`, `/stack`, `/bloom`, `/flip` go to the game on `/`. Checked: each game is
  on the page.
- [ ] **Manual** Inspect `https://www.productadvisory.co/learning` and confirm Google selected
  `https://www.productadvisory.co/toolkits` as canonical, or that it shows as "Page with redirect". Either is fine.
  "Duplicate without user selected canonical" or "Not found (404)" is not.
- [ ] **Manual** Pages report on games: no `https://assessment.productadvisory.co/...` address appears under "Referring
  page" for games. The links to Learning are gone (`tests/indexability.test.mjs` fails if one comes back).
- [ ] **Manual** `http://` and bare host requests (`http://productadvisory.co`) reach `https://www.productadvisory.co/`
  in one redirect. Check with `curl -sI http://productadvisory.co`.

## 6. CSV formula escaping in Excel and Google Sheets

Every CSV the sites make puts a `'` in front of a cell that starts with `=`, `+`, `-`, `@`, a tab or a return, unless
the cell is a plain number. The spreadsheet then shows the text instead of running it. Unit tests cover each writer.
This section is the human check that Excel and Sheets behave as expected.

| Where | Export | Writer | Unit test |
| --- | --- | --- | --- |
| www `/scorecard` | Download CSV | `assets/js/scorecard-core.js` | `tests/scorecard.test.mjs` |
| www `/impact-score` | Download CSV | `assets/js/impact-core.js` | `tests/impact.test.mjs` |
| www `/build-buy-partner` | Download CSV | `assets/js/bbp-core.js` | `tests/bbp.test.mjs` |
| www `/ai-readiness` | Download CSV | `assets/js/ai-readiness-core.js` | `tests/ai-readiness.test.mjs` |
| www `/ai-use-cases` | Download CSV | `assets/js/ai-usecases-core.js` | `tests/ai-usecases.test.mjs` |
| assessment `my-tools` | a saved www tool's CSV | the www writers above | the www tests |
| assessment `my-tools` | a saved Playbook template's CSV | www `assets/js/playbook-templates-core.js` | `tests/playbook-templates-core.test.mjs` |
| assessment `company` | team report, answers, invite links | `company-core.js` | `tests/company-core.test.mjs` |
| assessment `owner`, `reports` | invite links, requests | `company-core.js` | `tests/company-core.test.mjs` |
| assessment `owner-tools` | notify list | `tool-core.js` | `tests/tool-core.test.mjs` |
| assessment `templates` | registers | `downloads-core.js` | `tests/downloads-core.test.mjs` |

Test values to type into a text field (use obvious fakes, never real data):

```
=1+1
+1+1
-1+1
@SUM(1,1)
=HYPERLINK("https://example.invalid","click")
```

- [ ] **Manual** Excel (desktop): open the downloaded file. Each value shows as typed, as text, with no result such as
  `2` and no link. Excel hides the leading `'`.
- [ ] **Manual** Google Sheets: File, Import, Upload, with "Convert text to numbers, dates and formulas" on. Each value
  shows as text. A visible leading `'` is expected and fine.
- [ ] **Manual** Plain numbers in the same file (scores, weights, a negative like `-2`) still open as numbers.
- [ ] **Manual** Names with accents and emoji open correctly in Excel. Every download starts with a byte order mark for this.

## 7. Mobile bottom bar on www (before porting it to Learning)

`node tests/ui/mobile-dock.mjs` runs in CI (the `mobile` job of "Pages match src") and attaches screenshots of every
page and width as the `mobile-screenshots` artifact.

- At 390px: all six destinations (Home, Services, Toolkits, Insights, About, Contact) in one row. No label clipped or
  wrapping. Each item is at least 44px. The current page is marked and styled. Safe area bottom padding. The page
  leaves room for the bar.
- At 768px, 820px and 1280px: the bar is hidden.
- At every width: no horizontal overflow, no page errors, one vertical scroll bar (also with Help open). The header
  has no search (Go to) trigger. Make it yours is unchanged. The header buttons are evenly spaced.
- [ ] **Manual** On a real iPhone with a home indicator, the bar sits above it and the labels are readable.
- [ ] **Manual** Search Console, Experience: Core Web Vitals shows no new mobile layout shift issue after the bar shipped.

## Sign off

| Date | Who | Sections | Notes |
| --- | --- | --- | --- |
| | | | |

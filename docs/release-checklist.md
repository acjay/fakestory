# Release checklist

> 🤖 **Agent-written.** This document was written by an AI agent.

The checks to run before a public launch or a large release, and the results of the last run. It is task 25 in the project's plan in Notion ("Test content parity, accessibility, performance and security").

Each check is marked:

- ✅ passes;
- ❌ fails, with what to fix;
- ⚠️ accepted: a known gap, with why it is acceptable for now;
- ⬜ not checked, with what would check it.

## Last run

**2026-12-24**, on `main` at `aec0448`, with content pinned at `acjay/fakestory-content@800a794`: 109 prerendered pages, plus the live site at https://fakestory.music.

Updated the same day after the fixes merged (`main` at `3d7ff56`), checking production at https://fakestory.music for the caching and HTTPS rows.

Automated checks ran in Chromium (Playwright) against `npx vite preview` of a full `npm run build`. Nothing was tested in Firefox, Safari, or with a real screen reader.

## Content

| Check                                                           | Result                                                                                                                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The build fetches the pinned content, and every page prerenders | ✅ 109 pages                                                                                                                                            |
| Internal links and `#anchors` resolve to a page and an element  | ✅ The one broken link ("octave" in _The octave_, to a page that did not exist) is fixed in Notion; the fix reaches the site with content PR #228.      |
| External links in the bibliography work                         | ✅ The 20 links on [Bibliography and influences](https://fakestory.music/bibliography-and-influences/), checked by hand.                                |
| Other external links work                                       | ✅ acjay.com (3 links), Ko-fi, the Wikipedia article on fixed-do solfège and the YouTube video, checked by hand on 2026-12-24; the GitHub links answer. |
| Unreleased sections show only their headings                    | ✅ Paragraphs from inside Part 6 and Part 7's sections appear on no page; only the parts' introductions do.                                             |
| Unreleased sections stay out of search                          | ✅ Their pages name the part's page as canonical, and the sitemap (56 addresses) leaves them out.                                                       |
| Footnotes, glossary terms and demos match Notion                | ⬜ Needs reading against Notion. The import already fails on unknown annotations and dynamic values, and the "Demo addresses" check covers demo links.  |

## Accessibility

[axe-core](https://github.com/dequelabs/axe-core) ran on all 108 HTML pages (the not-found page aside) at 1280 px in light mode and 390 px in dark mode, with the WCAG 2.1 AA and best-practice rules. Lighthouse's accessibility score was 100 on the home page and a section page, and 98 on a demo page.

| Check                                                    | Result                                                                                                                                                                                                                                   |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text contrast                                            | ✅ Fixed in #226: the note labels mix their color with the text color, and pass 4.5:1 in light and dark.                                                                                                                                 |
| Contrast of de-emphasized intervals in the interval dial | ⚠️ 1.8–2.3:1, by design: they show what is nearby without competing with the selected interval. Each is a button with a full `aria-label`, so screen readers are not affected.                                                           |
| Keyboard: every control can be reached and shows focus   | ✅ Tabbing through a section page reaches the header, the story map and the page, and every stop has a visible focus ring.                                                                                                               |
| Keyboard: getting to the text                            | ✅ Fixed in #223: a "Skip to the text" link, shown when focused, jumps to each page's text.                                                                                                                                              |
| Scrolling tables can be scrolled by keyboard             | ✅ Fixed in #225: a table that scrolls sideways takes focus while it does, and the arrow keys scroll it.                                                                                                                                 |
| Each page has one level-one heading                      | ⚠️ Only the opening page has an `<h1>`. A part's page starts at `<h2>` and a section's at `<h3>`, the levels they have in the whole story. Screen readers still list the headings. Consider rendering each page's own heading as `<h1>`. |
| Heading levels do not skip                               | ⚠️ In the intro, "Who this is for?" is an `<h4>` straight after the part's `<h2>`, from the heading levels in Notion.                                                                                                                    |
| Empty table headers                                      | ⚠️ The corner cell of the demos' interval grids and the scale generator's row headers are empty `<th>`s, which is minor.                                                                                                                 |
| Standalone demo pages have a `<main>` landmark           | ✅ Fixed in #224: the demos and the demo index are drawn inside `<main>`.                                                                                                                                                                |
| Screen readers                                           | ⬜ Not tested here. Try VoiceOver on a phone: the story map, a footnote, a glossary term, and one demo.                                                                                                                                  |

## Performance

| Check                               | Result                                                                                                                                                                                              |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lighthouse, simulated phone         | ✅ Home 89 (largest paint 2.8 s, blocking 310 ms), a section page 95 (1.0 s, 260 ms), a demo page 100. Layout shift 0.025 or less.                                                                  |
| Script size                         | ⚠️ `Reader` is 725 KB (94 KB compressed) and the demo `registry` 669 KB (207 KB compressed), loaded on every story page. Acceptable for now; splitting demos out per page would cut the first load. |
| Long-lived caching for hashed files | ✅ Fixed in #221: production serves `/assets/*` with `Cache-Control: public, max-age=31536000, immutable`.                                                                                          |
| Compression                         | ✅ Production serves Brotli.                                                                                                                                                                        |

## Security and hosting

| Check                                         | Result                                                                                                                                                                                        |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No secrets in the build                       | ✅ No GitHub, Notion, AWS, Slack or private-key patterns, and no email addresses, in `dist/`.                                                                                                 |
| Security headers on production                | ✅ Content-Security-Policy (demos alone may be framed, for Notion), `nosniff`, a referrer policy and a permissions policy.                                                                    |
| HTTPS only                                    | ✅ HSTS is on (`max-age=2592000; includeSubDomains`, no preload), and `http://` redirects to `https://` with a 301. Raise the max age to 6–12 months once a month has passed without trouble. |
| `www.fakestory.music`                         | ✅ Redirects permanently (301) to the same path on `https://fakestory.music/`.                                                                                                                |
| Missing pages                                 | ✅ `https://fakestory.music/no-such-page/` answers 404 with the "Page not found" page.                                                                                                        |
| Preview builds stay out of search             | ✅ They get a `robots.txt` that keeps search engines out (`scripts/robots.ts`).                                                                                                               |
| Story content is not public in the repository | ✅ It lives in the private `acjay/fakestory-content`; builds read it with a read-only token.                                                                                                  |

## Search engines

| Check                                    | Result                                                                                                                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The site is verified with search engines | ✅ Alan verified `fakestory.music` as a whole-domain property in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters) on 2026-12-24. |
| Search engines have the sitemap          | ✅ Submitted in Google Search Console and Bing Webmaster Tools on 2026-12-24.                                                                                                                                 |

## Recovery

| Check                                                                            | Result                                                                                                                             |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Undoing a publish is documented                                                  | ✅ `docs/publishing.md`: revert the content PR's merge, and the pin goes back.                                                     |
| A build without content access fails instead of publishing the placeholder story | ✅ Cloudflare's builds stop with an error naming `CONTENT_TOKEN` (seen while setting up the content repository).                   |
| A partial local `content/` is refetched                                          | ✅ Fixed in #222: a fetched commit counts only when `story.json`, `story.md` and `images` are all there.                           |
| Rolling back a code deploy                                                       | ⬜ Not exercised: revert the merge on `main`, or roll back to an earlier version in Cloudflare's dashboard (Worker → Deployments). |

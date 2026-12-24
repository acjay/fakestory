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

Automated checks ran in Chromium (Playwright) against `npx vite preview` of a full `npm run build`. Nothing was tested in Firefox, Safari, or with a real screen reader.

## Content

| Check                                                           | Result                                                                                                                                                                                                                 |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The build fetches the pinned content, and every page prerenders | ✅ 109 pages                                                                                                                                                                                                           |
| Internal links and `#anchors` resolve to a page and an element  | ❌ 1 broken link, in the content: "octave" in _The octave_ links to `https://fakestory.music/terminology/octave`, which does not exist. Change it in Notion, e.g. to the glossary.                                     |
| External links in the bibliography work                         | ✅ The 20 links on [Bibliography and influences](https://fakestory.music/bibliography-and-influences/), checked by hand.                                                                                               |
| Other external links work                                       | ⬜ The links to GitHub answer, but these could not be reached from this session: acjay.com (3 links, including the preface and contact page), Ko-fi, the Wikipedia article on fixed-do solfège, and one YouTube video. |
| Unreleased sections show only their headings                    | ✅ Paragraphs from inside Part 6 and Part 7's sections appear on no page; only the parts' introductions do.                                                                                                            |
| Unreleased sections stay out of search                          | ✅ Their pages name the part's page as canonical, and the sitemap (56 addresses) leaves them out.                                                                                                                      |
| Footnotes, glossary terms and demos match Notion                | ⬜ Needs reading against Notion. The import already fails on unknown annotations and dynamic values, and the "Demo addresses" check covers demo links.                                                                 |

## Accessibility

[axe-core](https://github.com/dequelabs/axe-core) ran on all 108 HTML pages (the not-found page aside) at 1280 px in light mode and 390 px in dark mode, with the WCAG 2.1 AA and best-practice rules. Lighthouse's accessibility score was 100 on the home page and a section page, and 98 on a demo page.

| Check                                                    | Result                                                                                                                                                                                                                                                                                             |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text contrast                                            | ❌ The orange and blue "Bottom note" and "Top note" labels in the interval demos (`diatonic-interval-names`, `chromatic-interval-names`, and their embeds) are 3.1–4.2:1; text needs 4.5:1. Darken those two colors for text, or keep the color in a mark beside a label in the normal text color. |
| Contrast of de-emphasized intervals in the interval dial | ⚠️ 1.8–2.3:1, by design: they show what is nearby without competing with the selected interval. Each is a button with a full `aria-label`, so screen readers are not affected.                                                                                                                     |
| Keyboard: every control can be reached and shows focus   | ✅ Tabbing through a section page reaches the header, the story map and the page, and every stop has a visible focus ring.                                                                                                                                                                         |
| Keyboard: getting to the text                            | ❌ No "Skip to content" link: a keyboard user tabs through about 50 story map links before the text. Add a skip link as the first focusable element.                                                                                                                                               |
| Scrolling tables can be scrolled by keyboard             | ❌ The wide table in _Intervals without borders_ (and its copy on the whole-story page) scrolls sideways on phones but cannot take focus. Give their scrolling wrapper `tabindex="0"` and a label.                                                                                                 |
| Each page has one level-one heading                      | ⚠️ Only the opening page has an `<h1>`. A part's page starts at `<h2>` and a section's at `<h3>`, the levels they have in the whole story. Screen readers still list the headings. Consider rendering each page's own heading as `<h1>`.                                                           |
| Heading levels do not skip                               | ⚠️ In the intro, "Who this is for?" is an `<h4>` straight after the part's `<h2>`, from the heading levels in Notion.                                                                                                                                                                              |
| Empty table headers                                      | ⚠️ The corner cell of the demos' interval grids and the scale generator's row headers are empty `<th>`s, which is minor.                                                                                                                                                                           |
| Standalone demo pages have a `<main>` landmark           | ❌ The 27 pages under `/demos/` have none, so axe flags their content as outside any landmark. Wrap the demo in `<main>`. Demos embedded in the story are already inside its `<main>`.                                                                                                             |
| Screen readers                                           | ⬜ Not tested here. Try VoiceOver on a phone: the story map, a footnote, a glossary term, and one demo.                                                                                                                                                                                            |

## Performance

| Check                               | Result                                                                                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lighthouse, simulated phone         | ✅ Home 89 (largest paint 2.8 s, blocking 310 ms), a section page 95 (1.0 s, 260 ms), a demo page 100. Layout shift 0.025 or less.                                                                                                                                  |
| Script size                         | ⚠️ `Reader` is 725 KB (94 KB compressed) and the demo `registry` 669 KB (207 KB compressed), loaded on every story page. Acceptable for now; splitting demos out per page would cut the first load.                                                                 |
| Long-lived caching for hashed files | ❌ Production serves `/assets/*`, whose names change with their content, with `cache-control: max-age=0, must-revalidate`, so returning readers re-check every file. Add `Cache-Control: public, max-age=31536000, immutable` for `/assets/*` in `public/_headers`. |
| Compression                         | ✅ Production serves Brotli.                                                                                                                                                                                                                                        |

## Security and hosting

| Check                                         | Result                                                                                                                                                                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No secrets in the build                       | ✅ No GitHub, Notion, AWS, Slack or private-key patterns, and no email addresses, in `dist/`.                                                                                                                  |
| Security headers on production                | ✅ Content-Security-Policy (demos alone may be framed, for Notion), `nosniff`, a referrer policy and a permissions policy.                                                                                     |
| HTTPS only                                    | ❌ No `Strict-Transport-Security` header. Turn on HSTS and "Always Use HTTPS" in Cloudflare's SSL/TLS settings for the zone. Whether `http://` redirects today could not be told through this session's proxy. |
| `www.fakestory.music`                         | ✅ Redirects permanently (301) to the same path on `https://fakestory.music/`.                                                                                                                                 |
| Missing pages                                 | ✅ `https://fakestory.music/no-such-page/` answers 404 with the "Page not found" page.                                                                                                                         |
| Preview builds stay out of search             | ✅ They get a `robots.txt` that keeps search engines out (`scripts/robots.ts`).                                                                                                                                |
| Story content is not public in the repository | ✅ It lives in the private `acjay/fakestory-content`; builds read it with a read-only token.                                                                                                                   |

## Search engines

| Check                                                               | Result                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The site is verified with search engines, and they have the sitemap | ⬜ For Alan: verify `fakestory.music` in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters) (Cloudflare can add the DNS record Google asks for), then submit `https://fakestory.music/sitemap.xml` in each. They then report which pages are indexed, any crawl errors, and the searches that bring readers. `robots.txt` already names the sitemap. |

## Recovery

| Check                                                                            | Result                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Undoing a publish is documented                                                  | ✅ `docs/publishing.md`: revert the content PR's merge, and the pin goes back.                                                                                                                                                                                                 |
| A build without content access fails instead of publishing the placeholder story | ✅ Cloudflare's builds stop with an error naming `CONTENT_TOKEN` (seen while setting up the content repository).                                                                                                                                                               |
| A partial local `content/` is refetched                                          | ❌ `scripts/fetch-content.ts` skips the download whenever `content/.commit` names the pinned commit, even if `story.json` is missing, and the build then shows the placeholder story. This only affects local builds, since Cloudflare's start empty. Check for the files too. |
| Rolling back a code deploy                                                       | ⬜ Not exercised: revert the merge on `main`, or roll back to an earlier version in Cloudflare's dashboard (Worker → Deployments).                                                                                                                                             |

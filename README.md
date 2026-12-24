# The Fake Story of Music

This repo contains the software that backs [The Fake Story of Music](https://fakestory.music). The code is open source, for educational purposes. If you find use for it, I would appreciate a shoutout!

There are two major portions of this code:

- **CMS rendering engine:** I author the content in Notion as a single Notion page, and the rendering engine remixes the content into a static site hosted on Cloudflare Workers. See [docs/content-model.md](https://github.com/acjay/fakestory/blob/main/docs/content-model.md).
- **Interactive demos:** The source code of the interactive demos lives here. In Notion, I insert the demos as embed blocks. When the site is built, these blocks are replaced with the root React component of the demo indicated by the embed block's URL. The demos are also served at these URLs so that they continue to function as embeds in the Notion doc in my authorship process. See [docs/demos.md](https://github.com/acjay/fakestory/blob/main/docs/demos.md).

Updates to the site happen through GitOps in two ways:

- **Content updates:** The content is loaded from the Notion API using the [Create PR to update content](https://github.com/acjay/fakestory/actions/workflows/republish.yml) workflow. This runs the content import from Notion, saves the story (`story.json`, which drives the rendering engine) to a private content repository, and opens a PR to `main` that updates [`content.lock.json`](content.lock.json), the commit of it that builds use. This allows me to draft changes on the Notion page without unintentionally changing the published site. See [docs/publishing.md](https://github.com/acjay/fakestory/blob/main/docs/publishing.md).
- **Deploys:** Merges to `main` trigger Cloudflare to rebuild the workers, including code and story content. Generally, code and content changes should be shipped as independent PRs so that demos and other code features ship to be available before the content the depends on them. See [docs/hosting.md](https://github.com/acjay/fakestory/blob/main/docs/hosting.md).

---

> 🤖 **Agent-written.** The remainder of this document was written by an AI agent.

## Try the prototype

Requires Node 22.18 or later (scripts run as TypeScript via Node's built-in type stripping).

```sh
npm ci
npm test
npm run format:check
npm run build
npm run dev
```

Open the local URL printed by Vite. The story isn't in this repository: builds and `npm run content:pull` download the pinned commit of the private content repository into `content/` (with `CONTENT_TOKEN`, or your GitHub CLI login), and without access to it, the page shows **invented fixture text** (`src/fixture.ts`). Embeds of the rebuilt demos render in place; other embeds show a placeholder (see [docs/demos.md](docs/demos.md)). This is not the final design or a production renderer.

## Hosting and preview builds

The site runs on Cloudflare as a static Worker. `main` deploys to production, and every pull request gets its own preview build. Setup and day-to-day use are in [docs/hosting.md](docs/hosting.md). Running it, from secrets and alerts to troubleshooting and costs, is in [docs/operations.md](docs/operations.md).

## Import from Notion

### Set up access

1. At [notion.so/profile/integrations](https://www.notion.so/profile/integrations), create an **internal** integration with only the **Read content** and **Read comments** capabilities. Nothing else is needed: the import never writes to Notion.
2. Open the story page, choose ··· → **Connections**, and add the integration. Connect it to the story page only; it can then read that page and its subpages, nothing else.
3. Set `NOTION_API_TOKEN` (the integration's secret) and `NOTION_PAGE_ID` in your local shell or secrets manager. Never paste a token into a ticket, commit, or chat. For example, `read -s NOTION_API_TOKEN && export NOTION_API_TOKEN` keeps it out of your shell history.

### Rotate the token

Rotate it if it may have been exposed, or periodically:

1. On the integration's page at [notion.so/profile/integrations](https://www.notion.so/profile/integrations), refresh (regenerate) the secret. The old secret stops working immediately.
2. Replace `NOTION_API_TOKEN` wherever it's stored, and run the import once to confirm the new one works.
3. If a token was exposed, also check the integration still has only the capabilities and page connections listed above.

### Run the import locally

```sh
npm run import:notion
```

This read-only script fetches the page's block tree, its Markdown and the comments on anchored blocks, and writes the story to `content/story.json`, in the shape the reader renders. `content/` isn't committed here: `npm run content:pull` puts the pinned story back. Footnotes come from comments (see [the content-model notes](docs/content-model.md)). It prints progress, counts and problems by ID, not story text.

Temporary failures (rate limits, Notion server errors, dropped connections) are retried with backoff. Anything else, such as a wrong page ID or missing access, stops the import immediately.

**Incomplete imports are not saved.** If Notion's page Markdown is truncated or leaves out blocks, or a footnote can't be anchored to its text, the script lists the problems and exits with an error, leaving `content/story.json` unchanged. To save it anyway for a look (not for publishing):

```sh
npm run import:notion -- --allow-incomplete
```

To publish what you imported, use the workflow above, or save it to the content repository and pin it in a pull request here: its preview build shows the story, and merging publishes it. See [docs/publishing.md](docs/publishing.md).

## What is and isn't here

- The renderer understands a small subset of Notion-shaped blocks and rich text: paragraphs, headings, bulleted and numbered lists (including nested), tables, callouts (with emoji icons), synced blocks, columns, equations, quotes, dividers, embeds (the rebuilt demos render; others show a placeholder), images (downloaded by the import, with the caption as alt text), and links. Unsupported block types are visibly flagged.
- Footnotes render as a ♪ marker after the anchored text; hovering the text or marker highlights the anchor, and the marker opens the note. The importer builds them from Notion comments.
- Notion content is never published automatically: the import (by hand, or by the Create PR to update content workflow) opens a pull request, and only merging it publishes. Preview builds are public, so don't import anything you wouldn't want seen.
- See [the content-model notes](docs/content-model.md) for the API findings and remaining decisions.

## License

Everything in this repository is open source, under the [MIT License](LICENSE). The story isn't in it: its text, footnotes, glossary and images live in a private repository and, as shown on the site, are © 2026 Alan Johnson, all rights reserved.

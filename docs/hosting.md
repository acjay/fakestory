# Hosting and preview builds

> 🤖 **Agent-written.** This document was written by an AI agent.

The site is a static Cloudflare Worker: no server code, just the files `npm run build` produces in `dist/`, served by Cloudflare. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) connects it to GitHub:

- **`main` deploys to production**, at `https://fakestory.music`, and also at `https://fakestory.alanjay1.workers.dev`. It's public, open to search engines, and holds only what's in the repository: the reader with the story (fetched at the commit `content.lock.json` pins, see below), and the demos. Pages name `https://fakestory.music` as their canonical address, so searches list that one.
- **Every other branch gets a preview build** with its own URL, and pull requests get a comment linking to it. Previews are open to anyone with the link; they're kept out of search engines but aren't secret.

The story is read a section at a time, each at its own address (e.g. `/hertz-and-cents/`). After `vite build`, `scripts/prerender.ts` writes each section's page, already drawn, to `dist/<section>/index.html`, so it shows before the site's script loads; once loaded, the script switches between sections without loading another file.

Builds show the story from a private repository, [acjay/fakestory-content](https://github.com/acjay/fakestory-content), so that everything in this one is code under its license: see [The story's content](#the-storys-content) below. Without access to it, a build shows the invented fixture, `src/fixture.ts`. The Notion import runs on your own machine, and Cloudflare never gets a Notion token. Publishing a content change works like a code change: see [publishing.md](publishing.md).

## What's in the repository

- `wrangler.jsonc`: the Worker. Its `name` must match the Worker's name in Cloudflare (`fakestory`). Its `routes` attach the custom domain, `fakestory.music`, to production.
- `public/_headers`: HTTP headers for every page.
  - A strict Content Security Policy: only the site's own scripts, styles, fonts and images.
  - `frame-ancestors`: demo pages (`/demos/*`) may be embedded anywhere, which Notion needs; every other page may only be framed by the site itself.
- `public/robots.txt`: lets every crawler in, search engines included; Cloudflare adds its own rules above it to keep AI training crawlers out. Preview builds get a robots.txt that keeps search engines out instead, but still lets in the link-preview fetchers of chat and social apps (`scripts/robots.ts`). There's deliberately no `X-Robots-Tag: noindex` header: Telegram makes no link preview for a page that sends one.
- Link previews: every page carries Open Graph tags (title, description, address, image), written by the build for the story's pages (`src/shareTags.ts`) and fixed in `all/index.html` and `demos/index.html`. The image is `public/share.png`, rendered from `scripts/share-image.html` by `scripts/share-image.ts`. Apps cache previews, sometimes for days: Telegram's [@WebpageBot](https://t.me/WebpageBot) refreshes one, as do Facebook's [Sharing Debugger](https://developers.facebook.com/tools/debug/) and LinkedIn's [Post Inspector](https://www.linkedin.com/post-inspector/).
- Icons: `public/favicon.ico`, `icon-192.png` and `apple-touch-icon.png`, the header's ♫ mark, rendered from `scripts/icon.html` by `scripts/icons.ts` (run it after changing the HTML; it needs Playwright, like `scripts/share-image.ts`). The build links every page to them (`scripts/siteIcons.ts`).
- Unknown addresses get the reader's "Page not found" page, with its header and menus, and a 404 status: the build writes it to `dist/404.html`, and `wrangler.jsonc`'s `not_found_handling` serves it.
- The build writes `dist/sitemap.xml`, listing every page of the story by its own address, and production's `robots.txt` points search engines to it.
- `.node-version`: the Node version builds use (22.18 or later, for the TypeScript build scripts).

## One-time setup in Cloudflare

You need a Cloudflare account; the free plan is enough (see Costs below).

### 1. Connect the repository

1. In the Cloudflare dashboard, go to **Workers & Pages**, choose **Create**, then **Import a repository**, and connect GitHub if asked.
2. Choose `acjay/fakestory`. On **Set up your application**:
   - **Project name:** `fakestory` (must match `name` in `wrangler.jsonc`).
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy` (production, from `main`)
   - **Preview command:** `npx wrangler preview`, the default. It creates one named preview per branch, whose URL stays the same as the branch gets new commits. Worker Previews is in open beta; if it misbehaves, `npx wrangler versions upload` is the older, stable alternative (a new URL for every upload).
   - **Enable Preview builds:** on.
   - **Protect with Cloudflare Access:** optional. Leave it off for open previews, or turn it on to require sign-in (free for up to 50 users), then limit the policy to your email address.
3. Add one build secret, `CONTENT_TOKEN`, as described in [The story's content](#the-storys-content). Never add a Notion token.
4. Deploy. The first production build runs from `main`.

### 2. The production addresses

Production is at `https://fakestory.music`, a [Custom Domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) set in `wrangler.jsonc`, and also at `https://fakestory.alanjay1.workers.dev`.

Both hosts are listed in `DEMO_HOSTS` in `src/demos/registry.ts`. Story embeds pointing at either (e.g. `https://fakestory.music/demos/harmonic-tone/`) render as demos in every build, including previews, which have other hosts. Embed new demos from `fakestory.music`; embeds made earlier on workers.dev keep working.

Preview URLs stay on workers.dev: `https://<branch>-fakestory.alanjay1.workers.dev`. They keep the same URL as the branch gets new commits. The custom domain is production only.

### 3. The custom domain (one time)

Cloudflare can only attach a domain to a Worker once the domain's DNS is on Cloudflare, in the same account. `fakestory.music` is registered elsewhere, so:

1. **Add the domain to Cloudflare.** In the dashboard, choose **Add a domain** (or **Add a site**), enter `fakestory.music`, and pick the **Free** plan.
2. **Remove imported records for the domain itself.** Cloudflare copies the domain's existing DNS records. Delete any `A`, `AAAA` or `CNAME` record for `fakestory.music` itself, e.g. the registrar's parking page: a Custom Domain can't be created over an existing record. Keep anything else, like `MX` records for email.
3. **Switch the nameservers.** At the registrar, replace the domain's nameservers with the two Cloudflare shows. Wait until Cloudflare marks the domain **Active**; this usually takes minutes, sometimes hours.
4. **Deploy.** Merge to `main` (or re-run the latest production build). The deploy attaches `fakestory.music` to the Worker, and Cloudflare creates its DNS record and certificate. Until the domain is active in the account, production deploys fail; the site that's live stays as it was.
5. **Optional: `www`.** To send `www.fakestory.music` to the same site, add a **Redirect Rule** for that zone: the dashboard's "Redirect from WWW to root" template, with a proxied DNS record for `www`.

## Day to day

- Open a pull request: Cloudflare builds it and comments with the preview URL.
- Merge to `main`: production updates.
- A failed build doesn't replace what's live.

## Checking locally

`npm run build`, then `npx wrangler dev` serves `dist/` exactly as Cloudflare will, including `public/_headers`.

## Costs

Everything here fits the free plans (as of November 2026; check Cloudflare's current pricing pages):

- **Workers:** requests for static files are free and unlimited.
- **Builds:** 500 a month across the account, one at a time. Every push to a pull request branch is one build.
- **Access** (optional sign-in for previews): free for up to 50 users.

The custom domain costs only its registration: Cloudflare's DNS, certificate and Custom Domains are free. The domains' costs and renewal dates are in [operations.md](operations.md#costs-and-renewals).

## The story's content

The story's text and images live in a private repository, [acjay/fakestory-content](https://github.com/acjay/fakestory-content), which isn't covered by this repository's license. `content.lock.json` pins the commit of it that builds use:

```json
{ "repository": "acjay/fakestory-content", "commit": "<full commit hash>" }
```

Before every build, `scripts/fetch-content.ts` downloads that commit's `story.json`, `story.md` and `images/` into `content/`, skipping it if `content/` already holds that commit. Run it yourself with `npm run content:pull`. `content/` isn't committed here. A local `npm run import:notion` replaces it, and the next build or `content:pull` puts the pinned story back.

It reads the content repository with `CONTENT_TOKEN` if it's set, or else your GitHub CLI login (`gh auth token`). If it can't fetch the content, Cloudflare's builds fail, so they never publish stale content or the fixture; builds elsewhere carry on with a warning.

**Setting up `CONTENT_TOKEN` (one time):**

1. On GitHub, go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens** and choose **Generate new token**.
2. **Repository access:** _Only select repositories_, and choose `acjay/fakestory-content`.
3. **Permissions:** _Contents_, **Read-only**. Nothing else.
4. Pick an expiry, and generate the token.
5. In the Cloudflare dashboard, open the `fakestory` Worker, then **Settings → Build → Variables and secrets**. Add `CONTENT_TOKEN` as a **secret** with the token as its value. It applies to production and preview builds.

**Branches that already have a preview keep their own build settings.** Each branch's preview build copies **Previews Base** when it's first created, and keeps that copy: a variable added to Previews Base later doesn't reach it. For such a branch (e.g. `content/notion`), open the Worker's branch (the branch picker at the top of its page), then **Settings → Builds → Variables and secrets**, and add `CONTENT_TOKEN` there too. A build that's missing it fails with a message naming `CONTENT_TOKEN`, followed by the names of the environment variables it did get.

When the token expires, builds fail with a message naming `CONTENT_TOKEN`. Make a new one the same way and replace the secret.

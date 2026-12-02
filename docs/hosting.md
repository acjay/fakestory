# Hosting and preview builds

> 🤖 **Agent-written.** This document was written by an AI agent.

The site is a Cloudflare Worker: the files `npm run build` produces in `dist/`, served by Cloudflare, and a small Worker (`worker/`) for the comments API under `/api/`, with its own database (see [comments.md](comments.md)). Every other request goes straight to the files. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) connects it to GitHub:

- **`main` deploys to production**, at `https://fakestory.music`, and also at `https://fakestory.alanjay1.workers.dev`. It's public, open to search engines, and holds only what's in the repository: the reader with the story committed in `content/`, and the demos. Pages name `https://fakestory.music` as their canonical address, so searches list that one.
- **Every other branch gets a preview build** with its own URL, and pull requests get a comment linking to it. Previews are open to anyone with the link; they're kept out of search engines but aren't secret.

The story is read a section at a time, each at its own address (e.g. `/hertz-and-cents/`). After `vite build`, `scripts/prerender.ts` writes each section's page, already drawn, to `dist/<section>/index.html`, so it shows before the site's script loads; once loaded, the script switches between sections without loading another file.

Builds show the story committed in `content/story.json` (or the invented fixture before the first import). The Notion import runs on your own machine, and Cloudflare never gets a Notion token. Publishing a content change works like a code change: see [publishing.md](publishing.md).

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
3. Don't add any build variables or secrets. The build doesn't need any; in particular, never add a Notion token.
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

## Day to day## Day to day

- Open a pull request: Cloudflare builds it and comments with the preview URL.
- Merge to `main`: production updates.
- A failed build doesn't replace what's live.

## Checking locally

`npm run build`, then `npx wrangler dev` serves `dist/` exactly as Cloudflare will, including `public/_headers`.

## Costs

Everything here fits the free plans (as of November 2026; check Cloudflare's current pricing pages):

- **Workers:** requests for static files are free and unlimited. The comments API's requests run the Worker, well within the free allowance.
- **Email** (comments' sign-in links): Cloudflare's Email Service, which needs the Workers Paid plan (see [comments.md](comments.md)).
- **D1** (the comments database): within the free allowance at this size.
- **Builds:** 500 a month across the account, one at a time. Every push to a pull request branch is one build.
- **Access** (optional sign-in for previews): free for up to 50 users.

The custom domain costs only its registration: Cloudflare's DNS, certificate and Custom Domains are free.

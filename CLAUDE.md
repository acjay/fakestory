# Notes for AI agents

> 🤖 **Agent-written.** This document was written by an AI agent.

## Project settings

The shared workflow (below) refers to these.

- **Preview URL:** `https://<branch>-fakestory.alanjay1.workers.dev`. Cloudflare builds every pushed branch; its bot comments with the link, but sometimes doesn't.
- **Screenshots repository:** [acjay/fakestory-screenshots](https://github.com/acjay/fakestory-screenshots)
- **Default branch:** `main`
- **Build:** `npm run build`. It type-checks, builds with Vite and prerenders every page into `dist/`. `vite build` alone skips the prerendering. To keep two builds side by side for a comparison, copy `dist/` elsewhere after each.
- **Serve a build:** `npx vite preview --outDir <dir> --port <port>`
- **Content:** the story isn't in this repository. Builds and `npm run content:pull` fetch the commit of the private [acjay/fakestory-content](https://github.com/acjay/fakestory-content) that `content.lock.json` pins into `content/` (ignored by git). Without access, builds show the invented fixture (`src/fixture.ts`).
- **Format:** `npm run format` (Prettier). **Type-check:** `npx tsc --noEmit -p .` **Test:** `npx vitest run`

## Demos

Every demo in `src/demos/registry.ts`, and every variant, has a `released` date (YYYY-MM-DD). The demo index's newest-first view (`/demos/?view=newest`) uses it; the author picks up new URLs to embed there.

- Give a new demo or variant today's date.
- When you change a variant's query or title (its URL), bump its date to today too, so it comes back to the top.

## Shared workflow

This project follows the workflow shared across projects, from [acjay/devops](https://github.com/acjay/devops), copied into `.claude/` by its sync script:

@.claude/devops/WORKFLOW.md

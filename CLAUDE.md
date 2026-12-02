# Notes for AI agents

> 🤖 **Agent-written.** This document was written by an AI agent.

## Mark agent-written documents

Any document an agent writes, in this repository or in Notion, starts with a small header saying so, right below its title:

- Markdown in the repo: `> 🤖 **Agent-written.** This document was written by an AI agent.`
- Notion pages: a gray line at the top of the page, `🤖 Agent-written: this page was written by an AI agent.`

Keep the header when editing such a document. Don't add it to documents a person wrote.

## Pull requests

When new work builds on another pull request that hasn't merged yet, open a stacked pull request: target the earlier pull request's branch, not `main`, so its diff shows only the new work. Keep it up to date by merging the base branch into it, not by rebasing or force-pushing. Once the base merges, the stacked pull request targets `main`.

Start every pull request description with its preview build's URL, `**Preview:** https://<branch>-fakestory.alanjay1.workers.dev`, where `<branch>` is the branch name, lowercased, with other characters than letters and digits turned into `-`. Cloudflare's bot comments with the link, but sometimes doesn't.

## Screenshots in pull requests

When you take screenshots of a change, put them in the pull request's description. Store them in [acjay/fakestory-screenshots](https://github.com/acjay/fakestory-screenshots), one folder per pull request (`pr-<number>/`), and link them by raw URL (`https://raw.githubusercontent.com/acjay/fakestory-screenshots/main/pr-<number>/<name>.png`). Don't add screenshots to this repository or its branches: Cloudflare builds every pushed branch here, which uses build quota, while the screenshots repository isn't connected to Cloudflare. Commit messages there shouldn't mention pull request numbers, so those commits stay out of pull request timelines.

## Code style

Format with Prettier (`npm run format`). Favor readable code: blank lines between steps, descriptive names, and brief comments on intent. In regular expressions, name capture groups (`(?<letter>[A-G])`) and read them by name; use `(?:…)` for groups that only group. `replaceMatches` in `src/regex.ts` gives a `.replace` callback the groups by name. Give a pattern that does real work examples of what it matches and doesn't with `withExamples` (also in `src/regex.ts`), right where it's defined; `tests/regex-examples.test.ts` checks them all. Tiny, obvious patterns (`/\s+/`, `/-/g`) don't need them.

## Demos

Every demo in `src/demos/registry.ts`, and every variant, has a `released` date (YYYY-MM-DD) for the demo index's newest-first view (`/demos/?view=newest`), where the author picks up new URLs to embed. Give a new demo or variant today's date, and when you change a variant's query or title (its URL), bump its date to today too, so it comes back to the top.

# Operations

> 🤖 **Agent-written.** This document was written by an AI agent.

How the site is run day to day: the accounts behind it, its secrets, what tells you when something breaks, what to do about it, and what it costs. The details of each part are in [hosting.md](hosting.md) (Cloudflare and the content token), [publishing.md](publishing.md) (the import and publishing) and the [README](../README.md) (local setup and the Notion token).

## Accounts

All of them are Alan's.

| Service      | What it does                                                                                                                                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub       | This repository (public, open source), the private content repository [acjay/fakestory-content](https://github.com/acjay/fakestory-content), and the Actions that import the story and check the site.            |
| Cloudflare   | The `fakestory` Worker: builds every branch, serves production at fakestory.music and previews at `*-fakestory.alanjay1.workers.dev`. Also DNS, the certificate, HSTS and the `www` redirect for fakestory.music. |
| Notion       | Where the story is written. An internal integration with read-only access to the story page lets the import read it.                                                                                              |
| name.com     | Registrar for fakestory.music and fakestoryofmusic.com.                                                                                                                                                           |
| Google, Bing | Search Console and Webmaster Tools: fakestory.music is verified in both, with its sitemap submitted.                                                                                                              |
| Ko-fi        | The Support button's page.                                                                                                                                                                                        |

## Secrets

None of them are in either repository.

| Secret               | Where it lives                                                                                                                 | What it is for                                                | Expires                      | To replace it                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `NOTION_TOKEN`       | This repository's Actions secrets (and `NOTION_API_TOKEN` in your shell, to run locally)                                       | The import reads the story from Notion.                       | Never (internal integration) | Regenerate it on the integration's page in Notion; see the README's "Rotate the token".                                  |
| `CONTENT_DEPLOY_KEY` | This repository's Actions secrets; its public half is a deploy key on the content repository                                   | The import saves the story to the content repository.         | Never                        | Make a new key pair; see [publishing.md](publishing.md#updating-content-from-github).                                    |
| `CONTENT_TOKEN`      | Cloudflare: the Worker's build variables, for production, Previews Base, and any branch that had a preview before it was added | Builds download the pinned story from the content repository. | Never (set without expiry)   | A new fine-grained token, Contents read-only on the content repository; see [hosting.md](hosting.md#the-storys-content). |

## What tells you something is wrong

| What breaks                                                                                             | How you hear                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| The import fails (a problem in Notion, an expired or revoked token)                                     | GitHub emails you about the failed run of **Create PR to update content**, which runs on every merge to main and nightly.                        |
| A pull request's preview build fails                                                                    | The Cloudflare check on the pull request turns red.                                                                                              |
| The production build fails                                                                              | The merged pull request gets the `deploy failed` label, and the next **Health check** run fails, so GitHub emails you. What was live stays live. |
| The site stops answering, serves the fixture, loses a redirect or HSTS, or its certificate nears expiry | The daily **Health check** run fails (`.github/workflows/health-check.yml`, which runs `scripts/health-check.sh`), and GitHub emails you.        |

Nothing collects errors from readers' browsers. Failure messages name addresses, block IDs and status codes. The import's problem messages can quote a few words of the story, such as a `Dynamic:` expression, in the run's public log.

## When something fails

| Symptom                                                                    | Likely cause and fix                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A build fails with "Couldn't fetch the story's content … no CONTENT_TOKEN" | The build did not get `CONTENT_TOKEN`. For a branch that had a preview before the token was added, add it to that branch's own build variables in Cloudflare ([hosting.md](hosting.md#the-storys-content)). Retrying a build reuses its old settings: push a commit instead. |
| A build fails fetching the content with 401 or 404                         | `CONTENT_TOKEN` was revoked, or cannot read the content repository. Make a new one.                                                                                                                                                                                          |
| The import run fails with "Problem: …" lines                               | Something in Notion the import cannot publish, such as a footnote it cannot place or an expression it does not understand. Each line links to its block in Notion. Fix it there, and run the workflow again.                                                                 |
| The import run fails pushing to the content repository                     | `CONTENT_DEPLOY_KEY` is missing, or its deploy key was removed or lacks write access.                                                                                                                                                                                        |
| The import run fails with 401 from Notion                                  | `NOTION_TOKEN` was regenerated or the integration lost its connection to the story page.                                                                                                                                                                                     |
| A content pull request cannot be merged: **Demo addresses** fails          | The story embeds a demo that main does not have yet. Its comment says which, and why; merge the demo's pull request first.                                                                                                                                                   |
| The live site shows the invented fixture text                              | Should not happen: Cloudflare's builds stop if they cannot fetch the content. Check the latest build of main's log.                                                                                                                                                          |
| Something wrong went live                                                  | Revert the merge on GitHub: production rebuilds from the previous state in a few minutes ([publishing.md](publishing.md#steps-by-hand)).                                                                                                                                     |

## Costs and renewals

As of December 2026.

| Item                 | Cost                                            | Renews                |
| -------------------- | ----------------------------------------------- | --------------------- |
| fakestory.music      | $74.99 a year, at name.com                      | February 7, each year |
| fakestoryofmusic.com | $21.99 a year, at name.com                      | February 7, each year |
| Cloudflare           | Free plan                                       |                       |
| GitHub               | Free (Actions are free for a public repository) |                       |
| Notion               | Alan's existing plan                            |                       |

Turn on auto-renew for both domains at name.com, or set a reminder before February 7.

**Free plan limits to keep an eye on** (check Cloudflare's and GitHub's current pricing pages; these were true in November 2026):

- **Cloudflare builds:** 500 a month for the account, one at a time. Every push to any branch is one build, and so is each content pull request update. Cloudflare's dashboard shows how many have been used.
- **Cloudflare Workers:** requests for static files are free and unlimited.
- **GitHub Actions:** unlimited minutes for a public repository. This repository's scheduled runs are the nightly import and the daily health check; GitHub turns off scheduled workflows in a public repository with no activity for 60 days; re-enable them from the Actions tab.
- **Notion API:** about three requests a second, which the import already paces itself to.

## Second domain: fakestoryofmusic.com

It should redirect every address to the same path on https://fakestory.music. To set it up in Cloudflare (free), so that it gets HTTPS like the main domain:

1. In Cloudflare, **Add a domain**: `fakestoryofmusic.com`, on the Free plan. Cloudflare lists two nameservers.
2. At name.com, set the domain's nameservers to those two. It can take a few hours to take effect.
3. In the new zone's **DNS**, add two proxied records (orange cloud): `A` for `@` pointing at `192.0.2.1`, and `CNAME` for `www` pointing at `fakestoryofmusic.com`. The address is a placeholder: Cloudflare answers these requests itself and never contacts it.
4. In **Rules → Redirect Rules**, create a rule: for all incoming requests, a dynamic redirect to `concat("https://fakestory.music", http.request.uri.path)`, status 301, keeping the query string.
5. In **SSL/TLS**, turn on **Always Use HTTPS**.

Then `https://fakestoryofmusic.com/3-s-a-crowd/` should land on `https://fakestory.music/3-s-a-crowd/`. Once it does, add it to the redirects that `scripts/health-check.sh` checks.

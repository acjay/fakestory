/**
 * The content pull request's demo addresses: labels, a comment, and a
 * "Demo addresses" status that holds up the merge while the story uses a
 * demo main doesn't have (see scripts/demoUrls.ts).
 *
 * Run by scripts/republish-pr.sh after the import, with the pull request's
 * number and head commit as arguments, the comment's first line in COMMENT,
 * and GITHUB_TOKEN and GITHUB_REPOSITORY set. The import leaves what it
 * found in demo-urls.json.
 *
 * The results go in one comment, edited in place on every run, rather than a
 * new comment each time.
 *
 * - Any broken address: label "broken demo URLs", the status fails, and
 *   the comment says why and what to do.
 * - Any stale one (works on the site, but not at fakestory.music): label
 *   "stale demo URLs", listed to fix in Notion.
 * Each is linked to its block in Notion.
 */
import { existsSync, readFileSync } from 'node:fs';

import { explainDemoUrl, isBroken, type DemoUrl } from './demoUrls.ts';
import { createGitHub } from './github.ts';

export const LABELS = {
  stale: {
    name: 'stale demo URLs',
    color: 'd93f0b',
    description: 'The story in Notion has demo addresses that aren’t at fakestory.music',
  },
  broken: {
    name: 'broken demo URLs',
    color: 'b60205',
    description: 'The story uses demos that main doesn’t have',
  },
};

export const STATUS_CONTEXT = 'Demo addresses';

/** Marks the comment this script keeps up to date, so each run finds and edits it. */
export const COMMENT_MARKER = '<!-- content-pr-status -->';

export type FoundDemoUrl = DemoUrl & { link: string | null };

/** The comment: its first line, then the broken addresses, then the ones that only need updating in Notion. */
export function commentMarkdown(lead: string, found: FoundDemoUrl[]): string {
  const item = (each: FoundDemoUrl) =>
    // The address as plain text, and the link to its block in Notion said outright: on the
    // address, it looked like a link to the demo.
    `- \`${each.where}\`${each.link ? ` (**[open its block in Notion](${each.link})**)` : ''}: ${explainDemoUrl(each)}` +
    (each.kind === 'stale' ? `:\n  \`${each.siteUrl}\`` : '.');

  const broken = found.filter(isBroken);
  const stale = found.filter((each) => !isBroken(each));
  const sections = [COMMENT_MARKER + '\n' + lead];

  if (broken.length > 0) {
    sections.push(
      `**❌ Broken demo addresses: don't merge yet.** Main doesn't have the demo ${broken.length === 1 ? 'this uses' : 'these use'}, ` +
        "so the site wouldn't draw it as intended. Each says why, and what to do:\n\n" +
        broken.map(item).join('\n'),
    );
  }
  if (stale.length > 0) {
    sections.push(
      '**Demo addresses to update in Notion.** The site draws these, but Notion’s own embeds load the address, ' +
        'so change each one in Notion to the address given, to clear the label:\n\n' +
        stale.map(item).join('\n'),
    );
  }

  return sections.join('\n\n');
}

/** The status for what was found: whether the story's demos are all on main. */
export function demoStatus(found: DemoUrl[]): { state: 'success' | 'failure'; description: string } {
  const broken = found.filter(isBroken).length;
  return broken > 0
    ? {
        state: 'failure',
        description: `${broken} demo ${broken === 1 ? 'address uses a demo' : 'addresses use demos'} main doesn’t have: see the comment`,
      }
    : { state: 'success', description: 'Main has every demo the story uses' };
}

async function main() {
  const [number, sha] = process.argv.slice(2);
  const { GITHUB_TOKEN, GITHUB_REPOSITORY, COMMENT = '' } = process.env;
  if (!number || !sha || !GITHUB_TOKEN || !GITHUB_REPOSITORY) {
    throw new Error('Usage: node scripts/demoUrlStatus.ts <pull request number> <head commit>, with GITHUB_TOKEN set.');
  }

  const github = createGitHub(GITHUB_TOKEN, GITHUB_REPOSITORY);
  const found: FoundDemoUrl[] = existsSync('demo-urls.json') ? JSON.parse(readFileSync('demo-urls.json', 'utf8')) : [];

  for (const [label, applies] of [
    [LABELS.stale, found.some((each) => !isBroken(each))],
    [LABELS.broken, found.some(isBroken)],
  ] as const) {
    if (applies) {
      await github.addLabel(Number(number), label);
    } else {
      await github.removeLabel(Number(number), label.name);
    }
  }

  // One comment, kept up to date: edit the one an earlier run left, or start it.
  const body = commentMarkdown(COMMENT, found);
  type Comment = { id: number; body?: string; html_url: string };
  const comments = await github.all<Comment>(`/issues/${number}/comments`);
  const existing = comments.find((each) => each.body?.includes(COMMENT_MARKER));
  const comment = existing
    ? await github.call<Comment>('PATCH', `/issues/comments/${existing.id}`, { body })
    : await github.call<Comment>('POST', `/issues/${number}/comments`, { body });

  const { state, description } = demoStatus(found);
  await github.call('POST', `/statuses/${sha}`, {
    state,
    context: STATUS_CONTEXT,
    description,
    target_url: comment.html_url,
  });

  if (state === 'failure') {
    console.error(`${description}: ${comment.html_url}`);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await main();
}

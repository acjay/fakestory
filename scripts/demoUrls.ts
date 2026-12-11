/**
 * Demo addresses in the story that aren't at fakestory.music.
 *
 * A new demo can be tried in the story before its code merges: embed its
 * preview build's address (e.g. https://adding-sharps-fakestory.alanjay1.workers.dev/demos/…).
 * That address stops working once the preview build goes, usually after the
 * pull request merges. So the import settles such addresses: once their
 * pull request has merged, the snapshot gets the same address at
 * fakestory.music, where the merged code now is. The production build's
 * old workers.dev address always gets fakestory.music.
 *
 * Every address that isn't at fakestory.music is reported, settled or not,
 * so it can be fixed in Notion: the content pull request gets a label. One
 * that can't be settled is broken: its code isn't on main, so publishing it
 * would embed a preview build that will go. That fails the content pull
 * request's "Demo addresses" status, with why (see scripts/demoUrlStatus.ts).
 */
import type { Block, RichText } from '../src/model.ts';
import { withExamples } from '../src/regex.ts';

export const SITE = 'https://fakestory.music';

// Our builds on workers.dev: production (no branch), or a branch's preview build.
const BUILD_HOST = withExamples(/^(?:(?<branch>[a-z0-9-]+)-)?fakestory\.alanjay1\.workers\.dev$/, {
  matches: {
    'fakestory.alanjay1.workers.dev': { branch: undefined },
    'adding-sharps-fakestory.alanjay1.workers.dev': { branch: 'adding-sharps' },
    'content-notion-fakestory.alanjay1.workers.dev': { branch: 'content-notion' },
  },
  rejects: ['fakestory.music', 'fakestory.alanjay1.workers.dev.evil.com', 'other.alanjay1.workers.dev'],
});

/** A branch's name as its preview build's address has it: lowercase, with anything but letters and digits as `-`. */
export function branchAlias(branch: string): string {
  return branch.toLowerCase().replace(/[^a-z0-9]/g, '-');
}

export type Pull = {
  number: number;
  state: string;
  merged_at: string | null;
  merge_commit_sha?: string | null;
  head: { ref: string };
  base: { ref: string };
};

export type DemoUrl = {
  block: string;
  /** Host and path only: the query can hold captions, and the import's report never shows story text. */
  where: string;
  /** What became of it in the snapshot. */
  outcome:
    | {
        kind: 'settled';
        why: 'production' | 'merged';
        pull?: number;
        /** For a merged one: the commit that brought its code to main. Live once the site's build includes it. */
        mainCommit?: string;
      }
    | {
        kind: 'kept';
        why: 'open' | 'not on main' | 'closed' | 'no pull request' | 'unchecked';
        pull?: number;
        /** For one merged into another branch: the first branch down its stack that isn't merged. */
        waitingOn?: { branch: string; pull?: number };
      };
};

/** An address whose code isn't on main, so it would stop working once published. */
export function isBroken(found: DemoUrl): boolean {
  return found.outcome.kind === 'kept';
}

/**
 * The blocks, with each settleable address at fakestory.music, and every
 * address on our workers.dev builds that was found. `pulls` is null when
 * GitHub couldn't be asked: preview addresses are then kept as they are.
 */
export function settleDemoUrls(blocks: Block[], pulls: Pull[] | null): { blocks: Block[]; found: DemoUrl[] } {
  const found: DemoUrl[] = [];

  const settle = (url: string, block: string): string => {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return url;
    }

    const host = parsed.host.match(BUILD_HOST);
    if (!host) {
      return url;
    }

    const where = `${parsed.host}${parsed.pathname}`;
    const atSite = `${SITE}${parsed.pathname}${parsed.search}${parsed.hash}`;
    const branch = host.groups?.branch;

    if (!branch || branch === 'main') {
      found.push({ block, where, outcome: { kind: 'settled', why: 'production' } });
      return atSite;
    }
    if (!pulls) {
      found.push({ block, where, outcome: { kind: 'kept', why: 'unchecked' } });
      return url;
    }

    const pull = pullForBranch(pulls, branch);
    const intoMain = pull ? mergeIntoMain(pull, pulls) : null;
    if (pull && intoMain) {
      const mainCommit = intoMain.merge_commit_sha ?? undefined;
      found.push({
        block,
        where,
        outcome: { kind: 'settled', why: 'merged', pull: pull.number, ...(mainCommit ? { mainCommit } : {}) },
      });
      return atSite;
    }

    const why = !pull ? 'no pull request' : pull.state === 'open' ? 'open' : pull.merged_at ? 'not on main' : 'closed';
    const waitingOn = why === 'not on main' && pull ? unmergedBase(pull, pulls) : undefined;
    found.push({
      block,
      where,
      outcome: { kind: 'kept', why, pull: pull?.number, ...(waitingOn ? { waitingOn } : {}) },
    });
    return url;
  };

  const settleText = (runs: RichText[], block: string): RichText[] =>
    runs.map((run) => {
      const url = run.text?.link?.url ?? run.href;
      if (!url) {
        return run;
      }
      const settled = settle(url, block);
      if (settled === url) {
        return run;
      }
      return {
        ...run,
        ...(run.href ? { href: settled } : {}),
        ...(run.text?.link ? { text: { ...run.text, link: { url: settled } } } : {}),
      };
    });

  const visit = (tree: Block[]): Block[] =>
    tree.map((block) => {
      let next: Block = block;

      const content = block[block.type] as { url?: string; rich_text?: RichText[]; caption?: RichText[] } | undefined;
      if (content) {
        const updated = { ...content };
        if (block.type === 'embed' && typeof content.url === 'string') {
          updated.url = settle(content.url, block.id);
        }
        if (content.rich_text) {
          updated.rich_text = settleText(content.rich_text, block.id);
        }
        if (content.caption) {
          updated.caption = settleText(content.caption, block.id);
        }
        next = { ...block, [block.type]: updated };
      }

      return block.children ? { ...next, children: visit(block.children) } : next;
    });

  return { blocks: visit(blocks), found };
}

/**
 * How a pull request's code reached main, if it has: the pull request
 * itself, merged into main, or the one down its stack that merged its
 * branch into main. Null if it isn't on main.
 */
function mergeIntoMain(pull: Pull, pulls: Pull[], depth = 0): Pull | null {
  if (!pull.merged_at || depth > 20) {
    return null;
  }
  if (pull.base.ref === 'main') {
    return pull;
  }
  const base = mergedPullForRef(pulls, pull.base.ref);
  return base ? mergeIntoMain(base, pulls, depth + 1) : null;
}

/** The merged pull request's branch for `branch`, if any: the newest. */
function mergedPullForRef(pulls: Pull[], branch: string): Pull | undefined {
  return pulls.filter((other) => other.head.ref === branch && other.merged_at).sort((a, b) => b.number - a.number)[0];
}

/** Down a merged pull request's stack, the first branch that hasn't merged, and its open pull request, if any. */
function unmergedBase(pull: Pull, pulls: Pull[]): { branch: string; pull?: number } {
  let current = pull;
  for (let depth = 0; depth < 20; depth++) {
    const base = mergedPullForRef(pulls, current.base.ref);
    if (!base) {
      break;
    }
    current = base;
  }
  const open = pulls.find((other) => other.head.ref === current.base.ref && other.state === 'open');
  return { branch: current.base.ref, ...(open ? { pull: open.number } : {}) };
}

/** The branch's pull request: an open one, else the newest. */
function pullForBranch(pulls: Pull[], alias: string): Pull | undefined {
  const matching = pulls.filter((pull) => branchAlias(pull.head.ref) === alias).sort((a, b) => b.number - a.number);
  return matching.find((pull) => pull.state === 'open') ?? matching[0];
}

/** Every pull request in the repository, or null if GitHub doesn't answer. A token is optional for a public one. */
export async function fetchPulls(repository: string, token?: string, fetchImpl = fetch): Promise<Pull[] | null> {
  const pulls: Pull[] = [];
  try {
    for (let page = 1; ; page++) {
      const response = await fetchImpl(
        `https://api.github.com/repos/${repository}/pulls?state=all&per_page=100&page=${page}`,
        {
          headers: {
            accept: 'application/vnd.github+json',
            'user-agent': 'fakestory-import',
            ...(token ? { authorization: `Bearer ${token}` } : {}),
          },
        },
      );
      if (!response.ok) {
        return null;
      }
      const batch = (await response.json()) as Pull[];
      pulls.push(...batch);
      if (batch.length < 100) {
        return pulls;
      }
    }
  } catch {
    return null;
  }
}

/** What became of an address, and why: for a broken one, also what to do about it. */
export function explainDemoUrl({ outcome }: DemoUrl): string {
  const pull = outcome.pull ? `#${outcome.pull}` : '';
  switch (outcome.why) {
    case 'production':
      return 'the old production address; published at fakestory.music';
    case 'merged':
      return `${pull} merged into main; published at fakestory.music`;
    case 'open':
      return (
        `broken: ${pull} isn’t merged yet, so its code isn’t on fakestory.music, and its preview build goes once it ` +
        'merges. Merge it into main: the import then runs again and moves this address to fakestory.music'
      );
    case 'not on main': {
      const waiting = outcome.kind === 'kept' ? outcome.waitingOn : undefined;
      const base = waiting ? `\`${waiting.branch}\`${waiting.pull ? ` (#${waiting.pull})` : ''}` : 'another branch';
      return (
        `broken: ${pull} was merged into ${base}, not into main, so its code isn’t on fakestory.music and its ` +
        `preview build is gone. Merge ${waiting?.pull ? `#${waiting.pull}` : 'that branch'} into main (and anything ` +
        'it’s stacked on), or embed the preview build of a pull request that’s still open'
      );
    }
    case 'closed':
      return (
        `broken: ${pull} was closed without merging, so its code will never be on fakestory.music. ` +
        'Embed a demo that’s on fakestory.music, or reopen the pull request'
      );
    case 'no pull request':
      return (
        'broken: no pull request has this preview build’s branch, so its code won’t reach fakestory.music. ' +
        'Open one for the branch, or embed a demo that’s on fakestory.music'
      );
    case 'unchecked':
      return 'broken: GitHub didn’t answer, so it couldn’t be checked. Run the import again';
  }
}

/** One line per address, for the import's log. */
export function describeDemoUrl(found: DemoUrl): string {
  return `${found.where} (${explainDemoUrl(found)})`;
}

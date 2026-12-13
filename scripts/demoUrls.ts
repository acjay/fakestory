/**
 * Whether every demo the story uses is on main.
 *
 * The site never loads an embed's address: it reads the demo's name and
 * settings from it and draws that demo with its own code (see
 * src/demos/registry.ts), at any of our hosts, preview builds included (see
 * src/demos/demoHosts.ts). Content and code deploy together, as one build
 * of main. So what matters is whether main has each demo:
 *
 * - An address on a preview build: its pull request must be on main. Until
 *   then, the site would draw main's older version of the demo, or none.
 * - Any of our addresses: main must have a demo by that name.
 *
 * An address that fails either is broken, and holds up the content pull
 * request (see scripts/demoUrlStatus.ts), with why. One that works on the
 * site but not at fakestory.music is stale: Notion's own embeds do load the
 * address, and a preview build's goes once its pull request merges. Stale
 * ones are flagged, to fix in Notion.
 *
 * The import runs this, on main's code, and the content pull request then
 * shows the result. It runs again whenever main changes, so merging a
 * demo's pull request clears its flag.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { BUILD_HOST, previewBranch, SITE_HOST } from '../src/demos/demoHosts.ts';
import type { Block, RichText } from '../src/model.ts';
import { withExamples } from '../src/regex.ts';

// A demo's page, by its slug, with or without the closing slash.
const DEMO_PATH = withExamples(/^\/demos\/(?<slug>[a-z0-9-]+)\/?$/, {
  matches: { '/demos/harmonic-tone/': { slug: 'harmonic-tone' }, '/demos/clang': { slug: 'clang' } },
  rejects: ['/demos/', '/demos/clang/extra/', '/intro/'],
});

/** A branch's name as its preview build's address has it: lowercase, with anything but letters and digits as `-`. */
export function branchAlias(branch: string): string {
  return branch.toLowerCase().replace(/[^a-z0-9]/g, '-');
}

export type Pull = {
  number: number;
  state: string;
  merged_at: string | null;
  head: { ref: string };
  base: { ref: string };
};

export type DemoUrl = {
  block: string;
  /** Host and path only: the query can hold captions, and the import's report never shows story text. */
  where: string;
} & (
  | {
      kind: 'stale';
      /** Works on the site, but not at fakestory.music: the old production address, or a merged pull request's preview build. */
      why: 'production' | 'merged';
      pull?: number;
      /**
       * The same address at fakestory.music, query and all, to paste into
       * Notion. For the pull request's comment only: the query can hold
       * captions, so the import's log leaves it out.
       */
      siteUrl: string;
    }
  | {
      kind: 'broken';
      why: 'no demo' | 'open' | 'not on main' | 'closed' | 'no pull request' | 'unchecked';
      slug: string;
      pull?: number;
      /** For one merged into another branch: the first branch down its stack that isn't merged. */
      waitingOn?: { branch: string; pull?: number };
    }
);

export function isBroken(found: DemoUrl): boolean {
  return found.kind === 'broken';
}

/** The demos main has: each has a page of its own, at demos/<slug>/ (src/demos/demos.test.tsx keeps them in step). */
export function demosOnMain(root = join(import.meta.dirname, '..')): Set<string> {
  return new Set(
    readdirSync(join(root, 'demos'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name),
  );
}

/**
 * Every demo address in the story that's broken or stale, from embeds and
 * links. `pulls` is null when GitHub couldn't be asked.
 */
export function checkDemoUrls(blocks: Block[], pulls: Pull[] | null, demos: Set<string>): DemoUrl[] {
  const found: DemoUrl[] = [];

  const check = (url: string, block: string) => {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return;
    }

    const slug = parsed.pathname.match(DEMO_PATH)?.groups?.slug;
    const ours = parsed.host === SITE_HOST || BUILD_HOST.test(parsed.host);
    if (!slug || !ours) {
      return;
    }

    const where = `${parsed.host}${parsed.pathname}`;
    const siteUrl = `https://${SITE_HOST}${parsed.pathname}${parsed.search}${parsed.hash}`;
    const branch = previewBranch(parsed.host);

    // A preview build: its pull request's code must be on main.
    if (branch) {
      if (!pulls) {
        found.push({ block, where, kind: 'broken', why: 'unchecked', slug });
        return;
      }

      const pull = pullForBranch(pulls, branch);
      if (!pull || !isOnMain(pull, pulls)) {
        const why = !pull
          ? 'no pull request'
          : pull.state === 'open'
            ? 'open'
            : pull.merged_at
              ? 'not on main'
              : 'closed';
        const waitingOn = why === 'not on main' && pull ? unmergedBase(pull, pulls) : undefined;
        found.push({
          block,
          where,
          kind: 'broken',
          why,
          slug,
          pull: pull?.number,
          ...(waitingOn ? { waitingOn } : {}),
        });
        return;
      }
      if (!demos.has(slug)) {
        found.push({ block, where, kind: 'broken', why: 'no demo', slug });
        return;
      }
      found.push({ block, where, kind: 'stale', why: 'merged', pull: pull.number, siteUrl });
      return;
    }

    // Production, at either address: main must have the demo.
    if (!demos.has(slug)) {
      found.push({ block, where, kind: 'broken', why: 'no demo', slug });
    } else if (parsed.host !== SITE_HOST) {
      found.push({ block, where, kind: 'stale', why: 'production', siteUrl });
    }
  };

  const visit = (tree: Block[]) => {
    for (const block of tree) {
      const content = block[block.type] as { url?: string; rich_text?: RichText[]; caption?: RichText[] } | undefined;
      if (block.type === 'embed' && typeof content?.url === 'string') {
        check(content.url, block.id);
      }
      for (const run of [...(content?.rich_text ?? []), ...(content?.caption ?? [])]) {
        const url = run.text?.link?.url ?? run.href;
        if (url) {
          check(url, block.id);
        }
      }
      visit(block.children ?? []);
    }
  };
  visit(blocks);

  return found;
}

/** Whether a pull request's code is on main: it merged into main, or into a stacked pull request's branch that did, and so on. */
function isOnMain(pull: Pull, pulls: Pull[], depth = 0): boolean {
  if (!pull.merged_at || depth > 20) {
    return false;
  }
  if (pull.base.ref === 'main') {
    return true;
  }
  const base = mergedPullForRef(pulls, pull.base.ref);
  return base ? isOnMain(base, pulls, depth + 1) : false;
}

/** The newest merged pull request from a branch, if any. */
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

/** Why an address is flagged, and what to do about it. */
export function explainDemoUrl(found: DemoUrl): string {
  const pull = found.pull ? `#${found.pull}` : '';
  if (found.kind === 'stale') {
    return found.why === 'production'
      ? 'the old production address. The site draws it, but change it in Notion to the same address at fakestory.music'
      : `${pull} is on main, so the site draws it, but Notion’s embed loads this preview build, which goes away. ` +
          'Change it in Notion to the same address at fakestory.music';
  }

  switch (found.why) {
    case 'no demo':
      return (
        `main has no \`${found.slug}\` demo, so the site would show a placeholder. ` +
        'Check the address, or merge the pull request that adds the demo'
      );
    case 'open':
      return (
        `${pull} isn’t merged yet, so main doesn’t have its version of \`${found.slug}\`, and the site would draw ` +
        'main’s, or none. Merge it into main: the import then runs again, and this clears'
      );
    case 'not on main': {
      const waiting = found.waitingOn;
      const base = waiting ? `\`${waiting.branch}\`${waiting.pull ? ` (#${waiting.pull})` : ''}` : 'another branch';
      return (
        `${pull} was merged into ${base}, not into main, so main doesn’t have its version of \`${found.slug}\`. ` +
        `Merge ${waiting?.pull ? `#${waiting.pull}` : 'that branch'} into main (and anything it’s stacked on)`
      );
    }
    case 'closed':
      return (
        `${pull} was closed without merging, so its version of \`${found.slug}\` will never be on main. ` +
        'Embed the demo at fakestory.music, or reopen the pull request'
      );
    case 'no pull request':
      return (
        `no pull request has this preview build’s branch, so its version of \`${found.slug}\` won’t reach main. ` +
        'Open one for the branch, or embed the demo at fakestory.music'
      );
    case 'unchecked':
      return 'GitHub didn’t answer, so it couldn’t be checked. Run the import again';
  }
}

/** One line per address, for the import's log. */
export function describeDemoUrl(found: DemoUrl): string {
  return `${found.where} (${found.kind}: ${explainDemoUrl(found)})`;
}

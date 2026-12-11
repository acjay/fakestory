import { describe, expect, it } from 'vitest';

import type { Block } from '../src/model.ts';
import {
  branchAlias,
  describeDemoUrl,
  explainDemoUrl,
  fetchPulls,
  settleDemoUrls,
  type Pull,
} from '../scripts/demoUrls.ts';
import {
  commentMarkdown,
  commitsToWaitFor,
  deployState,
  siteDemoPages,
  type FoundDemoUrl,
} from '../scripts/demoUrlStatus.ts';
import { blockLink, notionPlaces } from '../scripts/notionLinks.ts';

const embed = (id: string, url: string): Block => ({ id, type: 'embed', embed: { url } }) as Block;

const pull = (number: number, ref: string, state: string, merged: boolean, base = 'main'): Pull => ({
  number,
  state,
  merged_at: merged ? '2026-12-11T00:00:00Z' : null,
  merge_commit_sha: merged ? `merge-${number}` : null,
  head: { ref },
  base: { ref: base },
});

const pulls: Pull[] = [
  pull(160, 'adding-sharps', 'closed', true),
  pull(170, 'pitch-units-demo', 'open', false),
  pull(150, 'abandoned', 'closed', false),
  // A branch reused: its newer, open pull request counts.
  pull(120, 'Reused/Branch', 'closed', true),
  pull(171, 'Reused/Branch', 'open', false),
  // Stacks: merged into a base that reached main, and into one that hasn't.
  pull(180, 'stack-base', 'closed', true),
  pull(181, 'stack-top', 'closed', true, 'stack-base'),
  pull(190, 'waiting-base', 'open', false),
  pull(191, 'waiting-top', 'closed', true, 'waiting-base'),
];

const preview = (branch: string) =>
  `https://${branch}-fakestory.alanjay1.workers.dev/demos/note-names/?captions=a%7Cb#x`;

describe('demo addresses not at fakestory.music', () => {
  it('names a branch the way its preview build’s address does', () => {
    expect(branchAlias('Reused/Branch_2')).toBe('reused-branch-2');
  });

  it('settle at fakestory.music once their pull request has merged, keeping the rest of the address', () => {
    const blocks = [
      embed('merged', preview('adding-sharps')),
      embed('open', preview('pitch-units-demo')),
      embed('closed', preview('abandoned')),
      embed('none', preview('never-opened')),
      embed('reused', preview('reused-branch')),
      embed('stacked', preview('stack-top')),
      embed('waiting', preview('waiting-top')),
      embed('production', 'https://fakestory.alanjay1.workers.dev/demos/clang/'),
      embed('site', 'https://fakestory.music/demos/clang/'),
      embed('elsewhere', 'https://www.youtube.com/embed/abc'),
    ];

    const { blocks: settled, found } = settleDemoUrls(blocks, pulls);
    const urls = settled.map((block) => (block.embed as { url: string }).url);

    expect(urls).toEqual([
      'https://fakestory.music/demos/note-names/?captions=a%7Cb#x',
      preview('pitch-units-demo'),
      preview('abandoned'),
      preview('never-opened'),
      preview('reused-branch'),
      'https://fakestory.music/demos/note-names/?captions=a%7Cb#x',
      preview('waiting-top'),
      'https://fakestory.music/demos/clang/',
      'https://fakestory.music/demos/clang/',
      'https://www.youtube.com/embed/abc',
    ]);
    expect(found.map((each) => [each.block, each.outcome.why, each.outcome.pull])).toEqual([
      ['merged', 'merged', 160],
      ['open', 'open', 170],
      ['closed', 'closed', 150],
      ['none', 'no pull request', undefined],
      ['reused', 'open', 171],
      ['stacked', 'merged', 181],
      ['waiting', 'not on main', 191],
      ['production', 'production', undefined],
    ]);
  });

  it('never report the query, which can hold captions', () => {
    const { found } = settleDemoUrls([embed('open', preview('pitch-units-demo'))], pulls);

    expect(describeDemoUrl(found[0])).toMatch(
      /^pitch-units-demo-fakestory\.alanjay1\.workers\.dev\/demos\/note-names\/ \(broken: #170 isn’t merged yet/,
    );
    expect(describeDemoUrl(found[0])).not.toContain('captions');
  });

  it('settle links in text too, and nested blocks', () => {
    const paragraph = {
      id: 'p',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          {
            type: 'text',
            plain_text: 'see',
            href: preview('adding-sharps'),
            text: { content: 'see', link: { url: preview('adding-sharps') } },
          },
        ],
      },
      children: [embed('nested', preview('adding-sharps'))],
    } as Block;

    const { blocks } = settleDemoUrls([paragraph], pulls);
    const run = (blocks[0].paragraph as { rich_text: { href: string; text: { link: { url: string } } }[] })
      .rich_text[0];

    expect(run.href).toMatch(/^https:\/\/fakestory\.music\//);
    expect(run.text.link.url).toBe(run.href);
    expect((blocks[0].children![0].embed as { url: string }).url).toBe(run.href);
  });

  it('keep preview addresses when GitHub couldn’t be asked', async () => {
    const failing = async () => new Response('', { status: 500 });
    const unanswered = await fetchPulls('acjay/fakestory', undefined, failing);
    const { blocks, found } = settleDemoUrls([embed('open', preview('adding-sharps'))], unanswered);

    expect(unanswered).toBeNull();
    expect((blocks[0].embed as { url: string }).url).toBe(preview('adding-sharps'));
    expect(found[0].outcome.why).toBe('unchecked');
  });

  it('say why a broken one is broken, down to the stacked pull request to merge', () => {
    const { found } = settleDemoUrls(
      [embed('waiting', preview('waiting-top')), embed('open', preview('pitch-units-demo'))],
      pulls,
    );

    expect(found[0].outcome).toMatchObject({
      why: 'not on main',
      pull: 191,
      waitingOn: { branch: 'waiting-base', pull: 190 },
    });
    expect(explainDemoUrl(found[0])).toMatch(
      /^broken: #191 was merged into `waiting-base` \(#190\), not into main.*Merge #190 into main/,
    );
    expect(explainDemoUrl(found[1])).toMatch(/^broken: #170 isn’t merged yet/);
  });

  it('list them for the pull request, broken ones first, each linked to its block in Notion', () => {
    const blocks = [
      embed('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', preview('adding-sharps')),
      embed('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', preview('abandoned')),
    ];
    const places = notionPlaces('965fc5b8e2dc4c979ee582f68d17c408', blocks, []);
    const found: FoundDemoUrl[] = settleDemoUrls(blocks, pulls).found.map((each) => ({
      ...each,
      link: blockLink(each.block, places),
    }));

    const comment = commentMarkdown('Updated.', found);
    const [lead, broken, stale] = comment.split('\n\n**');

    expect(lead).toBe('Updated.');
    expect(broken).toMatch(/^❌ Broken demo addresses: don't merge yet/);
    expect(broken).toContain(
      '- [`abandoned-fakestory.alanjay1.workers.dev/demos/note-names/`]' +
        '(https://www.notion.so/965fc5b8e2dc4c979ee582f68d17c408#bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb): broken: #150 was closed',
    );
    expect(stale).toMatch(/^Demo addresses to update in Notion/);
    expect(stale).toContain('#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa): #160 merged into main; published at fakestory.music.');
    expect(commentMarkdown('Updated.', [])).toBe('Updated.');
  });

  it('wait for the commit that brought each moved address’s code to main, once each', () => {
    const { found } = settleDemoUrls(
      [
        embed('a', preview('adding-sharps')),
        embed('b', preview('adding-sharps')),
        // Stacked: its code reached main with stack-base's merge.
        embed('c', preview('stack-top')),
        embed('d', 'https://fakestory.alanjay1.workers.dev/demos/clang/'),
        embed('e', preview('pitch-units-demo')),
      ],
      pulls,
    );

    expect(found[2].outcome).toMatchObject({ why: 'merged', pull: 181, mainCommit: 'merge-180' });
    expect(commitsToWaitFor(found)).toEqual(['merge-160', 'merge-180']);
  });

  it('read main’s deploy from Cloudflare’s latest check', () => {
    const run = (id: number, status: string, conclusion: string | null, slug = 'cloudflare-workers-and-pages') => ({
      id,
      status,
      conclusion,
      app: { slug },
    });

    expect(deployState([])).toBe('none');
    expect(deployState([run(1, 'completed', 'success', 'other')])).toBe('none');
    expect(deployState([run(1, 'completed', 'failure'), run(2, 'in_progress', null)])).toBe('deploying');
    expect(deployState([run(2, 'completed', 'success'), run(1, 'completed', 'failure')])).toBe('deployed');
    expect(deployState([run(3, 'completed', 'failure')])).toBe('failed');
  });

  it('find each demo page the story uses at fakestory.music, once, in subpages too', () => {
    const story = {
      blocks: [
        embed('a', 'https://fakestory.music/demos/clang/?title=x'),
        embed('b', 'https://fakestory.music/demos/clang/'),
        embed('c', 'https://www.youtube.com/embed/abc'),
        embed('d', preview('pitch-units-demo')),
      ],
      subpages: [{ blocks: [embed('e', 'https://fakestory.music/demos/pure-tone/')] }],
    };

    expect(siteDemoPages(story)).toEqual([
      'https://fakestory.music/demos/clang/',
      'https://fakestory.music/demos/pure-tone/',
    ]);
  });
});

import { describe, expect, it } from 'vitest';

import type { Block } from '../src/model.ts';
import {
  branchAlias,
  checkDemoUrls,
  demosOnMain,
  describeDemoUrl,
  explainDemoUrl,
  fetchPulls,
  type Pull,
} from '../scripts/demoUrls.ts';
import { COMMENT_MARKER, commentMarkdown, demoStatus, type FoundDemoUrl } from '../scripts/demoUrlStatus.ts';
import { blockLink, notionPlaces } from '../scripts/notionLinks.ts';

const embed = (id: string, url: string): Block => ({ id, type: 'embed', embed: { url } }) as Block;

const pull = (number: number, ref: string, state: string, merged: boolean, base = 'main'): Pull => ({
  number,
  state,
  merged_at: merged ? '2026-12-11T00:00:00Z' : null,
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

const demos = new Set(['clang', 'note-names']);

const preview = (branch: string, slug = 'note-names') =>
  `https://${branch}-fakestory.alanjay1.workers.dev/demos/${slug}/?captions=a%7Cb`;

const summary = (blocks: Block[], answer: Pull[] | null = pulls) =>
  checkDemoUrls(blocks, answer, demos).map((each) => [each.block, each.kind, each.why, each.pull]);

describe('demo addresses in the story', () => {
  it('names a branch the way its preview build’s address does', () => {
    expect(branchAlias('Reused/Branch_2')).toBe('reused-branch-2');
  });

  it('pass a demo main has at fakestory.music, and leave other sites and pages alone', () => {
    expect(
      summary([
        embed('a', 'https://fakestory.music/demos/clang/?title=x'),
        embed('b', 'https://www.youtube.com/embed/abc'),
        embed('c', 'https://fakestory.music/intro/'),
      ]),
    ).toEqual([]);
  });

  it('are broken when main doesn’t have the demo, at any of our addresses', () => {
    expect(
      summary([
        embed('a', 'https://fakestory.music/demos/no-such-demo/'),
        embed('b', 'https://fakestory.alanjay1.workers.dev/demos/no-such-demo/'),
        // On main, but the demo has since gone.
        embed('c', preview('adding-sharps', 'renamed-demo')),
      ]),
    ).toEqual([
      ['a', 'broken', 'no demo', undefined],
      ['b', 'broken', 'no demo', undefined],
      ['c', 'broken', 'no demo', undefined],
    ]);
  });

  it('are broken on a preview build whose pull request isn’t on main, and stale once it is', () => {
    expect(
      summary([
        embed('merged', preview('adding-sharps')),
        embed('open', preview('pitch-units-demo')),
        embed('closed', preview('abandoned')),
        embed('none', preview('never-opened')),
        embed('reused', preview('reused-branch')),
        embed('stacked', preview('stack-top')),
        embed('waiting', preview('waiting-top')),
        embed('production', 'https://fakestory.alanjay1.workers.dev/demos/clang/'),
      ]),
    ).toEqual([
      ['merged', 'stale', 'merged', 160],
      ['open', 'broken', 'open', 170],
      ['closed', 'broken', 'closed', 150],
      ['none', 'broken', 'no pull request', undefined],
      ['reused', 'broken', 'open', 171],
      ['stacked', 'stale', 'merged', 181],
      ['waiting', 'broken', 'not on main', 191],
      ['production', 'stale', 'production', undefined],
    ]);
  });

  it('say why a broken one is broken, down to the stacked pull request to merge', () => {
    const [waiting, open] = checkDemoUrls(
      [embed('waiting', preview('waiting-top')), embed('open', preview('pitch-units-demo'))],
      pulls,
      demos,
    );

    expect(waiting).toMatchObject({ waitingOn: { branch: 'waiting-base', pull: 190 } });
    expect(explainDemoUrl(waiting)).toMatch(
      /^#191 was merged into `waiting-base` \(#190\), not into main.*Merge #190 into main/,
    );
    expect(explainDemoUrl(open)).toMatch(/^#170 isn’t merged yet, so main doesn’t have its version of `note-names`/);
  });

  it('never report the query, which can hold captions', () => {
    const [open] = checkDemoUrls([embed('open', preview('pitch-units-demo'))], pulls, demos);

    expect(describeDemoUrl(open)).toMatch(
      /^pitch-units-demo-fakestory\.alanjay1\.workers\.dev\/demos\/note-names\/ \(broken: /,
    );
    expect(describeDemoUrl(open)).not.toContain('captions');

    const [stale] = checkDemoUrls([embed('merged', preview('adding-sharps'))], pulls, demos);
    expect(describeDemoUrl(stale)).not.toContain('captions');
  });

  it('check links in text and nested blocks too', () => {
    const paragraph = {
      id: 'p',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ type: 'text', plain_text: 'see', href: preview('pitch-units-demo'), text: { content: 'see' } }],
      },
      children: [embed('nested', preview('abandoned'))],
    } as Block;

    expect(summary([paragraph])).toEqual([
      ['p', 'broken', 'open', 170],
      ['nested', 'broken', 'closed', 150],
    ]);
  });

  it('are broken when GitHub couldn’t be asked about a preview build', async () => {
    const failing = async () => new Response('', { status: 500 });
    const unanswered = await fetchPulls('acjay/fakestory', undefined, failing);

    expect(unanswered).toBeNull();
    expect(summary([embed('a', preview('adding-sharps'))], unanswered)).toEqual([
      ['a', 'broken', 'unchecked', undefined],
    ]);
  });

  it('know main’s demos from their pages', () => {
    expect(demosOnMain()).toContain('scale-generator');
  });
});

describe('the content pull request’s demo addresses', () => {
  it('list broken ones first, then stale ones, each linked to its block in Notion', () => {
    const blocks = [
      embed('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', preview('adding-sharps')),
      embed('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', preview('abandoned')),
    ];
    const places = notionPlaces('965fc5b8e2dc4c979ee582f68d17c408', blocks, []);
    const found: FoundDemoUrl[] = checkDemoUrls(blocks, pulls, demos).map((each) => ({
      ...each,
      link: blockLink(each.block, places),
    }));

    const [lead, broken, stale] = commentMarkdown('Updated.', found).split('\n\n**');

    // Marked, so the next run edits this comment rather than adding another.
    expect(lead).toBe(`${COMMENT_MARKER}\nUpdated.`);
    expect(broken).toMatch(/^❌ Broken demo addresses: don't merge yet/);
    expect(broken).toContain(
      '- `abandoned-fakestory.alanjay1.workers.dev/demos/note-names/` (**[open its block in Notion]' +
        '(https://www.notion.so/965fc5b8e2dc4c979ee582f68d17c408#bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb)**): #150 was closed',
    );
    expect(stale).toMatch(/^Demo addresses to update in Notion/);
    expect(stale).toContain('#aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa)**): #160 is on main, so the site draws it');
    // The address to paste into Notion, query and all.
    expect(stale).toContain('fakestory.music:\n  `https://fakestory.music/demos/note-names/?captions=a%7Cb`');
    expect(commentMarkdown('Updated.', [])).toBe(`${COMMENT_MARKER}\nUpdated.`);
  });

  it('fail the status only for broken ones', () => {
    const stale = checkDemoUrls([embed('a', preview('adding-sharps'))], pulls, demos);
    const broken = checkDemoUrls(
      [embed('a', preview('abandoned')), embed('b', preview('pitch-units-demo'))],
      pulls,
      demos,
    );

    expect(demoStatus([])).toEqual({ state: 'success', description: 'Main has every demo the story uses' });
    expect(demoStatus(stale).state).toBe('success');
    expect(demoStatus(broken)).toEqual({
      state: 'failure',
      description: '2 demo addresses use demos main doesn’t have: see the comment',
    });
  });
});

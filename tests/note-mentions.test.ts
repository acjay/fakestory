import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { fixture } from '../src/fixture.ts';
import type { RichText } from '../src/model.ts';
import { noteFromLatex, noteToLatex, splitNotes } from '../src/music/noteMath.ts';
import { Reader } from '../src/Reader.tsx';

const render = (...runs: RichText[]) =>
  renderToStaticMarkup(
    createElement(Reader, {
      story: { ...fixture, blocks: [{ id: 'p', type: 'paragraph', paragraph: { rich_text: runs } }] },
    }),
  );
const text = (plain_text: string, extra: Partial<RichText> = {}): RichText => ({ type: 'text', plain_text, ...extra });
const equation = (expression: string): RichText => ({
  type: 'equation',
  plain_text: expression,
  equation: { expression },
});

describe('notes in KaTeX', () => {
  it('are read from the ways the story writes them', () => {
    expect(noteFromLatex('\\alpha_1')).toBe('α1');
    expect(noteFromLatex('\\beta_{2}')).toBe('β2');
    expect(noteFromLatex('α_1')).toBe('α1');
    expect(noteFromLatex('\\epsilon_1')).toBe('ε1');
    expect(noteFromLatex('\\varepsilon_1')).toBe('ε1');
  });

  it('are only notes when that’s all they are', () => {
    expect(noteFromLatex('α_1^{3:2}')).toBeNull();
    expect(noteFromLatex('α^{3:2}')).toBeNull();
    expect(noteFromLatex('\\sin_1')).toBeNull();
    expect(noteFromLatex('x_1')).toBeNull();
  });

  it('are written the way the story writes them', () => {
    expect(noteToLatex('α1')).toBe('\\alpha_{1}');
    expect(noteToLatex('ε2')).toBe('\\varepsilon_{2}'); // the plain letter's shape, not ϵ
  });
});

describe('notes in plain text', () => {
  it('are found standing alone, with their octave', () => {
    expect(splitNotes('Since α1 is at 200Hz, β1 and α2.')).toEqual([
      'Since ',
      { note: 'α1' },
      ' is at 200Hz, ',
      { note: 'β1' },
      ' and ',
      { note: 'α2' },
      '.',
    ]);
  });

  it('are left alone without an octave, or inside words', () => {
    expect(splitNotes('our β notes')).toEqual(['our β notes']);
    expect(splitNotes('xα1')).toEqual(['xα1']);
  });
});

describe('note mentions in the story', () => {
  it('render plain-text notes as playable KaTeX, at the reader’s tone', () => {
    const html = render(text('Since α1 is at'));

    expect(html).toContain('Since <button type="button" class="note-mention" aria-label="Play α1, 200 hertz"');
    expect(html).toContain('class="katex"');
  });

  it('make KaTeX notes playable, drawn the same however they were written', () => {
    expect(render(equation('\\beta_1'))).toContain('aria-label="Play β1, 300 hertz"');
    expect(render(equation('α_1^{3:2}'))).not.toContain('note-mention');

    // The author's \epsilon_1 is drawn as \varepsilon, like a converted ε1.
    const written = render(equation('\\epsilon_1'));
    expect(written).toContain('<annotation encoding="application/x-tex">\\varepsilon_{1}</annotation>');
    expect(written).toBe(render(text('ε1')));
  });

  it('leave notes in links and code as they are', () => {
    expect(render(text('α1', { href: 'https://example.com' }))).not.toContain('note-mention');
    expect(render(text('α1', { annotations: { code: true } }))).not.toContain('note-mention');
  });
});

describe('notes in demo text', () => {
  it('include lone pitch classes when asked, as in the demos', () => {
    expect(splitNotes('Start with α, β and γ', { bareLetters: true })).toEqual([
      'Start with ',
      { note: 'α' },
      ', ',
      { note: 'β' },
      ' and ',
      { note: 'γ' },
    ]);
    expect(noteToLatex('γ')).toBe('\\gamma');
  });
});

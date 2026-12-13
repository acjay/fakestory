import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { IntervalLinesDemo } from './IntervalLinesDemo';
import { isOddSize, notesFromParams, pairsFromParams } from './model';

describe('interval lines', () => {
  it('shows α1 to η2 by default, in pitch order', () => {
    expect(notesFromParams(new URLSearchParams('')).map((n) => n.name)).toEqual([
      'α1',
      'γ1',
      'ε1',
      'η1',
      'β1',
      'δ1',
      'ζ1',
      'α2',
      'γ2',
      'ε2',
      'η2',
    ]);
  });

  it('has a line for each ascending fifth, lowest first, all perfect but η1 to α2', () => {
    const pairs = pairsFromParams(new URLSearchParams(''));

    expect(pairs.map((pair) => pair.label)).toEqual([
      'α1 & β1',
      'γ1 & δ1',
      'ε1 & ζ1',
      'η1 & α2',
      'β1 & γ2',
      'δ1 & ε2',
      'ζ1 & η2',
    ]);
    expect(pairs.map((pair) => Math.round(pair.cents))).toEqual([702, 702, 702, 588, 702, 702, 702]);
    expect(pairs.map((pair) => isOddSize(pair, pairs))).toEqual([false, false, false, true, false, false, false]);
  });

  it('reads pairs from the URL, lower note first, skipping ones that aren’t pairs', () => {
    const pairs = pairsFromParams(new URLSearchParams('pairs=β1,α1|γ1|α1,γ1'));

    expect(pairs.map((pair) => pair.label)).toEqual(['α1 & β1', 'α1 & γ1']);
  });

  it('gives each line a button to play its pair', () => {
    const html = renderToStaticMarkup(<IntervalLinesDemo params={new URLSearchParams('')} title="Diatonic fifths" />);

    expect(html.match(/class="note-button interval-line-play"/g)).toHaveLength(7);
    expect(html).toContain('aria-label="Play η1 and α2 together, 0.490 octaves apart"');
    expect(html.match(/interval-line-view is-odd/g)).toHaveLength(1);
  });

  it('shows the standard letter names with names=standard, keeping each note’s identity', () => {
    const params = new URLSearchParams('names=standard');
    expect(notesFromParams(params).map((n) => n.shown)).toEqual([
      'F',
      'G',
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
    ]);

    const pairs = pairsFromParams(params);
    expect(pairs.map((pair) => `${pair.lower.shown} & ${pair.upper.shown}`)).toEqual([
      'F & C',
      'G & D',
      'A & E',
      'B & F',
      'C & G',
      'D & A',
      'E & B',
    ]);
    expect(pairs[3].label).toBe('η1 & α2');

    const html = renderToStaticMarkup(<IntervalLinesDemo params={params} title="Diatonic fifths, standard naming" />);
    expect(html).toContain('aria-label="Play B and F together, 0.490 octaves apart"');
  });

  it('keeps Greek names for notes beyond the seven, even with standard names', () => {
    const notes = notesFromParams(new URLSearchParams('names=standard&notes=α1,θ1'));
    expect(notes.map((n) => n.shown)).toEqual(['F', 'θ1']);
  });
});

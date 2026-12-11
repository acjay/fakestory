import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { colorForCents } from '../../music/colors';
import {
  anchorFromParams,
  circleNotes,
  frequencyFor,
  maxSizeFromParams,
  octaveFor,
  optionsFromParams,
  LYDIAN_STEPS,
  chromaticScaleFrom,
  pythagoreanDiatonicCents,
  scaleFrom,
  startIndexFromParams,
  scaleStepCaption,
  noteRows,
  tableFromParams,
  sizeFromParams,
  statisticsTable,
} from './model';
import { ScaleGeneratorDemo } from './ScaleGeneratorDemo';
import { tunesFromParams, tuneNote, tuneNoteInMode, tuneNoteInScale } from './tunes';

describe('scale generator model', () => {
  it('starts at 12 notes, or the size in the embed URL', () => {
    expect(sizeFromParams(new URLSearchParams(''))).toBe(12);
    expect(sizeFromParams(new URLSearchParams('size=7'))).toBe(7);
    expect(sizeFromParams(new URLSearchParams('size=0'))).toBe(12);
    expect(sizeFromParams(new URLSearchParams('size=2.5'))).toBe(12);
  });

  it('names the notes in stacking order, each in its pitch color', () => {
    const notes = circleNotes(5);

    expect(notes.map((note) => note.label)).toEqual(['α', 'β', 'γ', 'δ', 'ε']);
    expect(notes[1].color).toEqual(colorForCents(notes[1].cents));
  });

  it('has one statistics row per scale size so far', () => {
    const table = statisticsTable(14);

    expect(table.map((row) => row.size)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
    expect(table[4].statistics.sizes).toBe(2); // 5 notes: two gap sizes
  });

  it('reads max and table from the URL, with sensible defaults', () => {
    expect(maxSizeFromParams(new URLSearchParams('max=3'))).toBe(3);
    expect(maxSizeFromParams(new URLSearchParams('max=99'))).toBe(53);
    expect(tableFromParams(new URLSearchParams(''))).toBe('gaps');
    expect(tableFromParams(new URLSearchParams('table=notes'))).toBe('notes');
    expect(tableFromParams(new URLSearchParams('table=0'))).toBeNull();
    expect(tableFromParams(new URLSearchParams('fixed=1&table=notes'))).toBeNull();
  });

  it('reads every option from the URL at once, each only where it applies', () => {
    const plain = optionsFromParams(new URLSearchParams('size=20&max=7&pinned=1&anchor=1'));
    expect(plain.size).toBe(7); // no more than the most it can grow to
    expect(plain.isPinned).toBe(false); // only with modes
    expect(plain.anchor).toBeNull(); // only with the diatonic scale
    expect(plain.hasScaleButton).toBe(true);
    expect(plain.tunes).toEqual([]);

    const modes = optionsFromParams(
      new URLSearchParams('modes=1&pinned=1&diatonic=lydian&anchor=fixed&scale=0&tune=joy-to-the-world'),
    );
    expect(modes.isFixed).toBe(true); // modes imply a fixed size
    expect(modes.tableKind).toBeNull();
    expect(modes.isPinned).toBe(true);
    expect(modes.hasDiatonic).toBe(true);
    expect(modes.anchor).toBe('fixed');
    expect(modes.hasScaleButton).toBe(false);
    expect(modes.tunes.map((tune) => tune.name)).toEqual(['Joy to the World']);
  });

  it('plays notes in the chosen octave, with Shift and Ctrl/⌘ as shortcuts', () => {
    expect(frequencyFor(0, 0)).toBe(200);
    expect(frequencyFor(0, 1)).toBe(400);
    expect(frequencyFor(1200 * Math.log2(1.5), -1)).toBeCloseTo(150, 9);

    expect(octaveFor(0, { shift: false, down: false })).toBe(0);
    expect(octaveFor(-1, { shift: true, down: false })).toBe(1);
    expect(octaveFor(1, { shift: false, down: true })).toBe(-1);

    // Both together: home, so every octave is playable whatever's chosen.
    expect(octaveFor(-1, { shift: true, down: true })).toBe(0);
    expect(octaveFor(1, { shift: true, down: true })).toBe(0);
  });
});

describe('scale generator demo', () => {
  const render = (query = '') =>
    renderToStaticMarkup(<ScaleGeneratorDemo params={new URLSearchParams(query)} title="Test" />);

  it('draws each note as a labeled button', () => {
    const html = render('size=3');

    expect(html.match(/class="octave-circle-note"/g)).toHaveLength(3);
    expect(html).toContain('role="button" tabindex="0" aria-label="γ, 0.170 octaves"');
  });

  it('labels the gaps while there is room, and hides them when crowded', () => {
    expect(render('size=5')).toContain('+0.245 oct');
    expect(render('size=30')).not.toContain('octave-circle-gap');
  });

  it('labels the size controls and highlights the current size in the table', () => {
    const html = render('size=7');

    expect(html).toContain('aria-label="Add a fifth above the last note"');
    expect(html).toContain('7 notes');
    expect(html).toMatch(/<tr class="is-current" aria-current="true"><th scope="row">7<\/th>/);
    expect(html.match(/<th scope="row">/g)).toHaveLength(7);
  });

  it('moves notes a comma apart onto an inner ring so they never overlap', () => {
    // 13 notes: ν lands a comma above α.
    expect(render('size=12')).not.toContain('octave-circle-tick');
    expect(render('size=13').match(/octave-circle-tick/g)).toHaveLength(1);
  });

  it('disables removing the last note', () => {
    expect(render('size=1')).toMatch(/aria-label="Remove the last note" disabled=""/);
  });

  it('puts the octave control in the header bar, with its shortcuts in the tooltip', () => {
    const html = render('');
    const header = html.slice(html.indexOf('demo-header'), html.indexOf('tone-settings'));

    expect(header).toContain('aria-label="Play notes in octave"');
    expect(header).toContain(
      'title="Shortcuts when selecting a note: Shift for the octave above, Ctrl or ⌘ for below, both for home."',
    );
    expect(html).not.toContain('demo-status');
  });

  it('shows just the circle, as a diagram, when fixed at its size', () => {
    const html = render('size=3&fixed=1');

    expect(html.match(/class="octave-circle-note"/g)).toHaveLength(3);
    expect(html).not.toContain('aria-label="Scale size"');
    expect(html).not.toContain('Gaps by scale size');
    expect(html).toContain('aria-label="Play notes in octave"'); // still playable, in any octave
  });

  it('stops growing at max, and hides the table with table=0', () => {
    const start = render('size=1&max=3&table=0');

    expect(start).toContain('1 note');
    expect(start).not.toContain('Gaps by scale size');
    expect(start).not.toMatch(/aria-label="Add a fifth above the last note" disabled/);
    expect(render('size=3&max=3')).toMatch(/aria-label="Add a fifth above the last note" disabled=""/);
    expect(render('size=12&max=3')).toContain('3 notes'); // a size past max starts at max
  });

  it('becomes a step-through with captions, like the number line', () => {
    const html = render('size=1&max=3&table=0&captions=Start with α|Add 702 cents to α to get β');

    expect(html).toContain('aria-label="Next step"');
    expect(html).toMatch(/Step 1 of 3: <\/span>Start with <span class="math"><span class="katex">/); // α in KaTeX
    expect(html).not.toContain('aria-label="Scale size"');
  });

  it('says what a step adds where it has no caption', () => {
    expect(scaleStepCaption([], 1, 0)).toBe('Start with α');
    expect(scaleStepCaption([], 1, 2)).toBe('Add 702 cents to β to get γ');
    expect(scaleStepCaption(['Start here'], 5, 0)).toBe('Start here');
    expect(scaleStepCaption([], 5, 0)).toBe('Start with α, β, γ, δ, ε');
  });

  it('lists the notes by name, in order around the octave, with their cents', () => {
    const rows = noteRows(4).map(({ name, cents }) => [name, Math.round(cents)]);

    expect(rows).toEqual([
      ['α', 0],
      ['γ', 204],
      ['β', 702],
      ['δ', 906],
    ]);
  });

  it('shows the notes table, highlighting the newest note once one is added', () => {
    const html = render('size=3&max=4&table=notes&captions=Start with α, β and γ|Add 702 cents to γ to get δ');

    expect(html).toContain('<strong>The notes</strong>');
    expect(html).not.toContain('Gaps by scale size');
    expect(html).not.toContain('is-current'); // nothing added yet at the first step
    expect(html).toMatch(/Step 1 of 2: <\/span>Start with <span class="math"><span class="katex">/);
    expect(
      html.match(/<th scope="row"><span class="scale-note-swatch"[^>]*><\/span><span class="math">/g),
    ).toHaveLength(3); // names in KaTeX
  });
});

describe('scale generator modes', () => {
  const render = (query: string) =>
    renderToStaticMarkup(<ScaleGeneratorDemo params={new URLSearchParams(query)} title="Modes" />);

  it('plays a scale up from any note, ending on it an octave up', () => {
    const notes = [...circleNotes(5)].sort((a, b) => a.cents - b.cents); // α γ ε β δ
    const scale = scaleFrom(notes, 2); // from ε

    expect(scale.map((note) => note.label)).toEqual(['ε', 'β', 'δ', 'α', 'γ', 'ε']);
    expect(scale.map((note) => Math.round(note.cents))).toEqual([408, 702, 906, 1200, 1404, 1608]);
  });

  it('starts on α, or the note in the URL', () => {
    const notes = [...circleNotes(5)].sort((a, b) => a.cents - b.cents);

    expect(startIndexFromParams(new URLSearchParams(''), notes)).toBe(0);
    expect(startIndexFromParams(new URLSearchParams('start=ε'), notes)).toBe(2);
    expect(startIndexFromParams(new URLSearchParams('start=ω'), notes)).toBe(0);
  });

  it('shows the start-note controls and play button, as a fixed circle', () => {
    const html = render('size=5&modes=1&start=β');

    expect(html).toContain('Starting note');
    expect(render('size=5&modes=1&turn=0&start=β')).toContain('Root note'); // round a still circle
    expect(html).toContain('aria-label="Start on ε"'); // the note below β
    expect(html).toContain('aria-label="Start on δ"'); // the note above β
    expect(html).toMatch(/Play the scale from.*β/);
    expect(html).toContain('turned to start on β');
    expect(html).not.toContain('Add a fifth above the last note');
  });
});

describe('scale generator tunes', () => {
  const pentatonic = [...circleNotes(5)].sort((a, b) => a.cents - b.cents);

  it('names notes by letter and octave, above the tonic', () => {
    expect(tuneNote('α1', pentatonic)).toMatchObject({ note: { label: 'α' }, cents: 0 });
    expect(Math.round(tuneNote('ε2', pentatonic)!.cents)).toBe(1608);
    expect(tuneNote('ζ1', pentatonic)).toBeNull(); // not in a 5-note scale
  });

  it('plays Linus and Lucy entirely within the pentatonic, melody and bass', () => {
    const tune = tunesFromParams(new URLSearchParams('tune=linus-and-lucy'))[0];

    for (const part of [tune.melody, tune.bass!]) {
      expect(part.flatMap((event) => event.notes).every((name) => tuneNote(name, pentatonic))).toBe(true);
      expect(part.map((event) => event.beat)).toEqual([...part.map((event) => event.beat)].sort((a, b) => a - b));
    }
    expect(tuneNote('δ-1', pentatonic)!.cents).toBeCloseTo(906 - 2400, 0); // the bass's low F
  });

  it('plays Amazing Grace using every note of the pentatonic, and only those', () => {
    const tune = tunesFromParams(new URLSearchParams('tune=amazing-grace'))[0];
    const letters = new Set(
      tune.melody.flatMap((event) => event.notes).map((name) => tuneNote(name, pentatonic)?.note.label),
    );

    expect([...letters].sort()).toEqual(['α', 'β', 'γ', 'δ', 'ε']);
  });

  it('plays Taps in 24 notes, on just the major triad: α, β and ε', () => {
    const tune = tunesFromParams(new URLSearchParams('tune=taps'))[0];
    const names = tune.melody.flatMap((event) => event.notes);
    const letters = new Set(names.map((name) => tuneNote(name, pentatonic)?.note.label));

    expect(names).toHaveLength(24);
    expect([...letters].sort()).toEqual(['α', 'β', 'ε']);
  });

  it('moves a tune into a mode: same degree, the mode’s gaps', () => {
    const pentatonic = [...circleNotes(5)].sort((a, b) => a.cents - b.cents);
    const fromEpsilon = scaleFrom(
      pentatonic,
      pentatonic.findIndex((note) => note.label === 'ε'),
    );
    const cents = (name: string, options = {}) =>
      Math.round(tuneNoteInMode(name, pentatonic, fromEpsilon, options)!.cents);

    // From α, a tune plays as written.
    const fromAlpha = scaleFrom(pentatonic, 0);
    expect(Math.round(tuneNoteInMode('β1', pentatonic, fromAlpha)!.cents)).toBe(702);

    // From ε, α's degrees land on ε, β, δ, α and γ: 0, 294, 498, 792 and 996 cents above ε.
    expect(tuneNoteInMode('α1', pentatonic, fromEpsilon)).toMatchObject({ note: { label: 'ε' }, cents: 0 });
    expect(tuneNoteInMode('γ1', pentatonic, fromEpsilon)!.note.label).toBe('β');
    expect(cents('γ1')).toBe(294);
    expect(cents('ε1')).toBe(498);
    expect(cents('β1')).toBe(792);
    expect(cents('δ1')).toBe(996);
    expect(cents('α2')).toBe(1200);
    expect(cents('α2', { transposedFrom: 408 })).toBe(1608);
    expect(tuneNoteInMode('ζ1', pentatonic, fromEpsilon)).toBeNull();
  });

  it('offers a button for each tune in the URL', () => {
    const html = renderToStaticMarkup(
      <ScaleGeneratorDemo
        params={new URLSearchParams('size=5&fixed=1&tune=linus-and-lucy,amazing-grace,taps,nope')}
        title="Pentatonic songs"
      />,
    );

    expect(html.match(/class="scale-generator-play"/g)).toHaveLength(4); // and Stop
    expect(html).toMatch(/disabled=""[^>]*>■ Stop/); // nothing playing yet
    expect(html).toContain('▶ Linus and Lucy');
    expect(html).toContain('▶ Amazing Grace');
    expect(html).toContain('▶ Taps');
  });
});

describe('the diatonic scale from any chromatic note', () => {
  const chromatic = [...circleNotes(12)].sort((a, b) => a.cents - b.cents);
  const gaps = (index: number) => {
    const cents = chromaticScaleFrom(chromatic, index, LYDIAN_STEPS).map((step) => Math.round(step.cents));
    return cents.slice(1).map((each, i) => each - cents[i]);
  };

  it('from α, is our diatonic scale, α γ ε η β δ ζ α', () => {
    const fromAlpha = chromaticScaleFrom(chromatic, 0, LYDIAN_STEPS);

    expect(fromAlpha.map(({ note }) => note.label)).toEqual(['α', 'γ', 'ε', 'η', 'β', 'δ', 'ζ', 'α']);
    expect(fromAlpha.map(({ cents }) => Math.round(cents))).toEqual(pythagoreanDiatonicCents().map(Math.round));
  });

  it('from other notes, has its own gaps', () => {
    expect(gaps(0)).toEqual([204, 204, 204, 90, 204, 204, 90]);
    expect(new Set(chromatic.map((_, index) => gaps(index).join(','))).size).toBeGreaterThan(1);
  });

  it('offers Joy to the World beside the scale, using all seven diatonic notes', () => {
    const tune = tunesFromParams(new URLSearchParams('tune=joy-to-the-world'))[0];
    const letters = new Set(
      tune.melody.flatMap((event) => event.notes).map((name) => tuneNote(name, chromatic)?.note.label),
    );
    const html = renderToStaticMarkup(
      <ScaleGeneratorDemo
        params={new URLSearchParams('size=12&modes=1&pinned=1&diatonic=lydian&tune=joy-to-the-world')}
        title="Diatonic"
      />,
    );

    expect([...letters].sort()).toEqual(['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η']);
    expect(html).toContain('▶ Joy to the World');
  });

  it('plays Joy to the World in the scale picked out, from its 5th note', () => {
    const tune = tunesFromParams(new URLSearchParams('tune=joy-to-the-world'))[0];
    const inScale = (index: number) =>
      tune.melody.map((event) => {
        const placed = tuneNoteInScale(
          event.notes[0],
          chromaticScaleFrom(chromatic, index, LYDIAN_STEPS),
          pythagoreanDiatonicCents(),
          tune.keyDegree!,
        )!;
        return [placed.note.label, Math.round(placed.cents)];
      });

    // From α, as written: β2 η2 ε2 γ2 α2 ζ1 δ1 β1, in C major.
    expect(inScale(0)).toEqual([
      ['β', 1902],
      ['η', 1812],
      ['ε', 1608],
      ['γ', 1404],
      ['α', 1200],
      ['ζ', 1110],
      ['δ', 906],
      ['β', 702],
    ]);

    // From θ, the 5th note is ι: the tune starts and ends there, at the same pitch, but
    // the notes between are tuned differently.
    const fromTheta = inScale(1);
    expect(fromTheta[0]).toEqual(['ι', 1902]);
    expect(fromTheta[7]).toEqual(['ι', 702]);
    expect(fromTheta.map(([, cents]) => cents)).not.toEqual(inScale(0).map(([, cents]) => cents));
  });

  it('transposes Joy to the World onto the scale picked out, every note at its own pitch, with turn=0', () => {
    const tune = tunesFromParams(new URLSearchParams('tune=joy-to-the-world'))[0];
    const transposed = (index: number) =>
      tune.melody.map((event) => {
        const placed = tuneNoteInScale(
          event.notes[0],
          chromaticScaleFrom(chromatic, index, LYDIAN_STEPS),
          pythagoreanDiatonicCents(),
          tune.keyDegree!,
          { transposedFrom: chromatic[index].cents },
        )!;
        return [placed.note.label, Math.round(placed.cents)];
      });

    expect(transposed(0)[0]).toEqual(['β', 1902]); // from α, as written
    expect(transposed(1)[0]).toEqual(['ι', 2016]); // from θ: starts on ι, at ι's own pitch
    expect(transposed(1)[7]).toEqual(['ι', 816]);
  });

  it('keeps the circle still with turn=0, the scale’s first note ringed solid', () => {
    const html = renderToStaticMarkup(
      <ScaleGeneratorDemo params={new URLSearchParams('size=12&modes=1&turn=0&diatonic=lydian')} title="Diatonic" />,
    );

    expect(html.match(/octave-circle-ring-sounding is-dashed/g)).toHaveLength(6);
    expect(html.match(/class="octave-circle-ring-sounding"/g)).toHaveLength(1);
  });

  it('shows the scale’s notes, gaps and differences in a table', () => {
    const html = renderToStaticMarkup(
      <ScaleGeneratorDemo params={new URLSearchParams('size=12&modes=1&pinned=1&diatonic=lydian')} title="Diatonic" />,
    );

    expect(html).toContain('<strong>The scale</strong>');
    expect(html).toContain('<th scope="col">Gap from start</th>');
    expect(html).not.toContain('scale-offset is-off'); // from α, nothing differs
  });

  it('with anchor=fixed, has only the diatonic scale’s stepper', () => {
    const html = renderToStaticMarkup(
      <ScaleGeneratorDemo
        params={new URLSearchParams('size=12&modes=1&diatonic=lydian&anchor=fixed')}
        title="Diatonic"
      />,
    );

    expect(html).toContain('Diatonic scale starting note');
    expect(html).not.toContain('Chromatic base note');
    expect(html).toContain('<th scope="col">Gap from start</th>');
    expect(html).toContain('<td class="scale-gap">1</td>'); // the octave above the start, as in Pythagorean tuning
    expect(html).toContain('<th scope="col">Gap from previous</th>');
    expect(html).not.toContain('scale-offset is-off'); // from α, nothing differs
  });

  it('marks where a note and its gap differ from Pythagorean tuning, whichever steppers it has', () => {
    for (const query of ['pinned=1', 'anchor=1', 'anchor=fixed']) {
      const html = renderToStaticMarkup(
        <ScaleGeneratorDemo
          params={new URLSearchParams(`size=12&modes=1&diatonic=lydian&start=θ&${query}`)}
          title="Diatonic"
        />,
      );

      expect(html).toContain('title="The 4th note is now 0.019 octaves lower than in Pythagorean tuning"');
      expect(html).toContain(
        'title="The gap between the 3rd and 4th note is now 0.019 octaves narrower than in Pythagorean tuning"',
      );
      expect(html).toContain(
        'title="The gap between the 4th and 5th note is now 0.019 octaves wider than in Pythagorean tuning"',
      );
    }
  });

  it('with anchor=1, has both steppers', () => {
    const html = renderToStaticMarkup(
      <ScaleGeneratorDemo params={new URLSearchParams('size=12&modes=1&diatonic=lydian&anchor=1')} title="Diatonic" />,
    );

    expect(html).toContain('Chromatic base note');
    expect(html).toContain('Diatonic scale starting note');
  });

  it('with turn=0, moves the diatonic scale round the still circle with the stepper', () => {
    const html = renderToStaticMarkup(
      <ScaleGeneratorDemo
        params={new URLSearchParams('size=12&modes=1&turn=0&diatonic=lydian&scale=0&tune=joy-to-the-world')}
        title="Diatonic"
      />,
    );

    expect(html).toContain('Diatonic scale starting note');
    expect(html).not.toContain('Shift start note');
  });

  it('reads anchor=1 as both steppers and anchor=fixed as the diatonic one only', () => {
    expect(anchorFromParams(new URLSearchParams('anchor=1'))).toBe('both');
    expect(anchorFromParams(new URLSearchParams('anchor=fixed'))).toBe('fixed');
    expect(anchorFromParams(new URLSearchParams(''))).toBeNull();
  });
});

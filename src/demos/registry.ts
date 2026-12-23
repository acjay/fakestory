/**
 * The rebuilt demos, by URL.
 *
 * Each demo has its own page at /demos/<slug>/ that can be embedded in
 * Notion. When the story embeds one of those URLs, the reader renders the
 * demo itself instead of an iframe. Embeds from anywhere else are never
 * executed: the reader shows a placeholder (see BlockView).
 *
 * Query parameters on the URL configure the demo, so an author sets up a
 * variant in Notion, e.g. /demos/harmonic-tone/?through=1.
 */

import type { ComponentType } from 'react';

import { isDemoHost } from './demoHosts';

import { BaseToneDemo } from './baseTone/BaseToneDemo';
import { PitchUnitsDemo } from './pitchUnits/PitchUnitsDemo';
import { CircleOfFifthsDemo } from './circleOfFifths/CircleOfFifthsDemo';
import { DiatonicNamesDemo } from './diatonicNames/DiatonicNamesDemo';
import { AddingFlatsDemo, AddingSharpsDemo, SharpsBeyond12Demo } from './sharps/SharpsDemo';
import { TwoChromaticScalesDemo } from './sharps/TwoChromaticScalesDemo';
import { EnharmonicChromaticDemo } from './sharps/EnharmonicChromaticDemo';
import { HarmonicCompatibilityDemo } from './harmonicCompatibility/HarmonicCompatibilityDemo';
import { ClangDemo } from './clang/ClangDemo';
import { HarmonicToneDemo } from './harmonicTone/HarmonicToneDemo';
import { IntervalLinesDemo } from './intervalLines/IntervalLinesDemo';
import { DiatonicIntervalsDemo } from './diatonicIntervals/DiatonicIntervalsDemo';
import { IntervalNamesDemo } from './intervalNames/IntervalNamesDemo';
import { ChromaticIntervalsDemo } from './chromaticIntervals/ChromaticIntervalsDemo';
import { ScaleSpellingDemo } from './scaleSpelling/ScaleSpellingDemo';
import { KeyboardDemo } from './keyboard/KeyboardDemo';
import { ModeExcerptsDemo } from './modeExcerpts/ModeExcerptsDemo';
import { NoteButtonsDemo } from './noteButtons/NoteButtonsDemo';
import { NumberLineDemo } from './numberLine/NumberLineDemo';
import { PerspectiveDemo } from './perspective/PerspectiveDemo';
import { LineToCircleDemo } from './lineToCircle/LineToCircleDemo';
import { PitchHelixDemo } from './pitchHelix/PitchHelixDemo';
import { PureToneDemo } from './pureTone/PureToneDemo';
import { ScaleGeneratorDemo } from './scaleGenerator/ScaleGeneratorDemo';
import { withExamples } from '../regex';

export type DemoComponent = ComponentType<{
  params: URLSearchParams;

  /** Shown in the demo's header bar, after "Demo:". */
  title: string;
}>;

export type DemoEntry = {
  /** The demo's name, and its header title unless the URL gives another. */
  title: string;

  /**
   * When its page went live, as YYYY-MM-DD: for the demo index's newest-first
   * view (/demos/?view=newest). A variant has its own, for when its URL last
   * changed: bump it when you change a variant's query or title.
   */
  released: string;

  /** One line on what the reader can do with it, for the demo index. */
  description: string;

  /** The URL parameters it accepts, for authors setting up variants. */
  parameters: { name: string; values: string; description: string }[];

  /**
   * Ready-made configurations, linked from the demo index so their URLs
   * never need writing by hand. Queries are written readably, unencoded
   * (so no `&`, `#` or `+` inside values); the index encodes them. A
   * variant's `title`, if any, goes in its URL as the header title.
   */
  variants: { name: string; released: string; query: string; title?: string }[];

  Component: DemoComponent;
};

export const DEMOS: Record<string, DemoEntry> = {
  'pure-tone': {
    title: 'Pure tone',
    released: '2026-11-30',
    description:
      'Hear a sine wave and watch it 100 times slower: set its frequency and amplitude, and change them as it plays.',
    parameters: [
      {
        name: 'frequency',
        values: '100–1000',
        description: 'Starting frequency in hertz, in steps of 10. Default 100.',
      },
      { name: 'amplitude', values: '0–100', description: 'Starting amplitude, in percent. Default 50.' },
    ],
    variants: [
      { name: 'Higher', released: '2026-11-30', query: 'frequency=400' },
      { name: 'Louder', released: '2026-11-30', query: 'amplitude=100' },
    ],
    Component: PureToneDemo,
  },

  'harmonic-tone': {
    title: 'Harmonic tone',
    released: '2026-11-21',
    description:
      'Build a tone from up to 16 harmonics of a fundamental: hear it, see its waveform, and switch harmonics on, off or solo.',
    parameters: [
      {
        name: 'fundamental',
        values: '80–400',
        description: 'Fundamental in hertz. If omitted, follows the reader’s tone settings (default 200).',
      },
      {
        name: 'profile',
        values: 'sawtooth, square, triangle',
        description:
          'Harmonic recipe: all harmonics at 1/n, odd at 1/n, or odd at 1/n². If omitted, follows the reader’s tone settings (default square).',
      },
      { name: 'through', values: '1, 2, 4, 8, 16', description: 'Include harmonics up to this one. Default 4.' },
    ],
    variants: [
      { name: 'The fundamental alone', released: '2026-11-21', query: 'through=1' },
      { name: 'With the octave', released: '2026-11-27', query: 'through=2' },
      { name: 'All 16 harmonics', released: '2026-11-27', query: 'through=16' },
    ],
    Component: HarmonicToneDemo,
  },

  'harmonic-compatibility': {
    title: 'Harmonic compatibility',
    released: '2026-11-30',
    description:
      'Two harmonic tones, a root and a multiple of it: hear them together, and see which of their harmonics share a frequency.',
    parameters: [
      { name: 'root', values: '80–400', description: 'The root’s frequency in hertz. Default 100.' },
      {
        name: 'ratio',
        values: '0.5–3, or e.g. 3:2',
        description: 'The second note’s frequency over the root’s, as a number or a ratio. Default 3:2.',
      },
      {
        name: 'profile',
        values: 'sawtooth, square, triangle',
        description: 'The root’s harmonic recipe: all harmonics at 1/n, odd at 1/n, or odd at 1/n². Default sawtooth.',
      },
      {
        name: 'profile2',
        values: 'sawtooth, square, triangle',
        description: 'The second note’s recipe. Default sawtooth.',
      },
    ],
    variants: [
      { name: 'An octave', released: '2026-11-30', query: 'ratio=2:1' },
      { name: 'A major third', released: '2026-11-30', query: 'ratio=5:4' },
      { name: 'Slightly out of tune', released: '2026-11-30', query: 'ratio=1.51' },
    ],
    Component: HarmonicCompatibilityDemo,
  },

  clang: {
    title: 'Clang',
    released: '2026-11-30',
    description:
      'A struck, inharmonic sound, like a metal bar: four partials that aren’t whole multiples of the lowest, each dying away at its own rate.',
    parameters: [],
    variants: [],
    Component: ClangDemo,
  },

  keyboard: {
    title: 'Keyboard',
    released: '2026-11-30',
    description:
      'One octave of a piano keyboard that plays a scale, lighting each key in turn: the diatonic scale on the white keys, or the chromatic scale on every key. Any key plays when pressed.',
    parameters: [
      {
        name: 'scale',
        values: 'diatonic, chromatic',
        description: 'Which scale Play plays: the white keys, C to C (default), or every key.',
      },
    ],
    variants: [
      { name: 'The diatonic scale', released: '2026-11-30', query: 'scale=diatonic', title: 'The diatonic scale' },
      { name: 'The chromatic scale', released: '2026-11-30', query: 'scale=chromatic', title: 'The chromatic scale' },
    ],
    Component: KeyboardDemo,
  },

  'diatonic-excerpts': {
    title: 'Diatonic excerpts',
    released: '2026-12-01',
    description:
      'Short pieces of real music, each centered on a different note of the diatonic scale, all played on that one scale: the circle lights up each note as it sounds, and circles the note the piece centers on, sounded underneath on each downbeat, as a soft drone, or not at all.',
    parameters: [
      {
        name: 'start',
        values: 'α, β, γ, δ, ε, ζ, η',
        description: 'Which excerpts to offer, by the note each centers on, separated by commas. Default all seven.',
      },
      {
        name: 'home',
        values: 'drone, pulse, off',
        description:
          'How the home note sounds under the melody to begin with: struck on each downbeat (default), held as a drone, or not at all. The reader can switch.',
      },
    ],
    variants: [
      { name: 'From β and ε', released: '2026-12-01', query: 'start=β,ε' },
      { name: 'Home note as a drone', released: '2026-12-01', query: 'home=drone' },
    ],
    Component: ModeExcerptsDemo,
  },

  'change-in-perspective': {
    title: 'A change in perspective',
    released: '2026-12-02',
    description:
      'From one note to a scale of whole and half steps: α1, then the diatonic scale, each gap in cents, then the chromatic scale’s other notes in gray; then the diatonic notes numbered 1 to 8, each gap a whole step or a half step, the gray notes nameless placeholders, and the number line gone.',
    parameters: [
      {
        name: 'captions',
        values: 'four captions, separated by |',
        description: 'What each step says, instead of the default captions.',
      },
    ],
    variants: [],
    Component: PerspectiveDemo,
  },

  'base-tone': {
    title: 'Base tone',
    released: '2026-12-01',
    description:
      'Choose the base tone every demo and note plays from: your own, or concert pitch, which tunes ε1 to 220 Hz (A3 in the A440 standard).',
    parameters: [],
    variants: [],
    Component: BaseToneDemo,
  },

  'pitch-units': {
    title: 'Pitch distance',
    released: '2026-12-11',
    description:
      'Choose how the story and every demo measure the distance between pitches: in octaves, or in cents, for readers who know them.',
    parameters: [],
    variants: [],
    Component: PitchUnitsDemo,
  },

  'scale-generator': {
    title: 'Scale generator',
    released: '2026-11-21',
    description:
      'Grow a scale one fifth at a time on the octave circle, hear its notes, and see how evenly they divide the octave at each size.',
    parameters: [
      { name: 'size', values: '1–53', description: 'Number of notes to start with. Default 12.' },
      { name: 'max', values: '1–53', description: 'The most notes the scale can grow to. Default 53.' },
      {
        name: 'table',
        values: 'notes, 0',
        description: 'Show the notes and their cents instead of the gaps by scale size; or 0 for no table.',
      },
      {
        name: 'captions',
        values: 'text, | between steps',
        description:
          'Turn the size buttons into a step-through, one step per note added up to max, each saying this beside its step number, e.g. “2 of 3”. Steps without one say what they add.',
      },
      {
        name: 'fixed',
        values: '1',
        description:
          'Keep the scale at its size: just the circle, as a diagram, without the size buttons or the table.',
      },
      {
        name: 'modes',
        values: '1',
        description:
          'A fixed scale that turns to put any of its notes at the top, with a button to play the scale from that note. Implies fixed.',
      },
      {
        name: 'start',
        values: 'a note, e.g. ε',
        description: 'With modes, the note at the top to begin with. Default α.',
      },
      {
        name: 'tune',
        values: 'linus-and-lucy, amazing-grace, taps, joy-to-the-world, comma-separated',
        description:
          'A button for each, playing an excerpt of a piece in the scale at its own key’s pitch, lighting up its notes on the circle. With modes=1 (and no diatonic), it plays in the mode from the note at the top: the same degrees, the mode’s gaps.',
      },
      {
        name: 'turn',
        values: '0',
        description:
          'With modes, keep the circle still: shifting moves where the scale starts around it, and everything plays at its real pitch, transposed.',
      },
      {
        name: 'scale',
        values: '0',
        description: 'With modes, leave out the button that plays the scale, e.g. when there’s a tune to play instead.',
      },
      {
        name: 'diatonic',
        values: 'lydian',
        description:
          'With modes on the 12 chromatic notes: picks out our diatonic scale from the note at the top, its notes ringed, with a table of its gaps and how far each note is from the usual diatonic scale. Play the scale plays it.',
      },
      {
        name: 'anchor',
        values: '1 or fixed',
        description:
          'With diatonic: 1 gives two steppers instead of one. One turns the circle to put another chromatic note at the top, sounding at the base tone, the diatonic scale’s first note moving along so the scale stays about where it is; the other moves the diatonic scale’s first note around the circle, which stays where it is. fixed gives only the second.',
      },
      {
        name: 'pinned',
        values: '1',
        description:
          'With modes, play every scale starting at the base tone, so only the spacings change. Shifting the start note plays nothing.',
      },
    ],
    variants: [
      {
        name: 'The ever-tightening circle',
        released: '2026-11-28',
        title: 'The ever-tightening circle',
        query: 'size=12',
      },
      {
        name: 'α, β and γ on the octave circle',
        released: '2026-11-28',
        title: 'α, β and γ on the octave circle',
        query: 'size=3&fixed=1',
      },
      {
        name: 'The pentatonic circle',
        released: '2026-11-28',
        title: 'Five notes on the octave circle',
        query: 'size=5&fixed=1',
      },
      {
        name: 'The pentatonic scale from any note',
        released: '2026-11-29',
        title: 'Starting from any note',
        query: 'size=5&modes=1',
      },
      {
        name: 'The diatonic scale from any chromatic note, at the same pitch',
        released: '2026-11-30',
        title: 'The diatonic scale on any note',
        query: 'size=12&modes=1&pinned=1&diatonic=lydian',
      },
      {
        name: 'Shifting the scales: the chromatic notes under the base tone, or the diatonic scale around them',
        released: '2026-12-02',
        title: 'Shifting the scales',
        query: 'size=12&modes=1&diatonic=lydian&anchor=1',
      },
      {
        name: 'Shifting the diatonic scale around the chromatic notes, α staying at the base tone',
        released: '2026-12-02',
        title: 'Shifting the diatonic scale',
        query: 'size=12&modes=1&diatonic=lydian&anchor=fixed',
      },
      {
        name: 'Joy to the World over each version of the diatonic scale, at the same pitch',
        released: '2026-11-30',
        title: 'Joy to the World, at the same pitch',
        query: 'size=12&modes=1&pinned=1&diatonic=lydian&scale=0&tune=joy-to-the-world',
      },
      {
        name: 'Transposing Joy to the World around the chromatic notes',
        released: '2026-11-30',
        title: 'Joy to the World, in every key',
        query: 'size=12&modes=1&turn=0&diatonic=lydian&scale=0&tune=joy-to-the-world',
      },
      {
        name: 'Pentatonic songs',
        released: '2026-11-30',
        title: 'Pentatonic songs',
        query: 'size=5&fixed=1&tune=linus-and-lucy,amazing-grace,taps',
      },
      {
        name: 'The pentatonic scale from any note, at the same pitch, with Amazing Grace in each mode',
        released: '2026-12-10',
        title: 'Same starting pitch, different scale',
        query: 'size=5&modes=1&pinned=1&tune=amazing-grace',
      },
      {
        name: 'The diatonic modes: each note’s scale, at the same pitch',
        released: '2026-11-30',
        title: 'Diatonic modes',
        query: 'size=7&modes=1&pinned=1',
      },
      {
        name: 'Adding our 4th note (step-through)',
        released: '2026-11-29',
        title: 'Adding our 4th note',
        query:
          'size=3&max=4&table=notes&captions=' + ['Start with α, β and γ', 'Add 702 cents to γ to get δ'].join('|'),
      },
      {
        name: 'Adding our 5th note (step-through)',
        released: '2026-11-29',
        title: 'Adding our 5th note',
        query:
          'size=4&max=5&table=notes&captions=' + ['Start with α, β, γ and δ', 'Add 702 cents to δ to get ε'].join('|'),
      },
      {
        name: 'Adding our 6th and 7th notes (step-through)',
        released: '2026-11-29',
        title: 'Adding our 6th and 7th notes',
        query:
          'size=5&max=7&table=notes&captions=' +
          ['Start with α, β, γ, δ and ε', 'Add 702 cents to ε to get ζ', 'Add 702 cents to ζ to get η'].join('|'),
      },
      {
        name: 'From diatonic to chromatic (step-through)',
        released: '2026-11-30',
        title: 'From 7 notes to 12',
        query:
          'size=7&max=12&table=notes&captions=' +
          [
            'Start with the seven diatonic notes, α to η',
            'Add 702 cents to η to get θ',
            'Add 702 cents to θ to get ι',
            'Add 702 cents to ι to get κ',
            'Add 702 cents to κ to get λ',
            'Add 702 cents to λ to get μ',
          ].join('|'),
      },
      {
        name: 'Adding a 13th note (step-through)',
        released: '2026-11-30',
        title: 'Adding a 13th note',
        query:
          'size=12&max=13&table=notes&captions=' +
          ['Start with the twelve chromatic notes, α to μ', 'Add 702 cents to μ to get ν'].join('|'),
      },
      {
        name: 'From α to β to γ (step-through)',
        released: '2026-11-29',
        title: 'From α to β to γ',
        query:
          'size=1&max=3&table=0&captions=' +
          ['Start with α', 'Add 702 cents to α to get β', 'Add 702 cents to β to get γ'].join('|'),
      },
      { name: 'Starting at 5 notes', released: '2026-11-27', query: 'size=5' },
      { name: 'Starting at 7 notes', released: '2026-11-27', query: 'size=7' },
      { name: 'Starting at 53 notes', released: '2026-11-27', query: 'size=53' },
    ],
    Component: ScaleGeneratorDemo,
  },

  'number-line': {
    title: 'Number line',
    released: '2026-11-27',
    description:
      'Notes along a line, spaced by cents or by hertz: hear them, step through them, and see the gaps between neighbors.',
    parameters: [
      {
        name: 'notes',
        values: 'e.g. α0,β0,α1,β1,α2,β2',
        description:
          'Notes by Greek letter and octave, separated by commas. Use | between groups for a step-through, e.g. α1|β1|α2,γ2|γ1. Add home to highlight the home octave (α1 to α2) from that step on. Default α0,β0,α1,β1,α2,β2.',
      },
      {
        name: 'fifths',
        values: '1–12',
        description:
          'Instead of notes: the first this-many notes, each a fifth above the last, in one octave, plus α2.',
      },
      { name: 'scale', values: 'cents, hertz', description: 'Space notes by cents or by frequency. Default cents.' },
      {
        name: 'captions',
        values: 'text, | between steps',
        description:
          'What each step of a step-through says, beside its step number, e.g. “2 of 4”. Steps without one say which notes they add.',
      },
      { name: 'gaps', values: '1', description: 'Label the gap between neighboring notes.' },
      {
        name: 'fit',
        values: '1',
        description: 'Fit the line to the page instead of scrolling sideways, even if close notes crowd together.',
      },
      {
        name: 'ring',
        values: 'notes, e.g. α2',
        description: 'A ring around these notes, in their color, e.g. to point out the one added.',
      },
    ],
    // The six CodePen number lines this demo replaces (see legacy-demos/README.md).
    variants: [
      { name: 'An octave up', released: '2026-11-30', title: 'An octave up', query: 'notes=α1,α2&scale=hertz&ring=α2' },
      {
        name: 'An octave down',
        released: '2026-11-30',
        title: 'An octave down',
        query: 'notes=α0,α1,α2&scale=hertz&ring=α0',
      },
      {
        name: 'Our happy interval, by hertz',
        released: '2026-11-28',
        title: 'Our happy interval, by hertz',
        query: 'notes=α0,β0,α1,β1,α2,β2,α3,home&scale=hertz',
      },
      {
        name: 'Our happy interval, by pitch distance',
        released: '2026-12-14',
        title: 'Our happy interval, by pitch distance',
        query: 'notes=α0,β0,α1,β1,α2,β2,α3,home',
      },
      {
        name: 'α, β and γ over three octaves',
        released: '2026-11-28',
        title: 'α, β and γ over three octaves',
        query: 'notes=α0,β0,γ0,α1,β1,γ1,α2,β2,γ2,α3,home',
      },
      {
        name: '3’s a crowd, by hertz (step-through)',
        released: '2026-12-11',
        title: '3’s a crowd',
        query:
          'notes=α1|α2,home|β1|γ2|γ1&scale=hertz&fit=1&captions=' +
          [
            'Start with α1.',
            'Add α2 an octave above α1 to define our home octave.',
            'Add β1, our happy interval above α1.',
            'Add γ, our happy interval above β1. Name it γ2, because it is above α2.',
            'Add γ1 an octave below γ2.',
          ].join('|'),
      },
      {
        name: 'The quest for even spacing: 5 notes',
        released: '2026-11-27',
        title: 'The quest for even spacing',
        query: 'fifths=5&gaps=1',
      },
      { name: 'More evenness: 12 notes', released: '2026-11-27', title: 'More evenness', query: 'fifths=12&gaps=1' },
      {
        name: 'α0 to α5, by hertz: each octave twice as wide as the last',
        released: '2026-12-11',
        title: 'Octaves by hertz',
        query: 'notes=α0,α1,α2,α3,α4,α5&scale=hertz&fit=1',
      },
      {
        name: 'Our base note, then our “happy interval”, by hertz (step-through)',
        released: '2026-12-11',
        title: 'Our “happy interval”',
        query:
          'notes=α1|β1&scale=hertz&captions=' +
          ['Start with our base note, α1.', 'Add β1, our “happy interval” above α1.'].join('|'),
      },
      {
        name: 'The happy interval above α2, by hertz (step-through)',
        released: '2026-12-11',
        title: 'The happy interval, an octave up',
        query:
          'notes=α1,β1,α2|β2&scale=hertz&captions=' +
          ['Start with α1, β1 and α2.', 'Add β2, our happy interval above α2.'].join('|'),
      },
    ],
    Component: NumberLineDemo,
  },

  'circle-of-fifths': {
    title: 'Circle of fifths',
    released: '2026-11-30',
    description:
      'The scale’s notes in the order the fifths stack them, around a circle, with the cents from each to the next. Click a note to hear it.',
    parameters: [
      { name: 'size', values: '2–24', description: 'How many notes, from α. Default 7, the diatonic scale.' },
    ],
    variants: [
      {
        name: 'The diatonic circle of fifths',
        released: '2026-11-30',
        title: 'The diatonic circle of fifths',
        query: '',
      },
      { name: 'The 12-tone circle of fifths', released: '2026-11-28', title: 'The circle of fifths', query: 'size=12' },
    ],
    Component: CircleOfFifthsDemo,
  },

  'interval-lines': {
    title: 'Interval lines',
    released: '2026-11-30',
    description:
      'A stack of number lines over the same notes, each lighting up one pair and the interval between them, with a button to play it.',
    parameters: [
      {
        name: 'notes',
        values: 'notes, e.g. α1,γ1,β1',
        description: 'The notes every line shows. Default α1 to η2: the seven notes, and those a fifth above them.',
      },
      {
        name: 'pairs',
        values: 'two notes each, | between',
        description:
          'One line per pair, in this order, e.g. α1,β1|β1,γ2. Default: the ascending fifth from each note of the home octave. A pair whose interval differs from most is shown in red.',
      },
      {
        name: 'names',
        values: 'standard',
        description:
          'Show the notes by their standard letter names (α is F, β is C, and so on) instead of Greek letters. Notes beyond the seven diatonic ones keep their Greek names.',
      },
    ],
    variants: [
      {
        name: 'The fifth, perfect or not',
        released: '2026-11-30',
        title: 'One of these things is not like the other',
        query: '',
      },
      {
        name: 'Diatonic fifths, standard naming',
        released: '2026-12-08',
        title: 'Diatonic fifths, standard naming',
        query: 'names=standard',
      },
    ],
    Component: IntervalLinesDemo,
  },

  'note-buttons': {
    title: 'Note buttons',
    released: '2026-11-28',
    description: 'Buttons that play a note, or a few notes together, in the reader’s tone.',
    parameters: [
      {
        name: 'buttons',
        values: 'e.g. α1,γ1|α1,β1',
        description:
          'Notes by Greek letter and octave. Use | between buttons and , to join the notes one button plays together. Default α1.',
      },
      {
        name: 'label',
        values: 'cents',
        description:
          'Under a button with several notes, show how far apart they are in cents instead of their hertz. One that differs from most is shown in red.',
      },
      {
        name: 'grid',
        values: 'notes, e.g. α,γ,ε,β,δ',
        description:
          'Instead of buttons, a table of every pair of these notes: the first down the side, the second across the top. Each cell plays the pair, with the interval up from the first to the second in cents and as a ratio. Name the notes with their octaves (α0,β0,α1) to play them where they are, each heading with its hertz.',
      },
      {
        name: 'cells',
        values: 'play',
        description:
          'In the grid, just a play button in each cell, without the interval: the headings say what it plays.',
      },
    ],
    // The four CodePen pens this demo replaces (see legacy-demos/README.md).
    variants: [
      { name: 'Our base tone', released: '2026-11-28', title: 'Our base tone', query: 'buttons=α1' },
      { name: 'Two-note harmonies', released: '2026-11-28', title: 'Two-note harmonies', query: 'buttons=α1,γ1|α1,β1' },
      {
        name: 'The 12 chromatic fifths',
        released: '2026-11-30',
        title: 'The chromatic fifths',
        query:
          'label=cents&buttons=' +
          [
            'α1,β1',
            'θ1,ι1',
            'γ1,δ1',
            'κ1,λ1',
            'ε1,ζ1',
            'μ1,α2',
            'η1,θ2',
            'β1,γ2',
            'ι1,κ2',
            'δ1,ε2',
            'λ1,μ2',
            'ζ1,η2',
          ].join('|'),
      },
      {
        name: 'α1 and ν1, a comma apart',
        released: '2026-11-30',
        title: 'Almost the same note',
        query: 'buttons=α1|ν1',
      },
      {
        name: 'Every pair of α0 to α3 and β0 to β2, by hertz',
        released: '2026-12-11',
        title: 'Alphas and betas together',
        query: 'cells=play&grid=α0,β0,α1,β1,α2,β2,α3',
      },
      {
        name: 'Every pair in the pentatonic scale',
        released: '2026-11-30',
        title: 'Pentatonic harmonies',
        query: 'grid=α,γ,ε,β,δ',
      },
    ],
    Component: NoteButtonsDemo,
  },

  'pitch-helix': {
    title: 'The pitch helix',
    released: '2026-12-03',
    description:
      'A scale wound up a helix, one turn per octave, so every note of a pitch class lines up in a column. Step up or down: the helix turns and shifts to bring the next note to the front and plays it, from the lowest note the ear can hear to the highest.',
    parameters: [
      {
        name: 'size',
        values: '3, 5, 7 or 12',
        description:
          'How many notes per octave: α, β and γ alone, or the pentatonic, diatonic or chromatic scale. Default 5.',
      },
      {
        name: 'start',
        values: 'a note, e.g. γ2',
        description: 'The note at the front to begin with, if it’s in the scale and in hearing. Default α1.',
      },
    ],
    variants: [
      {
        name: 'α, β and γ on the pitch helix',
        released: '2026-12-04',
        query: 'size=3',
        title: 'α, β and γ on the pitch helix',
      },
      { name: 'The diatonic scale', released: '2026-12-03', query: 'size=7' },
      { name: 'The chromatic scale', released: '2026-12-03', query: 'size=12' },
    ],
    Component: PitchHelixDemo,
  },

  'line-to-circle': {
    title: 'From the number line to the octave circle',
    released: '2026-12-04',
    description:
      'α, β and γ over three octaves, in three steps: on the number line; wound up into the pitch helix, one turn per octave, each note in a column with its octaves; then flattened into the octave circle, each note’s octaves merged into one point. Step through the notes in any step to hear them.',
    parameters: [
      {
        name: 'captions',
        values: 'three captions, separated by |',
        description: 'What each step says, instead of the default captions.',
      },
    ],
    variants: [],
    Component: LineToCircleDemo,
  },

  'diatonic-names': {
    title: 'Naming the diatonic notes',
    released: '2026-12-08',
    description:
      'How the diatonic notes get their letters, on the octave circle: α; the six notes after it, a fifth at a time; a hypothetical naming, A to G from α; then the real one, the letters floating two notes up, so A is ε and α is F. Click a note to hear it.',
    parameters: [
      {
        name: 'captions',
        values: 'four captions, separated by |',
        description: 'What each step says, instead of the default captions.',
      },
    ],
    variants: [],
    Component: DiatonicNamesDemo,
  },

  'adding-sharps': {
    title: 'Adding the sharps',
    released: '2026-12-08',
    description:
      'From the seven diatonic notes, named, on the octave circle: the eighth note, a fifth above B, named F♯, then the next four, C♯ to A♯, each named as it lands. Click a note to hear it.',
    parameters: [
      {
        name: 'captions',
        values: 'three captions, separated by |',
        description: 'What each step says, instead of the default captions.',
      },
    ],
    variants: [],
    Component: AddingSharpsDemo,
  },

  'sharps-beyond-12': {
    title: 'Sharps beyond 12 notes',
    released: '2026-12-08',
    description:
      'From the 12 chromatic notes, named, on the octave circle: E♯ and B♯, a comma above F and C; F𝄪, the first double sharp; the rest of the double sharps; then F♯𝄪, a triple sharp. Click a note to hear it.',
    parameters: [
      {
        name: 'captions',
        values: 'five captions, separated by |',
        description: 'What each step says, instead of the default captions.',
      },
    ],
    variants: [],
    Component: SharpsBeyond12Demo,
  },

  'adding-flats': {
    title: 'Adding the flats',
    released: '2026-12-08',
    description:
      'From the seven diatonic notes, named, on the octave circle: a fifth down from F, a new note, β⁻, then named B♭; then the next four flats, E♭ to G♭, each named as it lands. Click a note to hear it.',
    parameters: [
      {
        name: 'captions',
        values: 'four captions, separated by |',
        description: 'What each step says, instead of the default captions.',
      },
    ],
    variants: [],
    Component: AddingFlatsDemo,
  },

  'two-chromatic-scales': {
    title: 'Two chromatic scales',
    released: '2026-12-08',
    description:
      'The seven diatonic notes on the octave circle, named, with a switch to fill them out to 12 with the five sharps or the five flats, to compare the two 12-note scales. Play the scale, or click a note to hear it.',
    parameters: [
      {
        name: 'show',
        values: 'sharps, flats',
        description: 'Start with the sharps or the flats on the circle. Default: the seven diatonic notes alone.',
      },
    ],
    variants: [
      { name: 'With the sharps', released: '2026-12-08', query: 'show=sharps' },
      { name: 'With the flats', released: '2026-12-08', query: 'show=flats' },
    ],
    Component: TwoChromaticScalesDemo,
  },

  'enharmonic-chromatic': {
    title: 'Enharmonic chromatic scale',
    released: '2026-12-22',
    description:
      'The 12-note chromatic scale with the sharps, on the octave circle, each sharp also named by its flat: F♯/G♭, C♯/D♭, G♯/A♭, D♯/E♭ and A♯/B♭. Play the scale, or click a note to hear it.',
    parameters: [],
    variants: [],
    Component: EnharmonicChromaticDemo,
  },

  'interval-names': {
    title: 'All possible interval names',
    released: '2026-12-11',
    description:
      'Pick two notes, each a letter with any number of sharps or flats, and see the interval from the first up to the second named, from a perfect fifth to a quadruply augmented fourth, with its size in cents. The octave circle rings both notes; play them one after the other, then together.',
    parameters: [
      {
        name: 'notes',
        values: 'two notes, e.g. C,Eb',
        description:
          'The two notes to start with: a letter, then # or ♯, x or 𝄪, b or ♭, 𝄫, as many as five sharps or flats in all. Default C,E.',
      },
    ],
    variants: [
      { name: 'A perfect fifth', released: '2026-12-08', query: 'notes=C,G' },
      { name: 'The diminished fifth, B to F', released: '2026-12-08', query: 'notes=B,F' },
      { name: 'Something wacky', released: '2026-12-08', query: 'notes=Fb,Bx' },
    ],
    Component: IntervalNamesDemo,
  },
  'chromatic-interval-names': {
    title: 'Interval names in the chromatic scale',
    released: '2026-12-22',
    description:
      'Pick two notes, each a letter with a flat, natural or sharp, and see the interval from the first up to the second named, with its size counted two ways, among the twelve notes of the chromatic scale: an arc outside the octave circle spans the letters it covers, and hops inside count its chromatic steps. A table beside it gives the steps taken and the notes spanned.',
    parameters: [
      {
        name: 'notes',
        values: 'two notes, e.g. F#,Bb',
        description:
          'The two notes to start with: a letter, then # or ♯ for a sharp, or b or ♭ for a flat. More than one counts as one. Default C,E.',
      },
    ],
    variants: [
      { name: 'A perfect fifth', released: '2026-12-22', query: 'notes=C,G' },
      { name: 'A diminished fourth, F♯ to B♭', released: '2026-12-22', query: 'notes=F%23,Bb' },
    ],
    Component: ChromaticIntervalsDemo,
  },
  'diatonic-interval-names': {
    title: 'Diatonic interval names',
    released: '2026-12-11',
    description:
      'Pick two natural notes and see the interval from the first up to the second named, with its size counted two ways: an arc outside the octave circle spans the natural notes it covers, and hops inside count its chromatic steps. A table beside it gives the steps taken and the notes spanned, diatonic and chromatic.',
    parameters: [
      {
        name: 'notes',
        values: 'two letters, e.g. C,E',
        description: 'The two natural notes to start with. Default C,E.',
      },
      {
        name: 'picker',
        values: 'dial',
        description:
          'Pick both notes on one two-way dial, a 3×3 window onto the table of intervals (note 1 down the side, note 2 across the top), instead of two rows of letters.',
      },
    ],
    variants: [
      { name: 'A perfect fifth', released: '2026-12-11', query: 'notes=C,G' },
      { name: 'Past the top of the circle: E up to A', released: '2026-12-11', query: 'notes=E,A' },
      { name: 'With a two-way dial', released: '2026-12-12', query: 'picker=dial' },
    ],
    Component: DiatonicIntervalsDemo,
  },
  'scale-spelling': {
    title: 'Spelling the scale',
    released: '2026-12-11',
    description:
      'The 12 chromatic notes on the octave circle, named with sharps. Pick the note our diatonic scale starts on: its seven notes are ringed, and spelled below, each letter once. Past A♯, a name is for a note beyond the 12, so the note played for it is given too, e.g. E♯ (using F).',
    parameters: [
      {
        name: 'start',
        values: 'one of the 12 notes, e.g. C#',
        description: 'The note the scale starts on, with # or ♯ for a sharp. Default F.',
      },
    ],
    variants: [{ name: 'From C♯, with notes beyond the 12', released: '2026-12-11', query: 'start=C%23' }],
    Component: ScaleSpellingDemo,
  },
};

/** A demo's page, by its slug, with or without the closing slash. */
const DEMO_PATH = withExamples(/^\/demos\/(?<slug>[a-z0-9-]+)\/?$/, {
  matches: { '/demos/harmonic-tone/': { slug: 'harmonic-tone' }, '/demos/clang': { slug: 'clang' } },
  rejects: ['/demos/', '/demos/clang/extra/', '/intro/', '/demos/Clang/'],
});

/** Every demo accepts this, for the title in its header bar. */
export const TITLE_PARAMETER = 'title';

/** The header title for a demo: the URL's `title`, if given, or else the demo's name. */
export function demoTitle(slug: string, params: URLSearchParams): string {
  return params.get(TITLE_PARAMETER)?.trim() || (DEMOS[slug]?.title ?? '');
}

/** The demo an embed URL points to, with its configuration, or null. */
export function demoFromUrl(
  url: string | undefined,
  currentHost = globalThis.location?.host,
): { slug: string; Demo: DemoComponent; params: URLSearchParams; title: string } | null {
  if (!url) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const isOurs = isDemoHost(parsed.host) || (currentHost !== undefined && parsed.host === currentHost);
  if (!isOurs || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) {
    return null;
  }

  const slug = parsed.pathname.match(DEMO_PATH)?.groups?.slug;
  const Demo = slug ? DEMOS[slug]?.Component : undefined;
  if (!slug || !Demo) {
    return null;
  }

  return { slug, Demo, params: parsed.searchParams, title: demoTitle(slug, parsed.searchParams) };
}

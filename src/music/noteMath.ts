/**
 * Notes written in the story's text, in plain text ("α1") or as KaTeX
 * ("\alpha_1", "α_1"), so the reader can show them all as KaTeX and make
 * them playable.
 */

import { withExamples } from '../regex.ts';
import { DOWN, GREEK_NAMES } from './pitchClasses.ts';

/**
 * The KaTeX command for each Greek letter. ε is "\varepsilon", the shape of
 * the plain letter (KaTeX's "\epsilon" draws ϵ). Omicron has no command;
 * it's the Latin o.
 */
const LATEX_NAMES: Record<string, string> = {
  α: '\\alpha',
  β: '\\beta',
  γ: '\\gamma',
  δ: '\\delta',
  ε: '\\varepsilon',
  ζ: '\\zeta',
  η: '\\eta',
  θ: '\\theta',
  ι: '\\iota',
  κ: '\\kappa',
  λ: '\\lambda',
  μ: '\\mu',
  ν: '\\nu',
  ξ: '\\xi',
  ο: 'o',
  π: '\\pi',
  ρ: '\\rho',
  σ: '\\sigma',
  τ: '\\tau',
  υ: '\\upsilon',
  φ: '\\phi',
  χ: '\\chi',
  ψ: '\\psi',
  ω: '\\omega',
};

/** The other way round, including other commands for the same letters (\epsilon, \vartheta…). */
const LETTERS_BY_COMMAND: Record<string, string> = {
  ...Object.fromEntries(Object.entries(LATEX_NAMES).map(([letter, command]) => [command.replace('\\', ''), letter])),
  epsilon: 'ε',
  vartheta: 'θ',
  varphi: 'φ',
  varpi: 'π',
  varrho: 'ρ',
  varsigma: 'σ',
};

/** A note's name, its octave optional: a letter, a superscript minus if counted down from α, an octave. */
const NOTE_NAME = withExamples(/^(?<letter>\p{Script=Greek})(?<down>⁻?)(?<octave>\d*)$/u, {
  matches: {
    α1: { letter: 'α', down: '', octave: '1' },
    'β⁻1': { letter: 'β', down: '⁻', octave: '1' },
    γ: { letter: 'γ', down: '', octave: '' },
  },
  rejects: ['a1', 'α-1', 'α1 '],
});

/** A note as KaTeX: "α1" → "\alpha_{1}", "β⁻1" → "\beta^{-}_{1}", or a bare pitch class "α" → "\alpha". */
export function noteToLatex(name: string): string {
  const { letter = '', down, octave } = name.match(NOTE_NAME)?.groups ?? {};
  const command = `${LATEX_NAMES[letter] ?? letter}${down ? '^{-}' : ''}`;
  return octave ? `${command}_{${octave}}` : command;
}

/** A superscript minus, as KaTeX writes it: "^-", "^{-}", or with a Unicode minus. */
const LATEX_DOWN = withExamples(/\^\s*(?:\{\s*[-−]\s*\}|[-−])/, {
  matches: { '\\beta^-_1': '^-', '\\beta_1^{-}': '^{-}', '\\beta^{ − }_1': '^{ − }' },
  rejects: ['\\beta_1', 'α_1^{3:2}', '\\beta_1 - 1'],
});

/** A single note in KaTeX, any minus taken out: a letter, as a command or itself, then its octave, braced or not. */
const LATEX_NOTE = withExamples(
  /^(?:\\(?<command>[a-z]+)|(?<letter>\p{Script=Greek}))\s*_\s*(?:\{\s*(?<bracedOctave>\d+)\s*\}|(?<octave>\d))$/u,
  {
    matches: {
      '\\beta_1': { command: 'beta', octave: '1' },
      '\\alpha_{12}': { command: 'alpha', bracedOctave: '12' },
      'β _ 2': { letter: 'β', octave: '2' },
    },
    rejects: ['\\beta', 'α_12', 'α_1^{3:2}', 'x\\beta_1'],
  },
);

/**
 * The note a KaTeX expression is, if it's exactly one, e.g. "\beta_1",
 * "\beta_{1}" or "β_1" → "β1". A minus as a superscript, before or after the
 * octave, counts fifths down from α: "\beta^-_1" or "\beta_1^-" → "β⁻1".
 * Anything more ("α_1^{3:2}") is null.
 */
export function noteFromLatex(expression: string): string | null {
  // The note, once any superscript minus is taken out.
  const down = LATEX_DOWN.test(expression);
  const match = expression.replace(LATEX_DOWN, '').trim().match(LATEX_NOTE)?.groups;
  if (!match) {
    return null;
  }

  const letter = match.letter ?? LETTERS_BY_COMMAND[match.command!];
  return letter && GREEK_NAMES.includes(letter)
    ? `${letter}${down ? DOWN : ''}${match.bracedOctave ?? match.octave}`
    : null;
}

/** A ratio step, e.g. [4, 3] for "4:3": the note that much above the one before. */
export type RatioStep = [number, number];

/** A note in our ratio notation: its letter, as a command or itself; its octave, if any; then the ratios, as a superscript. */
const RATIO_NOTE = withExamples(
  /^(?<letterPart>\\[a-z]+|\p{Script=Greek})\s*(?:_\s*(?:\{\s*(?<bracedOctave>\d+)\s*\}|(?<octave>\d)))?\s*\^\s*\{(?<superscript>[^{}]*)\}$/u,
  {
    matches: {
      'α_1^{4:3}': { letterPart: 'α', octave: '1', superscript: '4:3' },
      '\\alpha_{2}^{4:3 \\rightarrow 3:2}': {
        letterPart: '\\alpha',
        bracedOctave: '2',
        superscript: '4:3 \\rightarrow 3:2',
      },
      'α^{3:2}': { letterPart: 'α', superscript: '3:2' },
    },
    rejects: ['α_1', 'α_1^2', 'α_1^{4:3} + 1'],
  },
);

/** An arrow between the ratios in a superscript, however KaTeX writes it. */
const ARROW = withExamples(/\\rightarrow|\\to|→/, {
  matches: { '4:3 \\rightarrow 3:2': '\\rightarrow', '4:3 \\to 3:2': '\\to', '4:3 → 3:2': '→' },
  rejects: ['4:3, 3:2'],
});

/** One ratio, e.g. "4:3": the note that much above the one before. */
const RATIO_STEP = withExamples(/^(?<above>\d+)\s*:\s*(?<below>\d+)$/, {
  matches: { '4:3': { above: '4', below: '3' }, '3 : 2': { above: '3', below: '2' } },
  rejects: ['4/3', '4:3:2', 'four:three'],
});

/**
 * A note reached by frequency ratios, written as the story does in its
 * notation: the starting note with the ratios as a superscript, chained with
 * arrows. "α_1^{4:3}" is the note a 4:3 ratio above α1, and
 * "α_1^{4:3 \rightarrow 3:2}" the note a 3:2 ratio above that. Without an
 * octave ("α^{3:2}"), the note is in the home octave, α1. Null for anything
 * else.
 */
export function ratioNoteFromLatex(expression: string): { note: string; steps: RatioStep[] } | null {
  const match = expression.trim().match(RATIO_NOTE)?.groups;
  if (!match) {
    return null;
  }

  const { letterPart = '', bracedOctave, octave, superscript = '' } = match;
  const letter = letterPart.startsWith('\\') ? LETTERS_BY_COMMAND[letterPart.slice(1)] : letterPart;
  if (!letter || !GREEK_NAMES.includes(letter)) {
    return null;
  }

  const steps = superscript.split(ARROW).map((step) => step.trim().match(RATIO_STEP)?.groups);
  if (steps.some((step) => !step)) {
    return null;
  }

  return {
    note: `${letter}${bracedOctave ?? octave ?? '1'}`,
    steps: steps.map((step) => [Number(step!.above), Number(step!.below)]),
  };
}

/** A Greek note letter, with or without an octave, standing alone in text. */
const NOTE_TOKEN = withExamples(/(?<![\p{L}\p{N}])(?<letter>\p{Script=Greek})⁻?(?<octave>\d{1,2})?(?![\p{L}\p{N}])/gu, {
  matches: {
    'at α1 and': { letter: 'α', octave: '1' },
    'from β⁻1': { letter: 'β', octave: '1' },
    'just α.': { letter: 'α' },
  },
  rejects: ['xα12y', 'α123', 'alpha 1'],
});

/**
 * Split plain text into prose and notes, e.g. "at α1 and β1" → ["at ", {α1},
 * " and ", {β1}]. By default only notes with an octave count; with
 * `bareLetters`, a pitch class on its own ("α") does too, as in the demos,
 * where a lone Greek letter always names a note.
 */
export function splitNotes(text: string, { bareLetters = false } = {}): (string | { note: string })[] {
  const parts: (string | { note: string })[] = [];
  let last = 0;

  for (const match of text.matchAll(NOTE_TOKEN)) {
    const { letter = '', octave } = match.groups ?? {};
    if (!GREEK_NAMES.includes(letter) || (!octave && !bareLetters)) {
      continue;
    }
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    parts.push({ note: match[0] });
    last = match.index + match[0].length;
  }

  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts;
}

/**
 * Notes written in the story's text, in plain text ("α1") or as KaTeX
 * ("\alpha_1", "α_1"), so the reader can show them all as KaTeX and make
 * them playable.
 */

import { GREEK_NAMES } from './pitchClasses.ts';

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

/** A note as KaTeX: "α1" → "\alpha_{1}", or a bare pitch class "α" → "\alpha". */
export function noteToLatex(name: string): string {
  const [, letter, octave] = name.match(/^(\p{Script=Greek})(\d*)$/u) ?? [];
  const command = LATEX_NAMES[letter] ?? letter;
  return octave ? `${command}_{${octave}}` : command;
}

/**
 * The note a KaTeX expression is, if it's exactly one, e.g. "\beta_1",
 * "\beta_{1}" or "β_1" → "β1". Anything more ("α_1^{3:2}") is null.
 */
export function noteFromLatex(expression: string): string | null {
  const match = expression.trim().match(/^(?:\\([a-z]+)|(\p{Script=Greek}))\s*_\s*(?:\{\s*(\d+)\s*\}|(\d))$/u);
  if (!match) {
    return null;
  }

  const letter = match[2] ?? LETTERS_BY_COMMAND[match[1]];
  return letter && GREEK_NAMES.includes(letter) ? `${letter}${match[3] ?? match[4]}` : null;
}

/** A Greek note letter, with or without an octave, standing alone: "α1" or "α", but not "xα12y". */
const NOTE_TOKEN = /(?<![\p{L}\p{N}])(\p{Script=Greek})(\d{1,2})?(?![\p{L}\p{N}])/gu;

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
    if (!GREEK_NAMES.includes(match[1]) || (!match[2] && !bareLetters)) {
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

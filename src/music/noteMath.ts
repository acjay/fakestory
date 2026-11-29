/**
 * Notes written in the story's text, in plain text ("α1") or as KaTeX
 * ("\alpha_1", "α_1"), so the reader can show them all as KaTeX and make
 * them playable.
 */

import { GREEK_NAMES } from './pitchClasses.ts';

/**
 * The KaTeX command for each Greek letter, as the story writes them (e.g.
 * "\epsilon" for ε). Omicron has no command; it's the Latin o.
 */
const LATEX_NAMES: Record<string, string> = {
  α: '\\alpha',
  β: '\\beta',
  γ: '\\gamma',
  δ: '\\delta',
  ε: '\\epsilon',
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

/** The other way round, including variant commands (\varepsilon, \vartheta…). */
const LETTERS_BY_COMMAND: Record<string, string> = {
  ...Object.fromEntries(Object.entries(LATEX_NAMES).map(([letter, command]) => [command.replace('\\', ''), letter])),
  varepsilon: 'ε',
  vartheta: 'θ',
  varphi: 'φ',
  varpi: 'π',
  varrho: 'ρ',
  varsigma: 'σ',
};

/** "α1" as KaTeX: "\alpha_1". */
export function noteToLatex(name: string): string {
  const [, letter, octave] = name.match(/^(\p{Script=Greek})(\d+)$/u) ?? [];
  return `${LATEX_NAMES[letter] ?? letter}_{${octave}}`;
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

/** A Greek note letter and an octave, standing alone: "α1" but not "α" or "xα12y". */
const PLAIN_NOTE = /(?<![\p{L}\p{N}])(\p{Script=Greek})(\d{1,2})(?![\p{L}\p{N}])/gu;

/** Split plain text into prose and notes, e.g. "at α1 and β1" → ["at ", {α1}, " and ", {β1}]. */
export function splitNotes(text: string): (string | { note: string })[] {
  const parts: (string | { note: string })[] = [];
  let last = 0;

  for (const match of text.matchAll(PLAIN_NOTE)) {
    if (!GREEK_NAMES.includes(match[1])) {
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

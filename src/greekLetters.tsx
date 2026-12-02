/**
 * Tooltips for Greek letters: hovering one shows its name and its place in
 * the Greek alphabet, e.g. "alpha: 1st Greek letter", for readers who
 * don't know the alphabet. Used wherever the story and demos show Greek
 * letters: in text, in KaTeX, and in the demos' SVG note labels.
 */

import type { ReactNode } from 'react';
import { replaceMatches } from './regex';

/** The Greek alphabet, in order. */
const LETTER_NAMES = [
  'alpha',
  'beta',
  'gamma',
  'delta',
  'epsilon',
  'zeta',
  'eta',
  'theta',
  'iota',
  'kappa',
  'lambda',
  'mu',
  'nu',
  'xi',
  'omicron',
  'pi',
  'rho',
  'sigma',
  'tau',
  'upsilon',
  'phi',
  'chi',
  'psi',
  'omega',
];

const LOWERCASE = 'αβγδεζηθικλμνξοπρστυφχψω';
const UPPERCASE = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ';

/**
 * Other shapes of the same letters, as KaTeX draws some of them (\phi is
 * ϕ, \epsilon is ϵ, \vartheta is ϑ…), and the final sigma.
 */
const VARIANTS: Record<string, string> = { ϵ: 'ε', ϑ: 'θ', ϕ: 'φ', ϖ: 'π', ϱ: 'ρ', ς: 'σ', ϰ: 'κ' };

/** "alpha: 1st Greek letter" for α, "capital delta: 4th Greek letter" for Δ, or undefined for anything else. */
export function greekLetterTitle(char: string): string | undefined {
  const letter = VARIANTS[char] ?? char;

  const lower = LOWERCASE.indexOf(letter);
  if (lower !== -1) {
    return `${LETTER_NAMES[lower]}: ${ordinal(lower + 1)} Greek letter`;
  }

  const upper = UPPERCASE.indexOf(letter);
  if (upper !== -1) {
    return `capital ${LETTER_NAMES[upper]}: ${ordinal(upper + 1)} Greek letter`;
  }

  return undefined;
}

/** 1 → "1st", 2 → "2nd", 3 → "3rd", 4 → "4th", 21 → "21st". */
function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
}

const GREEK_LETTER = new RegExp(`[${LOWERCASE}${UPPERCASE}${Object.keys(VARIANTS).join('')}]`, 'gu');

/** Plain text, with each Greek letter in a span with its tooltip. */
export function withGreekLetterTitles(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(GREEK_LETTER)) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    parts.push(
      <span key={match.index} title={greekLetterTitle(match[0])}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }

  if (parts.length === 0) {
    return text;
  }
  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts;
}

/**
 * KaTeX's HTML, with each Greek letter in a span with its tooltip. Only the
 * visible part changes: KaTeX also writes MathML for screen readers, which
 * comes first and is left as it is. KaTeX sometimes puts several letters in
 * one span ("ϕε"), so each letter gets its own.
 */
export function katexWithGreekLetterTitles(html: string): string {
  const visibleStart = html.indexOf('<span class="katex-html"');
  if (visibleStart === -1) {
    return html;
  }

  // Text between tags: ">α1<".
  const visible = replaceMatches(
    html.slice(visibleStart),
    />(?<text>[^<]+)</g,
    ({ text = '' }) => `>${text.replace(GREEK_LETTER, titledLetterHtml)}<`,
  );

  return html.slice(0, visibleStart) + visible;
}

function titledLetterHtml(letter: string): string {
  return `<span title="${greekLetterTitle(letter)}">${letter}</span>`;
}

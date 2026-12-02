/**
 * Regular-expression helpers. Patterns name their capture groups, e.g.
 * `(?<letter>[A-G])`, so code reads them by name rather than by position.
 */

/** A match's named groups, any that didn't take part left undefined. */
export type Groups = Record<string, string | undefined>;

/**
 * `text.replace(pattern, …)`, with each match's named groups given by name:
 * `replaceMatches("C#", ACCIDENTAL, ({ letter, sign }) => …)`.
 */
export function replaceMatches(
  text: string,
  pattern: RegExp,
  replace: (groups: Groups, match: string) => string,
): string {
  return text.replace(pattern, (match: string, ...rest: unknown[]) => {
    // With named groups, a replacer's last argument is the groups object.
    const groups = rest.at(-1);
    return replace(typeof groups === 'object' && groups !== null ? (groups as Groups) : {}, match);
  });
}

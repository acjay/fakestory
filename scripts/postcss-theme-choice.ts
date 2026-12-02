/**
 * A PostCSS plugin that lets the reader's light/dark choice override the
 * system's (see src/theme.ts). The stylesheets keep writing dark mode the
 * usual way, in `@media (prefers-color-scheme: dark)`; this turns each such
 * block into two:
 *
 *   - the media query, for readers who haven't chosen, i.e. without
 *     `data-theme="light"` on <html>;
 *   - the same rules for `data-theme="dark"`, whatever the system says.
 *
 * The added conditions are wrapped in :where(), so every rule keeps its
 * specificity and the cascade works as it did.
 */

import type { AtRule, Plugin, Rule } from 'postcss';
import { withExamples } from '../src/regex.ts';

/** A media query for dark mode alone: the only kind this plugin rewrites. */
const DARK_QUERY = withExamples(/^\(\s*prefers-color-scheme:\s*dark\s*\)$/, {
  matches: {
    '(prefers-color-scheme: dark)': '(prefers-color-scheme: dark)',
    '( prefers-color-scheme:dark )': '( prefers-color-scheme:dark )',
  },
  rejects: ['(prefers-color-scheme: light)', 'screen and (prefers-color-scheme: dark)', '(max-width: 640px)'],
});

export function themeChoice(): Plugin {
  return {
    postcssPlugin: 'theme-choice',
    Once(root) {
      const blocks: AtRule[] = [];
      root.walkAtRules('media', (atRule) => {
        if (DARK_QUERY.test(atRule.params.trim())) {
          blocks.push(atRule);
        }
      });

      for (const block of blocks) {
        // Chosen dark: the same rules, outside the media query.
        const chosen = block.clone();
        chosen.walkRules((rule) => scope(rule, "[data-theme='dark']"));
        block.after(chosen.nodes);

        // System dark, unless light was chosen.
        block.walkRules((rule) => scope(rule, ":not([data-theme='light'])"));
      }
    },
  };
}

/** Limit a rule to pages whose <html> matches `condition`, e.g. "[data-theme='dark']". */
function scope(rule: Rule, condition: string) {
  // Rules inside keyframes are steps, not selectors.
  if (rule.parent?.type === 'atrule' && /keyframes$/i.test((rule.parent as AtRule).name)) {
    return;
  }

  rule.selectors = rule.selectors.map((selector) =>
    selector.startsWith(':root')
      ? `:root:where(${condition})${selector.slice(':root'.length)}`
      : `:where(:root${condition}) ${selector}`,
  );
}

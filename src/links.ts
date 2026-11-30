/**
 * How the reader treats links in rich text.
 */

const SAFE_PROTOCOLS = ['https:', 'http:', 'mailto:'];

/**
 * Return the href if it's safe to render as a link, or undefined. This blocks
 * `javascript:` and other script-capable URLs coming from content.
 */
export function safeHref(href?: string | null): string | undefined {
  if (!href) {
    return undefined;
  }

  // In-page anchors.
  if (href.startsWith('#')) {
    return href;
  }

  try {
    return SAFE_PROTOCOLS.includes(new URL(href).protocol) ? href : undefined;
  } catch {
    return undefined;
  }
}

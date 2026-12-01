/// <reference types="vite/client" />

/** On a preview build, a link to its pull request (see scripts/previewLink.ts); null otherwise. Set by vite.config.ts. */
declare const __PREVIEW_LINK__: { url: string; label: string } | null | undefined;

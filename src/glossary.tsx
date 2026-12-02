/**
 * The glossary in the reader: every use of a defined term, in the story and
 * in popups, opens its definition. Terms aren't marked in the text, so they
 * don't distract; they're highlighted on hover, like a footnote's words.
 *
 * Inside a popup (a definition or a footnote), a term opens in the same
 * popup instead of a new one, with a back button to where the reader came
 * from, so they can drill down through definitions and find their way back.
 *
 * Entries come from "Glossary: " comments in Notion (src/annotations.ts).
 */

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { RichTextView } from './RichTextView';
import type { GlossaryEntry } from './model';
import { pluralPattern } from './plurals';
import { useReferences } from './references';
import { useKeepInWindow, usePopup } from './usePopup';

// ---------------------------------------------------------------------------
// Finding terms in text
// ---------------------------------------------------------------------------

/** A piece of text: plain, or a use of a glossary term. */
export type TermPart = string | { termId: string; text: string };

type TermFinder = (text: string) => TermPart[];

const finders = new WeakMap<Record<string, GlossaryEntry>, TermFinder>();

/**
 * Splits text into plain text and uses of the glossary's terms: whole words,
 * in any case, also in the plural ("perfect fifths") unless an entry says
 * "(sic)", by their names or other names. Longer names win where they overlap ("perfect fifth" over "fifth").
 */
export function termFinder(glossary: Record<string, GlossaryEntry>): TermFinder {
  const cached = finders.get(glossary);
  if (cached) {
    return cached;
  }

  // Every name, other names included, longest first, so the longest match wins.
  const names = Object.entries(glossary)
    .flatMap(([termId, entry]) =>
      [entry.name, ...(entry.synonyms ?? [])].map((name) => ({ termId, name: name.trim(), verbatim: entry.verbatim })),
    )
    .filter(({ name }) => name)
    .sort((a, b) => b.name.length - a.name.length);
  // Each name, and its plural unless the entry says "(sic)", in a group named
  // after its place in the list ("name0", "name1"…), to tell which matched.
  const groupName = (index: number) => `name${index}`;
  const termIds = new Map(names.map(({ termId }, index) => [groupName(index), termId]));
  const alternatives = names.map(({ name, verbatim }, index) => {
    const source = verbatim ? name.split(/\s+/).map(escapeRegExp).join('\\s+') : pluralPattern(name, escapeRegExp);
    return `(?<${groupName(index)}>${source})`;
  });
  const pattern =
    names.length > 0 ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternatives.join('|')})(?![\\p{L}\\p{N}])`, 'giu') : null;

  const find: TermFinder = (text) => {
    if (!pattern) {
      return [text];
    }

    const parts: TermPart[] = [];
    let end = 0;
    for (const match of text.matchAll(pattern)) {
      // Which term matched: the one whose group took part.
      const group = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0];
      const termId = termIds.get(group ?? '')!;
      if (match.index > end) {
        parts.push(text.slice(end, match.index));
      }
      parts.push({ termId, text: match[0] });
      end = match.index + match[0].length;
    }
    if (end < text.length) {
      parts.push(text.slice(end));
    }
    return parts;
  };

  finders.set(glossary, find);
  return find;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------------------------------------------------------------------------
// Where terms are looked up
// ---------------------------------------------------------------------------

type TermScope = {
  /** Whether terms here open their definitions: not in headings, for one. */
  enabled: boolean;

  /** A term not to link here: the one being defined. */
  skip?: string;

  /** Inside a popup: show a term there, rather than in a popup of its own. */
  open?: (termId: string) => void;

  /** On the glossary page: link a term to its entry there. */
  href?: (termId: string) => string;
};

const TermScopeContext = createContext<TermScope>({ enabled: true });

/** Splits text into plain text and the terms to link here. */
export function useTermFinder(): TermFinder {
  const { glossary } = useReferences();
  const scope = useContext(TermScopeContext);

  if (!scope.enabled) {
    return (text) => [text];
  }
  const find = termFinder(glossary);
  return (text) =>
    find(text).map((part) => (typeof part !== 'string' && part.termId === scope.skip ? part.text : part));
}

/** Text in which terms stay plain, e.g. a heading. */
export function WithoutTerms({ children }: { children: ReactNode }) {
  return <TermScopeContext.Provider value={{ enabled: false }}>{children}</TermScopeContext.Provider>;
}

// ---------------------------------------------------------------------------
// A term, and its popup
// ---------------------------------------------------------------------------

/** A use of a term: opens its definition, in a popup or, inside one, in its place. */
export function GlossaryTerm({ termId, children }: { termId: string; children: ReactNode }) {
  const scope = useContext(TermScopeContext);
  const { open, toggle, containerRef, popupId } = usePopup<HTMLSpanElement>();
  const popupRef = useRef<HTMLSpanElement>(null);
  useKeepInWindow(popupRef, open);

  if (scope.href) {
    return <a href={scope.href(termId)}>{children}</a>;
  }
  if (scope.open) {
    return (
      <button type="button" className="glossary-term" onClick={() => scope.open?.(termId)}>
        {children}
      </button>
    );
  }

  return (
    <span className="glossary" ref={containerRef} data-open={open || undefined}>
      <button
        type="button"
        className="glossary-term"
        aria-expanded={open}
        aria-controls={open ? popupId : undefined}
        onClick={toggle}
      >
        {children}
      </button>
      {open && (
        <span id={popupId} className="detail-body" ref={popupRef}>
          <DetailTrail termId={termId} />
        </span>
      )}
    </span>
  );
}

/**
 * A popup's contents: a term's definition (`termId`), or other content, like a
 * footnote (`children`). Terms in it open here, in turn, with a back button.
 */
export function DetailTrail({ termId, children, label }: { termId?: string; children?: ReactNode; label?: string }) {
  const { glossary } = useReferences();

  // The terms opened from here, in order; the last is showing.
  const [trail, setTrail] = useState<string[]>([]);
  const showing = trail.at(-1) ?? termId;
  const previous = trail.length > 1 ? trail.at(-2) : trail.length === 1 ? termId : undefined;

  // After moving along the trail, keyboard focus goes to the new title.
  const titleRef = useRef<HTMLElement>(null);
  const hasMoved = useRef(false);
  useEffect(() => {
    if (hasMoved.current) {
      titleRef.current?.focus();
    }
  }, [trail]);

  const move = (next: string[]) => {
    hasMoved.current = true;
    setTrail(next);
  };
  const open = (id: string) => {
    if (id !== showing) {
      move([...trail, id]);
    }
  };

  const entry = showing ? glossary[showing] : undefined;
  const previousLabel = previous ? titleCase(glossary[previous]?.name ?? '') : (label ?? 'Back');

  return (
    <span className="detail-trail">
      {trail.length > 0 && (
        <button
          type="button"
          className="detail-back"
          aria-label={`Back to ${previousLabel}`}
          onClick={() => move(trail.slice(0, -1))}
        >
          <span aria-hidden="true">‹</span> {previousLabel}
        </button>
      )}

      {entry ? (
        <>
          <strong className="detail-title" ref={titleRef} tabIndex={-1}>
            {titleCase(entry.name)}
          </strong>
          <span className="detail-text">
            <TermScopeContext.Provider value={{ enabled: true, skip: showing, open }}>
              <RichTextView values={entry.definition} />
            </TermScopeContext.Provider>
          </span>
        </>
      ) : (
        <span className="detail-text" ref={titleRef} tabIndex={-1}>
          <TermScopeContext.Provider value={{ enabled: true, open }}>{children}</TermScopeContext.Provider>
        </span>
      )}
    </span>
  );
}

/** Links to glossary entries, below a footnote about words that are also terms. */
export function GlossaryLinks({ termIds }: { termIds: string[] }) {
  const { glossary } = useReferences();

  return (
    <span className="detail-see-also">
      {termIds.map((termId) => (
        <span key={termId} className="detail-see-also-item">
          See glossary entry for{' '}
          <GlossaryTerm termId={termId}>
            <em>{glossary[termId]?.name}</em>
          </GlossaryTerm>
        </span>
      ))}
    </span>
  );
}

/**
 * The glossary page: every entry, alphabetically, with its other names. Terms
 * in a definition link to their own entries on the page.
 */
export function GlossaryPage() {
  const { glossary } = useReferences();
  const entries = Object.entries(glossary).sort(([, a], [, b]) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
  );

  return (
    <div className="reading glossary-page">
      <h1 className="glossary-page-title">Glossary</h1>

      {entries.length === 0 ? (
        <p>No terms yet.</p>
      ) : (
        <dl className="glossary-list">
          {entries.map(([termId, entry]) => (
            <div key={termId} id={termId} className="glossary-entry">
              <dt>{titleCase(entry.name)}</dt>
              {entry.synonyms && entry.synonyms.length > 0 && (
                <dd className="glossary-entry-also">Also: {entry.synonyms.join(', ')}</dd>
              )}
              <dd>
                <TermScopeContext.Provider value={{ enabled: true, skip: termId, href: (id) => `#${id}` }}>
                  <RichTextView values={entry.definition} />
                </TermScopeContext.Provider>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function titleCase(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

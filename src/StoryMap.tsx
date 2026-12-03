/**
 * Where you are in the story, at the top of each page: a row of pills, one
 * per part. The part you're in is open, with its title and a dot for each of
 * its pages, yours ringed. The others are small closed pills, all alike,
 * that open to their dots on hover (or focus). One you move off fades back
 * to blank but keeps its width for a while, so the parts after it don't jump
 * out from under the pointer (see `useOpening`). Pointing at a
 * dot opens the pill downward, like a tab, onto a panel with its section's
 * title and first line, so you can see what's before and after without
 * leaving the page. By touch, a tap does what pointing does: on a closed
 * part, opens it; on a dot, or the title of the part you're in, shows its
 * panel. Then the panel is the link to the page (see `useTouch`). On narrow screens, it's a line of text and a bar
 * of how far through the story you are instead.
 */

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';

import type { SectionPage } from './sectionPages';
import { pageHref, START_PAGE } from './sectionPages';
import { summaryOf } from './shareTags';

/** A part and its pages: its own page (its introduction), then its sections', each with its first line. */
export type MapPart = { title: string; pages: { id: string; title: string; summary?: string }[] };

/** The story's pages grouped by part, leaving out the opening page, which comes before them all. */
export function storyMap(pages: SectionPage[]): MapPart[] {
  const parts: MapPart[] = [];

  for (const page of pages) {
    if (page.id === START_PAGE) {
      continue;
    }

    // A page with no part is a part's own page, starting the next part.
    if (page.partTitle === null || parts.length === 0) {
      parts.push({ title: page.title, pages: [] });
    }
    const summary = summaryOf(page.blocks);
    parts[parts.length - 1].pages.push({ id: page.id, title: page.title, ...(summary ? { summary } : {}) });
  }

  return parts;
}

export function StoryMap({ parts, current }: { parts: MapPart[]; current: string }) {
  const allPages = parts.flatMap((part) => part.pages);
  const currentIndex = allPages.findIndex((page) => page.id === current);
  const currentPart = parts.find((part) => part.pages.some((page) => page.id === current));
  const inPart = currentPart ? currentPart.pages.findIndex((page) => page.id === current) : -1;

  // How far through the story: none on the opening page, all of it on the last.
  const progress = currentIndex < 0 ? 0 : (currentIndex + 1) / allPages.length;

  const currentPartIndex = currentPart ? parts.indexOf(currentPart) : -1;
  const { listRef, currentRef, active, pointed, widthOf, enter, point, focus, close } = useOpening(
    parts,
    currentPartIndex,
  );
  const { noteInput, tapOnly } = useTouch(listRef, close);

  return (
    <nav className="story-map" aria-label="Where you are in the story">
      {/* Wide screens: a pill for each part. */}
      <ol
        ref={listRef}
        className="story-map-parts"
        onPointerDown={noteInput}
        onKeyDown={noteInput}
        // A touch leaves when it lifts, before its tap lands: only a mouse closes the map by leaving.
        onPointerLeave={(event) => event.pointerType !== 'touch' && close()}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            close();
          }
        }}
      >
        {parts.map((part, partIndex) => {
          const isCurrent = part === currentPart;
          const isActive = !isCurrent && active === partIndex;

          // A panel shows only under a part that's open.
          const pointedPage = pointed?.part === partIndex && (isCurrent || isActive) ? pointed.page : null;
          return (
            <li
              key={part.pages[0].id}
              ref={isCurrent ? currentRef : undefined}
              className={`story-map-part${isCurrent ? ' is-current' : ''}${isActive ? ' is-active' : ''}`}
              // The others' widths are set here, so they can be held part open (see useOpening).
              style={isCurrent ? undefined : { width: widthOf(partIndex) }}
              onPointerEnter={(event) => enter(partIndex, event.clientX, event.pointerType === 'touch')}
              onFocus={() => focus(partIndex)}
            >
              {/* The gap before it, its own, so moving along the row is always over a part. */}
              <span className="story-map-gap" aria-hidden="true" />

              {/* Its title, a link to its own page: shown only in the part you're in,
                  where it stands for that page, as the others' first dots do. */}
              <a
                className="story-map-pill"
                href={pageHref(part.pages[0].id)}
                aria-label={part.title}
                aria-current={isCurrent && inPart === 0 ? 'page' : undefined}
                onPointerEnter={isCurrent ? () => point(partIndex, 0) : undefined}
                onFocus={isCurrent ? () => point(partIndex, 0) : undefined}
                // Tapped, a closed part opens, and the title of yours shows its panel, if it has one.
                onClick={(event) => (!isCurrent || part.pages[0].summary) && tapOnly(event)}
              >
                <span className="story-map-title">{part.title}</span>
              </a>

              {/* A dot for each page in the part: its introduction (but in the part
                  you're in, that's its title), then its sections. */}
              <span className="story-map-dots">
                {part.pages.map(
                  (page, pageIndex) =>
                    !(isCurrent && pageIndex === 0) && (
                      <a
                        key={page.id}
                        className={`story-map-dot${page.id === current ? ' is-here' : ''}${
                          pointedPage === pageIndex ? ' is-pointed' : ''
                        }`}
                        href={pageHref(page.id)}
                        aria-label={page.title}
                        aria-current={page.id === current ? 'page' : undefined}
                        // Only the part you're in is in the tab order, to keep it short.
                        tabIndex={isCurrent ? undefined : -1}
                        onPointerEnter={() => point(partIndex, pageIndex)}
                        onFocus={() => point(partIndex, pageIndex)}
                        // Tapped, it shows its panel, which is the link.
                        onClick={tapOnly}
                      />
                    ),
                )}
              </span>

              {/* Under the pill, as if the pill were its tab: what the page pointed at is. */}
              {pointedPage !== null && <PagePanel part={part} pageIndex={pointedPage} inCurrentPart={isCurrent} />}
            </li>
          );
        })}
      </ol>

      {/* Narrow screens: the part, where you are in it, and a bar for the whole story. */}
      <div className="story-map-compact" aria-hidden="true">
        <p className="story-map-compact-text">
          {currentPart ? (
            <>
              <strong>{currentPart.title}</strong>
              {currentPart.pages.length > 1 && (
                <span>
                  {' '}
                  · {inPart + 1} of {currentPart.pages.length}
                </span>
              )}
            </>
          ) : (
            <strong>Start</strong>
          )}
        </p>
        <div className="story-map-bar">
          <div className="story-map-bar-fill" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
    </nav>
  );
}

/**
 * What a page is, under its part's pill: its title and first line, and for
 * another part's section, which part it's in. The part you're in already
 * shows its title, so its own page shows only its first line. A link to the
 * page, like its dot.
 */
function PagePanel({ part, pageIndex, inCurrentPart }: { part: MapPart; pageIndex: number; inCurrentPart: boolean }) {
  const page = part.pages[pageIndex];
  const showsTitle = !(inCurrentPart && pageIndex === 0);
  if (!showsTitle && !page.summary) {
    return null;
  }

  return (
    <a className="story-map-panel" href={pageHref(page.id)} tabIndex={-1} aria-hidden="true">
      {!inCurrentPart && pageIndex > 0 && <span className="story-map-panel-part">{part.title}</span>}
      {showsTitle && <strong className="story-map-panel-title">{page.title}</strong>}
      {page.summary && <span className="story-map-panel-summary">{page.summary}</span>}
    </a>
  );
}

/** A closed part's width, and the space between parts, as in style.css. */
const CLOSED_WIDTH = 28;
const PART_GAP = 6;

/** An open part's width, as in style.css: its dots and the space at each end; never narrower than closed. */
function openWidth(pageCount: number): number {
  return Math.max(CLOSED_WIDTH, pageCount * 16 + 2 * 4);
}

/** How far inside an opening part's right edge the pointer is kept: about half its last dot. */
const POINTER_MARGIN = 12;

/**
 * Which part is open, how wide the others are, and which page's panel shows.
 * Opening a part widens it, and moving off one narrows it, which shifts every
 * part after it: moving to the right, the one you moved onto would slide off
 * under the pointer. So a part you move off keeps its width, faded back to
 * blank, and parts before the one you move onto narrow only as far as keeps
 * the pointer inside it, earliest first. You may land at its far end, but on
 * it. Parts after it close, which shifts nothing under the pointer; all close
 * when it leaves.
 *
 * A page's panel shows from when its dot is pointed at until the pointer
 * moves onto another part or off the map, so it stays as the pointer moves
 * down onto it or drifts off the pill.
 *
 * The pointer can cross several parts before the map redraws, so each event
 * works from the latest state, kept in a ref, not from the last drawn.
 */
function useOpening(parts: MapPart[], currentPartIndex: number) {
  const listRef = useRef<HTMLOListElement>(null);
  const currentRef = useRef<HTMLLIElement>(null);

  type State = {
    active: number | null;
    held: ReadonlyMap<number, number>;
    pointed: { part: number; page: number } | null;
  };
  const closed: State = { active: null, held: new Map(), pointed: null };
  const latest = useRef<State>(closed);
  const [drawn, setDrawn] = useState<State>(closed);
  const update = (changes: Partial<State>) => {
    latest.current = { ...latest.current, ...changes };
    setDrawn(latest.current);
  };

  const widthAt = (index: number, activeIndex: number | null, heldWidths: ReadonlyMap<number, number>) => {
    if (index === currentPartIndex) {
      return currentRef.current?.offsetWidth ?? 0;
    }
    return index === activeIndex ? openWidth(parts[index].pages.length) : (heldWidths.get(index) ?? CLOSED_WIDTH);
  };

  const enter = (index: number, pointerX: number, isTouch: boolean) => {
    const { active, held, pointed } = latest.current;
    const list = listRef.current;
    if (index === active || !list) {
      return;
    }

    // The part moved off keeps the width it's open to; parts from this one on close.
    // A tap isn't moving along the row, so it holds nothing open.
    const widths = new Map(isTouch ? [] : held);
    if (active !== null && active !== currentPartIndex) {
      widths.set(active, openWidth(parts[active].pages.length));
    }
    for (const each of [...widths.keys()].filter((each) => each >= index)) {
      widths.delete(each);
    }

    // Where this part's right edge will be once it's open, before anything narrows.
    let right = list.getBoundingClientRect().left;
    for (let each = 0; each < index; each++) {
      right += widthAt(each, index, widths) + PART_GAP;
    }
    right += widthAt(index, index, widths);

    // Narrow the parts held open before it, earliest first, as far as keeps the pointer inside it.
    let room = right - pointerX - POINTER_MARGIN;
    for (let each = 0; each < index && room > 0; each++) {
      const width = widths.get(each);
      if (width === undefined) {
        continue;
      }
      const narrower = Math.max(CLOSED_WIDTH, width - room);
      room -= width - narrower;
      if (narrower === CLOSED_WIDTH) {
        widths.delete(each);
      } else {
        widths.set(each, narrower);
      }
    }

    update({ active: index, held: widths, pointed: pointed?.part === index ? pointed : null });
  };

  const point = (part: number, page: number) => update({ pointed: { part, page } });

  // From the keyboard, a part simply opens.
  const focus = (index: number) => {
    if (latest.current.active !== index) {
      update({ active: index });
    }
  };

  const close = () => update(closed);

  return {
    listRef,
    currentRef,
    active: drawn.active,
    pointed: drawn.pointed,
    widthOf: (index: number) => widthAt(index, drawn.active, drawn.held),
    enter,
    point,
    focus,
    close,
  };
}

/**
 * By touch, there's no pointing before choosing, so a tap on a part or a dot
 * does what pointing does, and doesn't follow its link; the panel it shows
 * is the link. Which input the latest click comes from is noted as it starts,
 * as not every browser's clicks say. A tap off the map closes it.
 */
function useTouch(listRef: RefObject<HTMLOListElement | null>, close: () => void) {
  const isTouch = useRef(false);

  const noteInput = (event: { type: string; pointerType?: string }) => {
    isTouch.current = event.type === 'pointerdown' && event.pointerType === 'touch';
  };

  const tapOnly = (event: MouseEvent) => {
    if (isTouch.current) {
      event.preventDefault();
    }
  };

  // Kept current, so the listener below needn't be added again each time the map redraws.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const closeIfOff = (event: PointerEvent) => {
      if (event.pointerType === 'touch' && !listRef.current?.contains(event.target as Node)) {
        closeRef.current();
      }
    };
    document.addEventListener('pointerdown', closeIfOff);
    return () => document.removeEventListener('pointerdown', closeIfOff);
  }, [listRef]);

  return { noteInput, tapOnly };
}

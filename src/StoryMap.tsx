/**
 * Where you are in the story, at the top of each page: a row of pills, one
 * per part. The part you're in is open, showing its title. The others are
 * small closed pills, all alike, that open to their titles on hover (or
 * focus). One you move off fades back to blank but keeps its width for a
 * while, so the parts after it don't jump out from under the pointer (see
 * `useOpening`). Pointing at an open part opens it downward, like a tab: a
 * dot for each of its sections just under its title, then the page in its
 * panel (at first the one you're on, or its own), with its title and first
 * line. Pointing at another dot shows that page, so you can see what's
 * before and after without leaving the page. By
 * touch, a tap does what pointing does; then the panel is the link to the
 * page (see `useTouch`).
 *
 * The row scrolls sideways when it's wider than the window, as on phones,
 * by dragging (with a mouse too) or swiping. It rests with the part you're
 * in showing, and goes back there once you scroll the page on (see
 * `useScrolling`). How far through the story you are is a bar in the header
 * (see `storyProgress`).
 */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';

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

/** How far through the story a page is, from 0 to 1: none on the opening page, all of it on the last. */
export function storyProgress(parts: MapPart[], current: string): number {
  const allPages = parts.flatMap((part) => part.pages);
  const index = allPages.findIndex((page) => page.id === current);
  return index < 0 ? 0 : (index + 1) / allPages.length;
}

/** A page before or after this one, for the map's previous and next buttons. */
export type PagerTarget = { href: string; title: string };

export function StoryMap({
  parts,
  current,
  previous,
  next,
}: {
  parts: MapPart[];
  current: string;
  previous?: PagerTarget;
  next?: PagerTarget;
}) {
  const currentPart = parts.find((part) => part.pages.some((page) => page.id === current));
  const inPart = currentPart ? currentPart.pages.findIndex((page) => page.id === current) : -1;

  const currentPartIndex = currentPart ? parts.indexOf(currentPart) : -1;
  const isHome = current === START_PAGE;
  const { listRef, currentRef, active, pageInPanel, widthOf, enter, showInPanel, closePanel, focus, close } =
    useOpening(parts, currentPartIndex);
  const { noteInput, isTouch } = useTouch(listRef, close);
  const { scrollerRef, startDrag } = useScrolling(currentRef, current, close);
  const hasMoved = usePointerMoved();

  // The tab last scrolled out of view, to open again once its part's fully back in view, if it's
  // still the one open. Forgotten as soon as anything else opens, or the map closes.
  const scrolledAway = useRef<{ part: number; page: number } | null>(null);
  if (pageInPanel || active !== scrolledAway.current?.part) {
    scrolledAway.current = null;
  }

  // A mouse pointing at something, as it moves over it. Not as the row scrolls (or parts open)
  // under a pointer that's still: the browser says the pointer's on whatever's under it then, too.
  const pointing = (event: ReactPointerEvent) => event.pointerType !== 'touch' && hasMoved(event);

  // A panel stays inside the row's visible part, sliding left near its end (see placePanel).
  // Placed again as the row scrolls, and as parts open and close, growing and shrinking over a
  // moment, which moves the row's end and the panel's tab.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const place = () => placePanel(scroller);
    place();

    // Scrolled mostly out of view, its tab closes: you're looking along the row then, and its
    // panel would show only in part. Only going out of view, not coming into it, as a tapped
    // part does (see below): how much of it shows is followed from when it opened, and it closes
    // only once that's going down.
    const shownNow = () => {
      const tab = scroller.querySelector('.story-map-part.has-panel')?.getBoundingClientRect();
      const view = scroller.getBoundingClientRect();
      return { tab, shown: tab ? Math.min(tab.right, view.right) - Math.max(tab.left, view.left) : Infinity };
    };
    let shown = shownNow().shown;
    const scrolled = () => {
      const away = scrolledAway.current;
      if (away) {
        const part = scroller.querySelectorAll('.story-map-part')[away.part]?.getBoundingClientRect();
        const view = scroller.getBoundingClientRect();
        if (part && part.left >= view.left - 0.5 && part.right <= view.right + 0.5) {
          showInPanel(away.part, away.page);
        }
        return;
      }

      const { tab, shown: nowShown } = shownNow();
      const leaving = tab && nowShown < tab.width / 2 && nowShown < shown;
      shown = nowShown;
      // Only the tab: the part stays open, showing its title, so you can see where it went, and
      // nothing moves under the pointer.
      if (leaving) {
        scrolledAway.current = pageInPanel;
        closePanel();
        return;
      }
      place();
    };
    scroller.addEventListener('scroll', scrolled, { passive: true });

    const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    scroller.querySelectorAll('.story-map-parts, .story-map-panel').forEach((element) => resized?.observe(element));

    return () => {
      scroller.removeEventListener('scroll', scrolled);
      resized?.disconnect();
    };
  }, [pageInPanel, active, scrollerRef]);

  // A part a tap opens slides fully into view, clear of the fades at the row's ends, once it's
  // grown to its open width. (Not for a mouse, as that would move the row out from under it.)
  const tappedPart = pageInPanel?.part;
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || tappedPart === undefined || !isTouch()) {
      return;
    }
    const timer = setTimeout(() => {
      const tab = scroller.querySelector('.story-map-part.has-panel')?.getBoundingClientRect();
      if (!tab) {
        return;
      }
      const view = scroller.getBoundingClientRect();
      const left = view.left + FADE_ROOM;
      const right = view.left + scroller.clientWidth - FADE_ROOM;
      // Its right end into view, but never its left end out of it.
      const by = tab.left < left ? tab.left - left : Math.min(Math.max(0, tab.right - right), tab.left - left);
      if (Math.abs(by) > 1) {
        scroller.scrollBy({ left: by, behavior: 'smooth' });
      }
    }, OPENING_MS);
    return () => clearTimeout(timer);
  }, [tappedPart, scrollerRef, isTouch]);

  // A tap does what pointing does, rather than following the link (unless there'd be nothing to show).
  const tap = (event: MouseEvent, partIndex: number, pageIndex: number) => {
    if (isTouch()) {
      event.preventDefault();
      enter(partIndex, event.clientX, true);
      showInPanel(partIndex, pageIndex);
    }
  };

  return (
    <nav className="story-map" aria-label="Where you are in the story">
      {/* Previous and next, fixed either side of the row, for paging through quickly. */}
      <PagerLink to={previous} label="Previous" icon={<ChevronIcon direction="left" />} />

      {/* Only the row takes the pointer, not the room left below it for panels (see style.css). */}
      <div className="story-map-scroller" ref={scrollerRef} onPointerDown={startDrag}>
        <ol
          ref={listRef}
          className="story-map-parts"
          onPointerDown={noteInput}
          onKeyDown={noteInput}
          // A touch leaves when it lifts, before its tap lands: only a mouse closes the map by leaving.
          onPointerLeave={(event) => pointing(event) && close()}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              close();
            }
          }}
        >
          {/* The opening page, before the parts: where you are, there. */}
          <li className={`story-map-home${isHome ? ' is-current' : ''}`} ref={isHome ? currentRef : undefined}>
            <a
              className="story-map-home-link"
              href={pageHref(START_PAGE)}
              aria-label="The beginning"
              aria-current={isHome ? 'page' : undefined}
              draggable={false}
              onPointerEnter={(event) => pointing(event) && close()}
              onPointerMove={(event) => active !== null && pointing(event) && close()}
            >
              <HomeIcon />
            </a>
          </li>

          {parts.map((part, partIndex) => {
            const isCurrent = part === currentPart;
            const isActive = !isCurrent && active === partIndex;

            const isOpen = isCurrent || isActive;

            // A panel shows only under a part that's open.
            const panelPage = pageInPanel?.part === partIndex && isOpen ? pageInPanel.page : null;
            const restingPage = isCurrent ? inPart : 0;
            const hasDots = part.pages.length > 1;
            // Pointing at its title shows its own page, which has no dot: the title's its selector.
            const pointAtTitle = (event: ReactPointerEvent) => {
              if (panelPage === 0 || !pointing(event)) {
                return;
              }
              enter(partIndex, event.clientX, false);
              showInPanel(partIndex, 0);
            };
            return (
              <li
                key={part.pages[0].id}
                ref={isCurrent ? currentRef : undefined}
                // Opened onto a panel: a class, not :has(), as Firefox can draw a frame before it matches.
                className={`story-map-part${isCurrent ? ' is-current' : ''}${isActive ? ' is-active' : ''}${
                  panelPage !== null ? ' has-panel' : ''
                }${panelPage !== null && hasDots ? ' has-dots' : ''}`}
                // The others' widths are set here, so they can be held part open (see useOpening). Yours
                // is as wide as its title, and as its dots once its tab opens to show them.
                style={
                  isCurrent
                    ? { minWidth: panelPage !== null ? dotsWidth(part.pages.length) : undefined }
                    : { width: widthOf(partIndex) }
                }
                // A touch opens a part when it taps, as it may be about to swipe the row instead.
                onPointerEnter={(event) => pointing(event) && enter(partIndex, event.clientX, false)}
                // Moving on a part the row scrolled under the pointer opens it then.
                onPointerMove={(event) =>
                  active !== partIndex && pointing(event) && enter(partIndex, event.clientX, false)
                }
                // From the keyboard, a part opens as it's focused; a tap opens it itself, as it lands.
                onFocus={() => !isTouch() && focus(partIndex)}
              >
                {/* The gap before it, its own, so moving along the row is always over a part. */}
                <span className="story-map-gap" aria-hidden="true" />

                {/* Its title, a link to its own page: shown when it's open. Pointing at it opens its
                  panel on that page; a tap, on the page you're on in the part you're in, then that one. */}
                <a
                  className="story-map-pill"
                  href={pageHref(part.pages[0].id)}
                  // The dots show only in its tab, so the part you're in says where in it you are.
                  aria-label={
                    isCurrent && inPart > 0
                      ? `${part.title}: you’re on ${part.pages[inPart].title}, ${inPart} of ${part.pages.length - 1}`
                      : part.title
                  }
                  aria-current={isCurrent && inPart === 0 ? 'page' : undefined}
                  draggable={false}
                  // Opening its part first, if the pointer got here before the part's own handler ran.
                  onPointerEnter={pointAtTitle}
                  onPointerMove={pointAtTitle}
                  // A tap focuses it too, just before it lands: the tap opens it itself (see onClick).
                  onFocus={() => !isTouch() && showInPanel(partIndex, restingPage)}
                  // Tapped, a part shows its panel, which has the links: at first on its resting page, then,
                  // tapped again, on its own page, which has no dot of its own.
                  onClick={(event) => tap(event, partIndex, pageInPanel?.part === partIndex ? 0 : restingPage)}
                >
                  <span className="story-map-title">{part.title}</span>
                </a>

                {/* Opened like a tab: a dot for each of its sections just under its title, then
                  below, as the tab's body, the page in its panel. */}
                {panelPage !== null && hasDots && (
                  <SectionDots
                    part={part}
                    pageIndex={panelPage}
                    current={current}
                    onPoint={(pageIndex) => showInPanel(partIndex, pageIndex)}
                    pointing={pointing}
                    onTap={(event, pageIndex) => tap(event, partIndex, pageIndex)}
                  />
                )}
                {panelPage !== null && <PagePanel page={part.pages[panelPage]} isOwnPage={panelPage === 0} />}
              </li>
            );
          })}
        </ol>
      </div>

      <PagerLink to={next} label="Next" icon={<ChevronIcon direction="right" />} />
    </nav>
  );
}

/** A house, for the opening page. */
function HomeIcon() {
  return (
    <svg className="story-map-home-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h3V9.5h2V13h3V6.5" />
    </svg>
  );
}

/**
 * In an open part's tab, under its title: a dot for each of its sections
 * (not its own page, which its title links to), the one you're on filled.
 * Pointing at one shows its page in the tab's body.
 */
function SectionDots({
  part,
  pageIndex,
  current,
  onPoint,
  pointing,
  onTap,
}: {
  part: MapPart;
  pageIndex: number;
  current: string;
  onPoint: (pageIndex: number) => void;
  pointing: (event: ReactPointerEvent) => boolean;
  onTap: (event: MouseEvent, pageIndex: number) => void;
}) {
  return (
    <span className="story-map-dots">
      {part.pages.map(
        (each, eachIndex) =>
          eachIndex > 0 && (
            <a
              key={each.id}
              className={`story-map-dot${each.id === current ? ' is-here' : ''}${
                eachIndex === pageIndex ? ' is-pointed' : ''
              }`}
              href={pageHref(each.id)}
              aria-label={each.title}
              aria-current={each.id === current ? 'page' : undefined}
              draggable={false}
              onPointerEnter={(event) => pointing(event) && onPoint(eachIndex)}
              onPointerMove={(event) => eachIndex !== pageIndex && pointing(event) && onPoint(eachIndex)}
              onFocus={() => onPoint(eachIndex)}
              // Tapped, it shows its page below, which is the link.
              onClick={(event) => onTap(event, eachIndex)}
            />
          ),
      )}
    </span>
  );
}

/**
 * The tab's body: the page in its panel, its title and first line, a link to
 * it, with a chevron to say so. A part's own page is its title's, so it shows only its first line.
 */
function PagePanel({ page, isOwnPage }: { page: MapPart['pages'][number]; isOwnPage: boolean }) {
  return (
    <a className="story-map-panel" href={pageHref(page.id)} tabIndex={-1} aria-hidden="true" draggable={false}>
      {!isOwnPage && <strong className="story-map-panel-title">{page.title}</strong>}
      {page.summary && <span className="story-map-panel-summary">{page.summary}</span>}
      {/* A chevron at its right: it goes to the page. */}
      <span className="story-map-panel-go">
        <ChevronIcon direction="right" />
      </span>
    </a>
  );
}

/** A closed part's width, and the space between parts, as in style.css. */
const CLOSED_WIDTH = 28;
const PART_GAP = 6;

/** How wide a part's dots are, in its tab, with the room at their ends, as in style.css. */
function dotsWidth(pageCount: number): number {
  return pageCount > 1 ? (pageCount - 1) * 16 + 2 * 8 : 0;
}

/**
 * An open part's width: its title's, measured, as it's laid out unseen (with its padding) while
 * the part is closed, or its dots', whichever is wider; never narrower than closed.
 */
function openWidth(part: HTMLElement | undefined, pageCount: number): number {
  const title = part?.querySelector<HTMLElement>('.story-map-title')?.offsetWidth ?? 0;
  return Math.max(CLOSED_WIDTH, title, dotsWidth(pageCount));
}

/** How far inside an opening part's right edge the pointer is kept: about half its last dot. */
const POINTER_MARGIN = 12;

/** The page an open part's panel shows: the part's index in the row, and the page's in the part. */
type PageInPanel = {
  part: number;
  /** 0 for the part's own page; 1 on for its sections, one per dot. */
  page: number;
};

/** What `useOpening` gives the map: what's open, as last drawn, and the ways to change it. */
type Opening = {
  /** For the list of parts, which the widths are measured in. */
  listRef: RefObject<HTMLOListElement | null>;
  /** For the part you're in (or the home link, on the opening page). */
  currentRef: RefObject<HTMLLIElement | null>;
  /**
   * The part that's open, showing its title, besides the part you're in, which always is; or null.
   * It may be open without a panel, as when its tab's been scrolled out of view.
   */
  active: number | null;
  /** The page in the open part's panel, or null when no panel shows. Its part is the active one. */
  pageInPanel: PageInPanel | null;
  /** How wide a part is drawn: open, held part open as the pointer moves on, or closed. */
  widthOf: (index: number) => number;
  /**
   * The pointer's moved onto a part: open it, keeping it under the pointer (see above). A tap holds
   * no others open. Its panel stays only if it was this part's.
   */
  enter: (index: number, pointerX: number, isTouch: boolean) => void;
  /** Show a page in a part's panel, opening that part, and closing any other. */
  showInPanel: (part: number, page: number) => void;
  /** Close the panel, leaving its part open. */
  closePanel: () => void;
  /** Focused from the keyboard, a part opens, as it is. */
  focus: (index: number) => void;
  /** Close everything: no part open but yours, and no panel. */
  close: () => void;
};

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
function useOpening(parts: MapPart[], currentPartIndex: number): Opening {
  const listRef = useRef<HTMLOListElement>(null);
  const currentRef = useRef<HTMLLIElement>(null);

  type State = {
    active: number | null;
    /** Widths parts are held open to as the pointer moves on along the row, by part index. */
    held: ReadonlyMap<number, number>;
    pageInPanel: PageInPanel | null;
  };
  const closed: State = { active: null, held: new Map(), pageInPanel: null };
  const latest = useRef<State>(closed);
  const [drawn, setDrawn] = useState<State>(closed);
  const update = (changes: Partial<State>) => {
    latest.current = { ...latest.current, ...changes };
    setDrawn(latest.current);
  };

  const partElement = (index: number) =>
    listRef.current?.querySelectorAll<HTMLElement>('.story-map-part')[index] ?? undefined;
  const openWidthOf = (index: number) => openWidth(partElement(index), parts[index].pages.length);

  const widthAt = (index: number, activeIndex: number | null, heldWidths: ReadonlyMap<number, number>) => {
    if (index === currentPartIndex) {
      return currentRef.current?.offsetWidth ?? 0;
    }
    return index === activeIndex ? openWidthOf(index) : (heldWidths.get(index) ?? CLOSED_WIDTH);
  };

  const enter = (index: number, pointerX: number, isTouch: boolean) => {
    const { active, held, pageInPanel } = latest.current;
    const list = listRef.current;
    if (index === active || !list) {
      return;
    }

    // The part moved off keeps the width it's open to; parts from this one on close.
    // A tap isn't moving along the row, so it holds nothing open.
    const widths = new Map(isTouch ? [] : held);
    if (active !== null && active !== currentPartIndex) {
      widths.set(active, openWidthOf(active));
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

    update({ active: index, held: widths, pageInPanel: pageInPanel?.part === index ? pageInPanel : null });
  };

  // Only one part is ever open: the one whose page is in the panel. A page shown in another part
  // (from a tap, or focus, without moving onto it first) closes whichever was open.
  const closePanel = () => {
    if (latest.current.pageInPanel) {
      update({ pageInPanel: null });
    }
  };
  const showInPanel = (part: number, page: number) => {
    const { active, held } = latest.current;
    const widths = new Map(held);
    if (active !== null && active !== part) {
      widths.delete(active);
    }
    update({ active: part, held: widths, pageInPanel: { part, page } });
  };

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
    pageInPanel: drawn.pageInPanel,
    widthOf: (index: number) => widthAt(index, drawn.active, drawn.held),
    enter,
    showInPanel,
    closePanel,
    focus,
    close,
  };
}

/**
 * Whether the latest click is a tap, noted as it starts, as not every
 * browser's clicks say. And by touch, a tap off the map closes it, as
 * there's no moving off it.
 */
function useTouch(listRef: RefObject<HTMLOListElement | null>, close: () => void) {
  const isTouch = useRef(false);

  const noteInput = (event: { type: string; pointerType?: string }) => {
    isTouch.current = event.type === 'pointerdown' && event.pointerType === 'touch';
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

  return { noteInput, isTouch: () => isTouch.current };
}

/**
 * How far a panel is kept from the row's right edge (where the next button is), scrolling the
 * row if it must: just enough that its outline isn't clipped.
 */
const PANEL_MARGIN = 2;

/** How round a panel's top corners are, where they're clear of its tab. */
const PANEL_CORNER = 10;

/**
 * Where a panel goes: under its part, lined up with its left side. Under the
 * part you're in, as wide as the part, but no wider than the window leaves
 * room for. Then, under any part, no wider than the row shows, and if it'd
 * reach past the row's visible end, it slides left, its tab moving in from
 * its left edge, as far as to its right edge. Where it's slid clear of the
 * tab, its top corner is rounded.
 */
function placePanel(scroller: HTMLElement) {
  placeCurrentPanel(scroller);
  slidePanel(scroller);
}

function placeCurrentPanel(scroller: HTMLElement) {
  const part = scroller.querySelector<HTMLElement>('.story-map-part.is-current');
  if (!part) {
    return;
  }
  const partBox = part.getBoundingClientRect();
  const visibleRight = scroller.getBoundingClientRect().left + scroller.clientWidth - PANEL_MARGIN;

  // As wide as the part, but no wider than the window leaves room for.
  part.style.setProperty('--panel-min-width', `${Math.min(partBox.width + 14, visibleRight - partBox.left)}px`);
}

function slidePanel(scroller: HTMLElement) {
  const panel = scroller.querySelector<HTMLElement>('.story-map-panel');
  if (!panel) {
    return;
  }

  // Where it'd be, unslid, and no wider than the row shows.
  const scrollerBox = scroller.getBoundingClientRect();
  const visibleLeft = scrollerBox.left + PANEL_MARGIN;
  const visibleRight = scrollerBox.left + scroller.clientWidth - PANEL_MARGIN;
  panel.style.setProperty('--panel-shift', '0px');
  panel.style.setProperty('--panel-max-width', `${visibleRight - visibleLeft}px`);
  const box = panel.getBoundingClientRect();
  const tab = panel.parentElement!.getBoundingClientRect();

  // Slid back inside the row's visible part, but not past its tab, nor its own left end past the row's.
  const shift = Math.min(
    Math.max(0, box.right - visibleRight),
    Math.max(0, box.right - tab.right),
    Math.max(0, box.left - visibleLeft),
  );

  panel.style.setProperty('--panel-shift', `${shift}px`);
  panel.style.setProperty('--panel-corner-start', `${Math.min(PANEL_CORNER, shift)}px`);
  panel.style.setProperty('--panel-corner-end', `${Math.min(PANEL_CORNER, box.right - shift - tab.right)}px`);
}

/** How far the page scrolls, in pixels, before the row goes back to where it rests. */
const SCROLL_HOME = 60;

/** How far the part you're in rests from the row's ends: clear of where they fade (see style.css). */
const FADE_ROOM = 24;

/** How long a part takes to grow to its open width, as in style.css, and a little more. */
const OPENING_MS = 220;

/** How far a mouse moves, pressed, before it's dragging the row rather than clicking. */
const DRAG_START = 5;

/**
 * Whether a pointer event comes from the pointer moving, rather than from
 * what's under a still pointer changing, as when the row scrolls under it:
 * then the browser sends the same events, from where the pointer already
 * is. So an event counts only from somewhere the pointer has moved to,
 * anywhere in the window. The pointer's moves are followed on the window,
 * before the map's own handlers see them; one of those moves is compared
 * with the one before it.
 */
function usePointerMoved() {
  const last = useRef<{ x: number; y: number } | null>(null);
  const before = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const moved = (event: PointerEvent) => {
      before.current = last.current;
      last.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener('pointermove', moved, { capture: true, passive: true });
    return () => window.removeEventListener('pointermove', moved, { capture: true });
  }, []);

  return (event: ReactPointerEvent) => {
    const from = event.type === 'pointermove' ? before.current : last.current;
    return !from || event.clientX !== from.x || event.clientY !== from.y;
  };
}

/**
 * The row's sideways scrolling. It rests with the part you're in showing: at
 * its start, unless that part's past the window's edge, then lined up with
 * the text. Once you've scrolled it, scrolling the page on a little sends it
 * back there, closing any part you'd opened.
 *
 * A mouse drags it, as a finger swipes it: pressed and moved, the row
 * follows, and the click that ends the drag is let go, not followed.
 */
function useScrolling(currentRef: RefObject<HTMLLIElement | null>, current: string, close: () => void) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  // Where the row rests, as it is when every part but yours is closed.
  const home = useRef(0);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const part = currentRef.current;
    if (!scroller) {
      return;
    }

    const findHome = () => {
      if (!part) {
        return 0;
      }
      // Where something in the row is, from the row's start; and the text's edges, in the window.
      const fromStart = (element: Element) =>
        element.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft;
      const start = parseFloat(getComputedStyle(scroller).paddingLeft);
      const end = scroller.clientWidth - start;

      // At the start, if your part fits clear of the fade at the row's end; otherwise just clear of
      // the fade at its start, as there's more of the row before it then.
      const partAt = fromStart(part);
      if (partAt + part.offsetWidth <= end - FADE_ROOM) {
        return 0;
      }
      return Math.min(Math.max(0, partAt - start - FADE_ROOM), scroller.scrollWidth - scroller.clientWidth);
    };
    home.current = findHome();
    scroller.scrollLeft = home.current;

    const resize = () => {
      home.current = findHome();
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [currentRef, current]);

  // Kept current, so the listeners below needn't be added again each time the map redraws.
  const closeRef = useRef(close);
  closeRef.current = close;

  // Which ends of the row have more past the window's edge, for its edges to fade there (see style.css).
  // Again as it scrolls, and as parts open and close.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const mark = () => {
      const past = scroller.scrollWidth - scroller.clientWidth;
      scroller.toggleAttribute('data-more-before', scroller.scrollLeft > 1);
      scroller.toggleAttribute('data-more-after', scroller.scrollLeft < past - 1);
    };
    mark();
    scroller.addEventListener('scroll', mark, { passive: true });
    const resized = new ResizeObserver(mark);
    resized.observe(scroller);
    resized.observe(scroller.firstElementChild!);
    return () => {
      scroller.removeEventListener('scroll', mark);
      resized.disconnect();
    };
  }, []);

  // Where the page was when the row last moved; once the page scrolls on from there, back home.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }

    let pageAt = window.scrollY;
    const rowMoved = () => {
      pageAt = window.scrollY;
    };
    const pageMoved = () => {
      const away = Math.abs(scroller.scrollLeft - home.current) > 1;
      if (away && Math.abs(window.scrollY - pageAt) > SCROLL_HOME) {
        closeRef.current();
        scroller.scrollTo({ left: home.current, behavior: 'smooth' });
      }
    };

    scroller.addEventListener('scroll', rowMoved, { passive: true });
    window.addEventListener('scroll', pageMoved, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', rowMoved);
      window.removeEventListener('scroll', pageMoved);
    };
  }, []);

  // A mouse pressed on the row and moved drags it, holding the pointer so no part opens under it.
  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const scroller = scrollerRef.current;
    if (
      event.pointerType !== 'mouse' ||
      event.button !== 0 ||
      !scroller ||
      scroller.scrollWidth <= scroller.clientWidth
    ) {
      return;
    }

    const startX = event.clientX;
    const startLeft = scroller.scrollLeft;
    let dragging = false;

    const move = (moved: PointerEvent) => {
      const distance = moved.clientX - startX;
      if (!dragging && Math.abs(distance) > DRAG_START) {
        dragging = true;
        scroller.setPointerCapture(moved.pointerId);
        closeRef.current();
      }
      if (dragging) {
        scroller.scrollLeft = startLeft - distance;
      }
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (dragging) {
        // The click this press ends in, if any, was a drag's: let it go.
        const swallow = (click: Event) => {
          click.preventDefault();
          click.stopPropagation();
        };
        scroller.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => scroller.removeEventListener('click', swallow, { capture: true }), 0);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  return { scrollerRef, startDrag };
}

/** A previous or next button (beside the story map), or a disabled one at either end. */
function PagerLink({ to, label, icon }: { to?: PagerTarget; label: string; icon: ReactNode }) {
  if (!to) {
    return (
      <span className="story-map-step is-disabled" aria-hidden="true">
        {icon}
      </span>
    );
  }
  return (
    <a href={to.href} className="story-map-step" aria-label={`${label}: ${to.title}`} title={`${label}: ${to.title}`}>
      {icon}
    </a>
  );
}

/** A chevron, for previous and next: drawn, so it centers in its button. From Lucide (ISC). */
function ChevronIcon({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={direction === 'left' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
    </svg>
  );
}

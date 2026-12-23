/**
 * The story map: a table of contents drawn as a horizontal row of pills, at
 * the top of every page. It shows the reader's current position in the story
 * and lets them browse to any other page.
 *
 * It has two parts:
 *
 * - **The row of pills**, in the middle. Each pill is one part of the story.
 *   The part the reader is in is always open, showing its title. When a pill
 *   is opened further, a dot appears for each section in the part, and
 *   a dropdown below it shows one page's title and first line.
 * - **Previous and next buttons**, on the left and right, which go to the
 *   page before or after the current one.
 *
 * ## Interaction design
 *
 * When the reader is not using it, the map only shows which part they are in.
 * When they are, that part stays shown, and they can drill into any other part
 * to see its sections without leaving the page. The map behaves differently
 * with a mouse and with touch:
 *
 * - **With a mouse,** browsing happens by hovering. Moving over a pill opens
 *   it, moving over its title or a dot shows that page in the dropdown, and
 *   clicking goes to the page.
 * - **With touch,** taps open things explicitly. Tapping a pill opens it and
 *   opens its dropdown, tapping a dot shows that section, and tapping the
 *   dropdown goes to the page. While a dropdown is open, the previous and next
 *   buttons step it through the pages, instead of going to them. Tapping
 *   anywhere off the map closes it.
 *
 * The row scrolls sideways when it is wider than the window, as on phones.
 * The hooks below handle the details:
 *
 * - `useStoryMapMenuState`: which part is open, which page the dropdown
 *   shows, and keeping pills from sliding out from under the mouse.
 * - `useTouchMode`: whether the reader is using touch, and closing the map
 *   when they tap off it.
 * - `useRowScrolling`: scrolling the row, and dragging it with a mouse.
 */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type RefObject,
} from 'react';

import { pageHref, START_PAGE } from './sectionPages';
import type { OutlinePage, OutlinePart, PageReference, StoryOutline } from './storyOutline';

/**
 * The page to show in the dropdown after stepping one page back or on from `at`, as the previous
 * and next buttons do in touch mode. Pages go in story order: each part's own page (index 0)
 * before its sections, crossing into the part before or after at either end of a part. Returns
 * null past either end of the story.
 */
export function stepThroughMap(outline: StoryOutline, at: PageInDropdown, by: 1 | -1): PageInDropdown | null {
  const { parts } = outline;
  let { part } = at;
  let page = at.page + by;
  if (page < 0) {
    part -= 1;
    if (part < 0) {
      return null;
    }
    page = parts[part].pages.length - 1;
  } else if (page >= parts[part].pages.length) {
    part += 1;
    if (part >= parts.length) {
      return null;
    }
    page = 0;
  }
  return { part, page };
}

/**
 * The story map component. Takes the story's outline, the ID of the page being read, and the
 * pages before and after it for the previous and next buttons (absent at either end of the
 * story). The page before the first part's own page is the opening page, which is not in the
 * outline, so the caller passes them.
 */
export function StoryMap({
  outline,
  currentPageId,
  previous,
  next,
}: {
  outline: StoryOutline;
  currentPageId: string;
  previous?: PageReference;
  next?: PageReference;
}): ReactElement {
  const { parts } = outline;
  const currentPart = parts.find((part) => part.pages.some((page) => page.id === currentPageId));

  // The current page's index in its part: 0 for the part's own page, 1 and up for its sections.
  const currentPageIndexInPart = currentPart ? currentPart.pages.findIndex((page) => page.id === currentPageId) : -1;

  // The current part's label for screen readers, on a section page: which section is being read.
  const sectionCount = currentPart ? currentPart.pages.length - 1 : 0;
  const currentSectionTitle = currentPart?.pages[currentPageIndexInPart]?.title;
  const currentPartLabel = currentPart
    ? `${currentPart.title}: you’re on ${currentSectionTitle}, ${currentPageIndexInPart} of ${sectionCount}`
    : '';

  const currentPartIndex = currentPart ? parts.indexOf(currentPart) : -1;
  const isHome = currentPageId === START_PAGE;
  const {
    listRef,
    currentPartItemRef,
    partUnderCursor,
    pageInDropdown,
    widthOf,
    openPart,
    showInDropdown,
    closeDropdown,
    openPartFromKeyboard,
    closeStoryMap,
  } = useStoryMapMenuState(parts, currentPartIndex);
  const { detectTouchMode, isTouchMode } = useTouchMode(listRef, closeStoryMap);

  // Whether the dropdown was opened by a tap: then the previous and next buttons step it through
  // the pages (see stepThroughMap). Anything else that shows a page in it, a mouse or the
  // keyboard, makes them links again.
  const [openedByTap, setOpenedByTap] = useState(false);

  const { scrollerRef, handleRowPointerDown } = useRowScrolling(currentPartItemRef, currentPageId, closeStoryMap);
  const hasMoved = usePointerMoved();

  // The dropdown that was last closed by scrolling its part out of view. It opens again once the
  // part is fully back in view, if that part is still the one open. It is forgotten as soon as
  // anything else opens, or the map closes.
  const scrolledAway = useRef<{ part: number; page: number } | null>(null);
  if (pageInDropdown || partUnderCursor !== scrolledAway.current?.part) {
    scrolledAway.current = null;
  }

  // Keeps the dropdown inside the visible part of the row, sliding it left near the row's end (see
  // placeDropdown). It is placed again whenever the row scrolls, and as parts open and close,
  // since they grow and shrink over a moment, moving the row's end and the dropdown's tab.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }
    const place = () => placeDropdown(scroller);
    place();

    // When the open part is scrolled mostly out of view, its dropdown closes: the reader is looking
    // along the row then, and the dropdown would be cut off. This only happens while the part is
    // going out of view, not coming into it (as a tapped part does, see below), so the visible
    // width is tracked from when the dropdown opened, and it closes only once that width shrinks.
    const shownNow = () => {
      const tab = scroller.querySelector('.story-map-part.has-dropdown')?.getBoundingClientRect();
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
          showInDropdown(away.part, away.page);
        }
        return;
      }

      const { tab, shown: nowShown } = shownNow();
      const leaving = tab && nowShown < tab.width / 2 && nowShown < shown;
      shown = nowShown;
      // Only the dropdown closes. The part stays open, showing its title, so the reader can see
      // where it went, and nothing moves under the pointer.
      if (leaving) {
        scrolledAway.current = pageInDropdown;
        closeDropdown();
        return;
      }
      place();
    };
    scroller.addEventListener('scroll', scrolled, { passive: true });

    const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    scroller.querySelectorAll('.story-map-parts, .story-map-dropdown').forEach((element) => resized?.observe(element));

    return () => {
      scroller.removeEventListener('scroll', scrolled);
      resized?.disconnect();
    };
  }, [pageInDropdown, partUnderCursor, scrollerRef]);

  // In touch mode, a part that a tap opens scrolls fully into view, clear of the fades at the
  // row's ends, once it has grown to its open width. This does not happen with a mouse, as it
  // would move the row out from under the pointer.
  const tappedPart = pageInDropdown?.part;
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || tappedPart === undefined || !isTouchMode()) {
      return;
    }
    const timer = setTimeout(() => {
      const tab = scroller.querySelector('.story-map-part.has-dropdown')?.getBoundingClientRect();
      if (!tab) {
        return;
      }
      const view = scroller.getBoundingClientRect();
      const left = view.left + FADE_ROOM;
      const right = view.left + scroller.clientWidth - FADE_ROOM;
      // Bring its right end into view, but never push its left end out of view.
      const by = tab.left < left ? tab.left - left : Math.min(Math.max(0, tab.right - right), tab.left - left);
      if (Math.abs(by) > 1) {
        scroller.scrollBy({ left: by, behavior: 'smooth' });
      }
    }, OPENING_MS);
    return () => clearTimeout(timer);
  }, [tappedPart, scrollerRef, isTouchMode]);

  // Whether a pointer event comes from the reader moving a mouse (or pen). When the row scrolls,
  // or parts open, under a pointer that is not moving, the browser sends the same events for
  // whatever is now under it, and those should not open anything.
  const userIsMovingMouse = (event: ReactPointerEvent) => event.pointerType !== 'touch' && hasMoved(event);

  // Shows a page in the dropdown, and records whether a tap did it (see openedByTap).
  const show = (part: number, page: number, byTap = false) => {
    setOpenedByTap(byTap);
    showInDropdown(part, page);
  };

  // The page the previous and next buttons step from, or null when they are links (see PagerButton).
  const pageToStepFrom = openedByTap ? pageInDropdown : null;

  // In touch mode, tapping a part's title or a dot does what pointing at it does with a mouse,
  // instead of following its link.
  const handleTap = (event: MouseEvent, partIndex: number, pageIndex: number) => {
    if (isTouchMode()) {
      event.preventDefault();
      openPart(partIndex, event.clientX, true);
      show(partIndex, pageIndex, true);
    }
  };

  return (
    <nav className="story-map" aria-label="Where you are in the story">
      {/* Previous and next, fixed either side of the row, for paging through quickly. */}
      <PagerButton
        direction="previous"
        linkTarget={previous}
        outline={outline}
        pageToStepFrom={pageToStepFrom}
        onPointerDown={detectTouchMode}
        onStep={(to) => show(to.part, to.page, true)}
      />

      {/* Only the row takes the pointer, not the room left below it for dropdowns (see style.css). */}
      <div className="story-map-scroller" ref={scrollerRef} onPointerDown={handleRowPointerDown}>
        <ol
          ref={listRef}
          className="story-map-parts"
          onPointerDown={detectTouchMode}
          onKeyDown={detectTouchMode}
          // A touch leaves when it lifts, before its tap lands: only a mouse closes the map by leaving.
          onPointerLeave={(event) => userIsMovingMouse(event) && closeStoryMap()}
          onBlur={(event) => {
            // Focus going to a step button (by a tap, while browsing) keeps the map open.
            const to = event.relatedTarget;
            if (!event.currentTarget.contains(to) && !(to instanceof Element && to.closest('button.story-map-step'))) {
              closeStoryMap();
            }
          }}
        >
          {/* A link to the opening page, before the parts. On the opening page, it marks the current page. */}
          <li className={`story-map-home${isHome ? ' is-current' : ''}`} ref={isHome ? currentPartItemRef : undefined}>
            <a
              className="story-map-home-link"
              href={pageHref(START_PAGE)}
              aria-label="The beginning"
              aria-current={isHome ? 'page' : undefined}
              draggable={false}
              onPointerEnter={(event) => userIsMovingMouse(event) && closeStoryMap()}
              onPointerMove={(event) => partUnderCursor !== null && userIsMovingMouse(event) && closeStoryMap()}
            >
              <HomeIcon />
            </a>
          </li>

          {parts.map((part, partIndex) => {
            const isCurrent = part === currentPart;
            const isUnderCursor = !isCurrent && partUnderCursor === partIndex;

            const isOpen = isCurrent || isUnderCursor;

            // A dropdown shows only under a part that is open.
            const dropdownPage = pageInDropdown?.part === partIndex && isOpen ? pageInDropdown.page : null;
            const restingPage = isCurrent ? currentPageIndexInPart : 0;
            const hasDots = part.pages.length > 1;
            // Pointing at the title shows the part's own page, which has no dot of its own.
            const handleTitlePointer = (event: ReactPointerEvent) => {
              if (dropdownPage === 0 || !userIsMovingMouse(event)) {
                return;
              }
              openPart(partIndex, event.clientX, false);
              show(partIndex, 0);
            };
            return (
              <li
                key={part.pages[0].id}
                ref={isCurrent ? currentPartItemRef : undefined}
                // A class marks a part with a dropdown, rather than :has(), because Firefox can draw a
                // frame before :has() matches.
                className={`story-map-part${isCurrent ? ' is-current' : ''}${isUnderCursor ? ' is-under-cursor' : ''}${
                  dropdownPage !== null ? ' has-dropdown' : ''
                }${dropdownPage !== null && hasDots ? ' has-dots' : ''}`}
                // Other parts' widths are set here, so they can be held partly open (see
                // useStoryMapMenuState). The current part is as wide as its title, or as its dots once
                // its tab opens to show them.
                style={
                  isCurrent
                    ? { minWidth: dropdownPage !== null ? dotsWidth(part.pages.length) : undefined }
                    : { width: widthOf(partIndex) }
                }
                // A touch opens a part only when it taps, since it may be about to swipe the row.
                onPointerEnter={(event) => userIsMovingMouse(event) && openPart(partIndex, event.clientX, false)}
                // If the row scrolled a part under the pointer, moving the mouse on it opens it.
                onPointerMove={(event) =>
                  partUnderCursor !== partIndex && userIsMovingMouse(event) && openPart(partIndex, event.clientX, false)
                }
                // From the keyboard, a part opens when it is focused. A tap opens it itself, in
                // its click handler.
                onFocus={() => !isTouchMode() && openPartFromKeyboard(partIndex)}
              >
                {/* The gap before each part belongs to it, so the pointer is always over a part. */}
                <span className="story-map-gap" aria-hidden="true" />

                {/* The part's title, a link to its own page, shown when the part is open. Pointing
                  at it opens the dropdown on the part's own page. The first tap opens the dropdown on
                  the page being read (in the current part) and a second tap on the part's own page. */}
                <a
                  className="story-map-pill"
                  href={pageHref(part.pages[0].id)}
                  // The dots show only when the tab is open, so for screen readers the current part's
                  // label says which page in it is being read.
                  aria-label={isCurrent && currentPageIndexInPart > 0 ? currentPartLabel : part.title}
                  aria-current={isCurrent && currentPageIndexInPart === 0 ? 'page' : undefined}
                  draggable={false}
                  // These also open the part, in case the pointer reached the title before the part's
                  // own handler ran.
                  onPointerEnter={handleTitlePointer}
                  onPointerMove={handleTitlePointer}
                  // A tap also focuses the title, just before its click. The click handler opens it.
                  onFocus={() => !isTouchMode() && show(partIndex, restingPage)}
                  // A tap opens the part's dropdown, which holds the link. The first tap shows its
                  // resting page, and a second tap shows the part's own page, which has no dot.
                  onClick={(event) => handleTap(event, partIndex, pageInDropdown?.part === partIndex ? 0 : restingPage)}
                >
                  <span className="story-map-title">{part.title}</span>
                </a>

                {/* When the dropdown is open, the part opens downward like a tab: a dot for each of
                  its sections just under its title, then the dropdown as the tab's body. */}
                {dropdownPage !== null && hasDots && (
                  <SectionDots
                    part={part}
                    pageIndex={dropdownPage}
                    currentPageId={currentPageId}
                    onPoint={(pageIndex) => show(partIndex, pageIndex)}
                    userIsMovingMouse={userIsMovingMouse}
                    onTap={(event, pageIndex) => handleTap(event, partIndex, pageIndex)}
                  />
                )}
                {dropdownPage !== null && (
                  <PageDropdown page={part.pages[dropdownPage]} isOwnPage={dropdownPage === 0} />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <PagerButton
        direction="next"
        linkTarget={next}
        outline={outline}
        pageToStepFrom={pageToStepFrom}
        onPointerDown={detectTouchMode}
        onStep={(to) => show(to.part, to.page, true)}
      />
    </nav>
  );
}

/** A house icon, for the link to the opening page. */
function HomeIcon(): ReactElement {
  return (
    <svg className="story-map-home-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M2.5 7.5 8 3l5.5 4.5M4 6.5V13h3V9.5h2V13h3V6.5" />
    </svg>
  );
}

/**
 * The row of dots in an open part's tab, under its title: one for each of the part's sections
 * (not its own page, which its title links to). The dot for the page being read is filled.
 * Pointing at a dot, or tapping it, shows its page in the dropdown.
 */
function SectionDots({
  part,
  pageIndex,
  currentPageId,
  onPoint,
  userIsMovingMouse,
  onTap,
}: {
  part: OutlinePart;
  pageIndex: number;
  currentPageId: string;
  onPoint: (pageIndex: number) => void;
  userIsMovingMouse: (event: ReactPointerEvent) => boolean;
  onTap: (event: MouseEvent, pageIndex: number) => void;
}): ReactElement {
  return (
    <span className="story-map-dots">
      {part.pages.map(
        (each, eachIndex) =>
          eachIndex > 0 && (
            <a
              key={each.id}
              className={`story-map-dot${each.id === currentPageId ? ' is-here' : ''}${
                eachIndex === pageIndex ? ' is-pointed' : ''
              }`}
              href={pageHref(each.id)}
              aria-label={each.title}
              aria-current={each.id === currentPageId ? 'page' : undefined}
              draggable={false}
              onPointerEnter={(event) => userIsMovingMouse(event) && onPoint(eachIndex)}
              onPointerMove={(event) => eachIndex !== pageIndex && userIsMovingMouse(event) && onPoint(eachIndex)}
              onFocus={() => onPoint(eachIndex)}
              // A tap shows its page in the dropdown, which holds the link.
              onClick={(event) => onTap(event, eachIndex)}
            />
          ),
      )}
    </span>
  );
}

/**
 * The dropdown under an open part: a link to one page, showing its title and first line, with
 * a chevron to show that it goes there. For a part's own page, the part's title is already shown
 * above, so the dropdown shows only the first line.
 */
function PageDropdown({ page, isOwnPage }: { page: OutlinePage; isOwnPage: boolean }): ReactElement {
  return (
    <a className="story-map-dropdown" href={pageHref(page.id)} tabIndex={-1} aria-hidden="true" draggable={false}>
      {!isOwnPage && <strong className="story-map-dropdown-title">{page.title}</strong>}
      {page.summary && <span className="story-map-dropdown-summary">{page.summary}</span>}
      {/* A chevron on the right, to show that it goes to the page. */}
      <span className="story-map-dropdown-go">
        <ChevronIcon direction="right" />
      </span>
    </a>
  );
}

/** The width of a closed part, in pixels, as in style.css. */
const CLOSED_WIDTH = 28;

/** The space between parts, in pixels, as in style.css. */
const PART_GAP = 6;

/** The width of a part's row of dots, including the space at either end, as in style.css. */
function dotsWidth(pageCount: number): number {
  return pageCount > 1 ? (pageCount - 1) * 16 + 2 * 8 : 0;
}

/**
 * The width of an open part: the wider of its title (measured, since the title is laid out
 * invisibly, with its padding, even while the part is closed) and its row of dots, and never
 * narrower than a closed part.
 */
function openWidth(part: HTMLElement | undefined, pageCount: number): number {
  const title = part?.querySelector<HTMLElement>('.story-map-title')?.offsetWidth ?? 0;
  return Math.max(CLOSED_WIDTH, title, dotsWidth(pageCount));
}

/** How far inside an opening part's right edge the pointer is kept, in pixels: about half a dot. */
const POINTER_MARGIN = 12;

/** The page shown in a dropdown. */
type PageInDropdown = {
  /** The part's index in the row. */
  part: number;
  /** The page's index in the part: 0 for the part's own page, 1 and up for its sections, one per dot. */
  page: number;
};

/** What `useStoryMapMenuState` gives the story map: the menu's state as last drawn, and ways to change it. */
type StoryMapMenuState = {
  /** Ref for the list of parts. */
  listRef: RefObject<HTMLOListElement | null>;
  /** Ref for the current page's part, or for the home link on the opening page. */
  currentPartItemRef: RefObject<HTMLLIElement | null>;
  /**
   * The index of the part under the cursor, opened to show its title, or null. A tap or keyboard
   * focus also sets it.
   */
  partUnderCursor: number | null;
  /** The page showing in the dropdown, or null when no dropdown shows. Its part is `partUnderCursor`. */
  pageInDropdown: PageInDropdown | null;
  /**
   * The width to draw a part at, which depends on the current state: open, held partly open as the
   * mouse moves along the row, or closed.
   */
  widthOf: (index: number) => number;
  /**
   * Opens a part that the pointer has moved onto, or that was tapped. When the mouse moved onto it,
   * the widths of the parts held open before it are adjusted to keep it under the mouse (see
   * `useStoryMapMenuState`). The dropdown stays open only if it was already showing a page of this
   * part.
   */
  openPart: (index: number, pointerX: number, isTap: boolean) => void;
  /** Shows a page in a part's dropdown, opening that part and closing any other. */
  showInDropdown: (part: number, page: number) => void;
  /** Closes the dropdown, leaving its part open. */
  closeDropdown: () => void;
  /** Opens a part that was focused from the keyboard. */
  openPartFromKeyboard: (index: number) => void;
  /** Closes the story map: no part is open except the current page's part, and no dropdown shows. */
  closeStoryMap: () => void;
};

/**
 * A hook that manages the state of browsing the story map: which part is
 * open, how wide the other parts are drawn, and which page the dropdown
 * shows.
 *
 * ## Keeping parts under the mouse
 *
 * Opening a part widens it, and closing one narrows it, which shifts every
 * part after it. So when the mouse moves right along the row, closing the
 * part it left would pull the part it moved onto out from under it. To avoid
 * that:
 *
 * - A part the mouse leaves keeps its open width for a while, with its title
 *   faded out ("held" open).
 * - Held parts before the newly opened one narrow only as far as keeps the
 *   pointer inside it, earliest first. The pointer may end up at its far end,
 *   but still on it.
 * - Parts after it close, which moves nothing under the pointer.
 * - Everything closes when the mouse leaves the map.
 *
 * ## The dropdown
 *
 * A page shows in the dropdown from when its title or dot is pointed at until
 * the pointer moves onto another part or off the map. So the dropdown stays
 * open as the pointer moves down onto it, or drifts off the pill.
 *
 * ## Why the state is kept in a ref
 *
 * The pointer can cross several parts before the map redraws, so each event
 * works from the latest state, kept in a ref, not from the state last drawn.
 *
 * Takes the story's parts, and the index of the current part (-1 on the
 * opening page).
 */
function useStoryMapMenuState(parts: OutlinePart[], currentPartIndex: number): StoryMapMenuState {
  const listRef = useRef<HTMLOListElement>(null);
  const currentPartItemRef = useRef<HTMLLIElement>(null);

  type State = {
    partUnderCursor: number | null;
    /** The widths of parts held open as the mouse moves on along the row, by part index. */
    held: ReadonlyMap<number, number>;
    pageInDropdown: PageInDropdown | null;
  };
  const closed: State = { partUnderCursor: null, held: new Map(), pageInDropdown: null };
  const latest = useRef<State>(closed);
  const [drawn, setDrawn] = useState<State>(closed);
  const update = (changes: Partial<State>) => {
    latest.current = { ...latest.current, ...changes };
    setDrawn(latest.current);
  };

  const partElement = (index: number) =>
    listRef.current?.querySelectorAll<HTMLElement>('.story-map-part')[index] ?? undefined;
  const openWidthOf = (index: number) => openWidth(partElement(index), parts[index].pages.length);

  const widthAt = (index: number, cursorPartIndex: number | null, heldWidths: ReadonlyMap<number, number>) => {
    if (index === currentPartIndex) {
      return currentPartItemRef.current?.offsetWidth ?? 0;
    }
    return index === cursorPartIndex ? openWidthOf(index) : (heldWidths.get(index) ?? CLOSED_WIDTH);
  };

  const openPart = (index: number, pointerX: number, isTap: boolean) => {
    const { partUnderCursor, held, pageInDropdown } = latest.current;
    const list = listRef.current;
    if (index === partUnderCursor || !list) {
      return;
    }

    // The part the mouse moved off keeps its open width, and parts from this one on close.
    // A tap is not moving along the row, so it holds nothing open.
    const widths = new Map(isTap ? [] : held);
    if (partUnderCursor !== null && partUnderCursor !== currentPartIndex) {
      widths.set(partUnderCursor, openWidthOf(partUnderCursor));
    }
    for (const each of [...widths.keys()].filter((each) => each >= index)) {
      widths.delete(each);
    }

    // Where this part's right edge will be once it is open, before anything narrows.
    let right = list.getBoundingClientRect().left;
    for (let each = 0; each < index; each++) {
      right += widthAt(each, index, widths) + PART_GAP;
    }
    right += widthAt(index, index, widths);

    // Narrow the held parts before it, earliest first, only as far as keeps the pointer inside it.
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

    update({
      partUnderCursor: index,
      held: widths,
      pageInDropdown: pageInDropdown?.part === index ? pageInDropdown : null,
    });
  };

  // Only one part is ever open besides the current one: the one whose page is in the dropdown.
  // Showing a page in another part (from a tap, or focus, without moving onto it first) closes
  // whichever was open.
  const closeDropdown = () => {
    if (latest.current.pageInDropdown) {
      update({ pageInDropdown: null });
    }
  };
  const showInDropdown = (part: number, page: number) => {
    const { partUnderCursor, held } = latest.current;
    const widths = new Map(held);
    if (partUnderCursor !== null && partUnderCursor !== part) {
      widths.delete(partUnderCursor);
    }
    update({ partUnderCursor: part, held: widths, pageInDropdown: { part, page } });
  };

  // From the keyboard, a part simply opens.
  const openPartFromKeyboard = (index: number) => {
    if (latest.current.partUnderCursor !== index) {
      update({ partUnderCursor: index });
    }
  };

  const closeStoryMap = () => update(closed);

  return {
    listRef,
    currentPartItemRef,
    partUnderCursor: drawn.partUnderCursor,
    pageInDropdown: drawn.pageInDropdown,
    widthOf: (index: number) => widthAt(index, drawn.partUnderCursor, drawn.held),
    openPart,
    showInDropdown,
    closeDropdown,
    openPartFromKeyboard,
    closeStoryMap,
  };
}

/** What `useTouchMode` gives the story map. */
type TouchMode = {
  /**
   * An event handler for the start of any input on the map (pointer down or key down), which
   * records whether that input is a touch.
   */
  detectTouchMode: (event: { type: string; pointerType?: string }) => void;
  /** Whether the latest input on the map was a touch, so the click it ends in is a tap. */
  isTouchMode: () => boolean;
};

/**
 * A hook that tracks whether the reader is using touch, which changes how the map behaves (see the
 * module's comment).
 *
 * The map records each input as it starts, because not every browser says on the click itself
 * whether it came from a tap. With touch, there is no moving the pointer off the map to close it,
 * so tapping anywhere off the map closes it instead.
 *
 * Takes a ref to the map's list of parts, and a function that closes the map.
 */
function useTouchMode(listRef: RefObject<HTMLOListElement | null>, closeStoryMap: () => void): TouchMode {
  const isTouchModeRef = useRef(false);

  const detectTouchMode = (event: { type: string; pointerType?: string }) => {
    isTouchModeRef.current = event.type === 'pointerdown' && event.pointerType === 'touch';
  };

  // Kept current, so the listener below does not need adding again each time the map redraws.
  const closeStoryMapRef = useRef(closeStoryMap);
  closeStoryMapRef.current = closeStoryMap;
  useEffect(() => {
    const closeIfOff = (event: PointerEvent) => {
      // The previous and next buttons count as part of the map: while a tap's dropdown is open,
      // they step it, or at either end of the story do nothing. Closing the map there would turn a
      // disabled button back into a link under the finger, and the tap would follow it.
      const target = event.target as Element;
      const isOnMap = listRef.current?.contains(target) || target.closest?.('.story-map-step');
      if (event.pointerType === 'touch' && !isOnMap) {
        closeStoryMapRef.current();
      }
    };
    document.addEventListener('pointerdown', closeIfOff);
    return () => document.removeEventListener('pointerdown', closeIfOff);
  }, [listRef]);

  return { detectTouchMode, isTouchMode: () => isTouchModeRef.current };
}

/**
 * How far a dropdown is kept from the row's right edge (where the next button is), in pixels:
 * just enough that its outline is not clipped.
 */
const DROPDOWN_MARGIN = 2;

/** The radius of a dropdown's top corners, in pixels, where they are clear of its tab. */
const DROPDOWN_CORNER = 10;

/**
 * Places the open dropdown, by setting CSS variables on it.
 *
 * A dropdown sits under its part, lined up with the part's left side. Under the
 * current part, it is at least as wide as the part, but no wider than the
 * window leaves room for. Under any part, it is no wider than the visible part
 * of the row. If it would reach past the row's visible end, it slides left, so
 * its tab sits further in from its left edge, at most as far as its right edge.
 * Where it has slid clear of the tab, its top corner is rounded.
 */
function placeDropdown(scroller: HTMLElement): void {
  placeCurrentDropdown(scroller);
  slideDropdown(scroller);
}

/** Sets the minimum width of the current part's dropdown (see `placeDropdown`). */
function placeCurrentDropdown(scroller: HTMLElement): void {
  const part = scroller.querySelector<HTMLElement>('.story-map-part.is-current');
  if (!part) {
    return;
  }
  const partBox = part.getBoundingClientRect();
  const visibleRight = scroller.getBoundingClientRect().left + scroller.clientWidth - DROPDOWN_MARGIN;

  // At least as wide as the part, but no wider than the window leaves room for.
  part.style.setProperty('--dropdown-min-width', `${Math.min(partBox.width + 14, visibleRight - partBox.left)}px`);
}

/** Limits the open dropdown's width, and slides it left near the row's end (see `placeDropdown`). */
function slideDropdown(scroller: HTMLElement): void {
  const dropdown = scroller.querySelector<HTMLElement>('.story-map-dropdown');
  if (!dropdown) {
    return;
  }

  // Measure where it would be without sliding, limited to the width of the visible row.
  const scrollerBox = scroller.getBoundingClientRect();
  const visibleLeft = scrollerBox.left + DROPDOWN_MARGIN;
  const visibleRight = scrollerBox.left + scroller.clientWidth - DROPDOWN_MARGIN;
  dropdown.style.setProperty('--dropdown-shift', '0px');
  dropdown.style.setProperty('--dropdown-max-width', `${visibleRight - visibleLeft}px`);
  const box = dropdown.getBoundingClientRect();
  const tab = dropdown.parentElement!.getBoundingClientRect();

  // Slide it back inside the visible row, but not past its tab, and not with its left end past the row's.
  const shift = Math.min(
    Math.max(0, box.right - visibleRight),
    Math.max(0, box.right - tab.right),
    Math.max(0, box.left - visibleLeft),
  );

  dropdown.style.setProperty('--dropdown-shift', `${shift}px`);
  dropdown.style.setProperty('--dropdown-corner-start', `${Math.min(DROPDOWN_CORNER, shift)}px`);
  dropdown.style.setProperty('--dropdown-corner-end', `${Math.min(DROPDOWN_CORNER, box.right - shift - tab.right)}px`);
}

/** How far the page scrolls, in pixels, before the row goes back to where it rests. */
const SCROLL_HOME = 60;

/** How far the current part rests from the row's ends, in pixels: clear of where they fade (see style.css). */
const FADE_ROOM = 24;

/** How long a part takes to grow to its open width, in milliseconds: as in style.css, plus a little. */
const OPENING_MS = 220;

/** How far a pressed mouse moves, in pixels, before it is dragging the row rather than clicking. */
const DRAG_START = 5;

/**
 * A hook that returns a test for whether a pointer event comes from the
 * pointer actually moving.
 *
 * When the row scrolls under a pointer that is not moving, the browser sends
 * the same pointer events as when the pointer moves, for whatever is now under
 * it. To tell them apart, the hook follows the pointer's position across the
 * whole window, before the map's own handlers see each move. An event counts
 * as movement only if the pointer is somewhere other than where it last was.
 */
function usePointerMoved(): (event: ReactPointerEvent) => boolean {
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

/** What `useRowScrolling` gives the story map. */
type RowScrolling = {
  /** For the element that scrolls sideways, around the list of parts. */
  scrollerRef: RefObject<HTMLDivElement | null>;
  /** A pointer-down handler for that element, which starts dragging the row with a mouse. */
  handleRowPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
};

/**
 * A hook that scrolls the story map's row of pills sideways, for when the row
 * is wider than the window.
 *
 * At rest, the row is scrolled so that the reader's current part is visible:
 * at the start of the row if it fits there, otherwise lined up with the text.
 * If the reader scrolls the row away, then scrolls the page a little, the row
 * scrolls back to that position and any part they opened closes.
 *
 * With a mouse, the row can be dragged, as a finger swipes it on a phone. The
 * click that ends a drag is cancelled, so dragging over a link does not
 * follow it.
 *
 * Takes a ref to the current part's list item, the current page's ID (to
 * scroll back when the page changes), and a function that closes the map.
 */
function useRowScrolling(
  currentPartItemRef: RefObject<HTMLLIElement | null>,
  currentPageId: string,
  closeStoryMap: () => void,
): RowScrolling {
  const scrollerRef = useRef<HTMLDivElement>(null);

  // Where the row rests (its scroll position), when every part but the current one is closed.
  const home = useRef(0);
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const part = currentPartItemRef.current;
    if (!scroller) {
      return;
    }

    const findHome = () => {
      if (!part) {
        return 0;
      }
      // Where an element is, measured from the row's start; and where the text's edges are in the window.
      const fromStart = (element: Element) =>
        element.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft;
      const start = parseFloat(getComputedStyle(scroller).paddingLeft);
      const end = scroller.clientWidth - start;

      // At the start of the row, if the current part fits there clear of the fade at the row's end.
      // Otherwise just clear of the fade at the row's start, since there is more of the row before
      // the part then.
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
  }, [currentPartItemRef, currentPageId]);

  // Kept current, so the listeners below do not need adding again each time the map redraws.
  const closeStoryMapRef = useRef(closeStoryMap);
  closeStoryMapRef.current = closeStoryMap;

  // Marks which ends of the row have more of it past the window's edge, so those edges fade (see
  // style.css). Marked again as the row scrolls, and as parts open and close.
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

  // Tracks where the page was scrolled to when the row last moved. Once the page scrolls on from
  // there, the row scrolls back to where it rests.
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
        closeStoryMapRef.current();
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

  // A mouse pressed on the row and moved drags it. It captures the pointer, so no part opens
  // under it during the drag.
  const handleRowPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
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
        closeStoryMapRef.current();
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
        // The click that ends a drag is cancelled, so it does not follow a link.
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

  return { scrollerRef, handleRowPointerDown };
}

/**
 * The previous or next button beside the row of pills. It works in one of two ways:
 *
 * - **As a link,** normally: it goes to the page before or after the one being read.
 * - **As a step,** in touch mode while a tap has opened a dropdown: it shows the page before or
 *   after in the dropdown instead, without leaving the page (see `stepThroughMap`).
 *
 * At either end of the story, it is a disabled button.
 *
 * Takes which button it is, the page to link to (absent at either end), the story's outline, the
 * page to step from (null unless a tap opened the dropdown), a pointer-down handler that records
 * touch mode, and a function that shows the page stepped to.
 */
function PagerButton({
  direction,
  linkTarget,
  outline,
  pageToStepFrom,
  onPointerDown,
  onStep,
}: {
  direction: 'previous' | 'next';
  linkTarget?: PageReference;
  outline: StoryOutline;
  pageToStepFrom: PageInDropdown | null;
  onPointerDown: (event: ReactPointerEvent) => void;
  onStep: (to: PageInDropdown) => void;
}): ReactElement {
  const label = direction === 'previous' ? 'Previous' : 'Next';
  const icon = <ChevronIcon direction={direction === 'previous' ? 'left' : 'right'} />;

  if (pageToStepFrom) {
    const stepTarget = stepThroughMap(outline, pageToStepFrom, direction === 'previous' ? -1 : 1);
    if (!stepTarget) {
      // Tapping it does nothing. It does not even move focus off the map, which would close the
      // map, turn this back into a link under the finger, and let the tap follow it.
      return (
        <span className="story-map-step is-disabled" aria-hidden="true" onMouseDown={(event) => event.preventDefault()}>
          {icon}
        </span>
      );
    }

    const part = outline.parts[stepTarget.part];
    const title = stepTarget.page === 0 ? part.title : part.pages[stepTarget.page].title;
    return (
      <button
        type="button"
        className="story-map-step"
        aria-label={`Show ${label.toLowerCase()} in the map: ${title}`}
        onPointerDown={onPointerDown}
        onClick={() => onStep(stepTarget)}
      >
        {icon}
      </button>
    );
  }

  if (!linkTarget) {
    return (
      <span className="story-map-step is-disabled" aria-hidden="true">
        {icon}
      </span>
    );
  }

  return (
    <a
      href={pageHref(linkTarget.id)}
      className="story-map-step"
      aria-label={`${label}: ${linkTarget.title}`}
      title={`${label}: ${linkTarget.title}`}
    >
      {icon}
    </a>
  );
}

/** A chevron, for previous and next: drawn, so it centers in its button. From Lucide (ISC). */
function ChevronIcon({ direction }: { direction: 'left' | 'right' }): ReactElement {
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

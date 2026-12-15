import { UNRELEASED_BLOCK, isLeftOut, REVEAL_PARAMETER, type UnreleasedData } from './unreleased';
import { demoFromUrl } from './demos/registry';
import { MathExpression } from './MathExpression';
import type { Block, RichText } from './model';
import { NotionIcon } from './NotionIcon';
import { WithoutTerms } from './glossary';
import { RichTextView } from './RichTextView';
import { storyImageUrl } from './storyImages';
import { useStoryLinks } from './storyLinks';
import { usePageProgress } from './pageProgress';
import { TableView } from './TableView';

/**
 * Renders a list of sibling blocks.
 *
 * Notion has no list block: each list item is its own block. So consecutive
 * items of the same kind are grouped here into one <ul> or <ol>. A numbered
 * list keeps the number Notion starts it at (e.g. a second column of a list
 * that carries on from 13) and its style of numbering (letters or roman).
 */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {groupListItems(blocks).map((group) => {
        if (group.kind === 'block') {
          return <BlockView key={group.block.id} block={group.block} />;
        }

        if (group.kind === 'numbered_list_item') {
          const { start, type } = numbering(group.items[0]);
          return (
            <ol key={group.items[0].id} start={start} type={type}>
              {group.items.map((item, index) => (
                <BlockView key={item.id} block={item} listValue={index > 0 ? numbering(item).start : undefined} />
              ))}
            </ol>
          );
        }

        return (
          <ul key={group.items[0].id}>
            {group.items.map((item) => (
              <BlockView key={item.id} block={item} />
            ))}
          </ul>
        );
      })}
    </>
  );
}

const LIST_ITEM_TYPES = ['bulleted_list_item', 'numbered_list_item'] as const;

/** Notion's list formats, as an <ol>'s `type`. */
const LIST_FORMATS: Record<string, 'a' | 'i'> = { letters: 'a', roman: 'i' };

/**
 * The number Notion gives a numbered list item, if other than 1 (on a list's first item, where
 * the list starts; elsewhere, the number that item shows), and how it numbers: digits, letters
 * or roman.
 */
function numbering(block: Block): { start?: number; type?: 'a' | 'i' } {
  const item = block.numbered_list_item as { list_start_index?: unknown; list_format?: unknown } | undefined;
  const start =
    typeof item?.list_start_index === 'number' && item.list_start_index !== 1 ? item.list_start_index : undefined;
  return { start, type: LIST_FORMATS[String(item?.list_format)] };
}
type ListItemType = (typeof LIST_ITEM_TYPES)[number];

type BlockGroup = { kind: 'block'; block: Block } | { kind: ListItemType; items: Block[] };

/** Group runs of consecutive list items of the same type; other blocks stay single. */
function groupListItems(blocks: Block[]): BlockGroup[] {
  const groups: BlockGroup[] = [];

  for (const block of blocks) {
    const listType = LIST_ITEM_TYPES.find((type) => type === block.type);
    const last = groups.at(-1);

    if (!listType) {
      groups.push({ kind: 'block', block });
    } else if (last && last.kind === listType) {
      // An item with a start number of its own stays in the list, numbered with it (see
      // `listValue`): after moving items around in Notion, items mid-list can keep start
      // numbers, often the very number they'd get anyway, and a new list there would add a gap.
      last.items.push(block);
    } else {
      groups.push({ kind: listType, items: [block] });
    }
  }

  return groups;
}

/**
 * Renders one block and, recursively, its children. Unknown block types are
 * shown as a visible notice rather than silently dropped.
 */
/** `listValue`: the number a numbered list item shows, where it doesn't follow on from the one before. */
export function BlockView({ block, listValue }: { block: Block; listValue?: number }) {
  const anchor = useStoryLinks().anchorFor(block.id);
  const rendered = <BlockContent block={block} anchor={anchor} listValue={listValue} />;

  // A block a link points to (other than a heading, which carries its own
  // anchor, or a list item, which must stay inside its list) gets one around it.
  if (anchor && !block.type.startsWith('heading_') && !LIST_ITEM_TYPES.some((type) => type === block.type)) {
    return (
      <div id={anchor} className="block-anchor">
        {rendered}
      </div>
    );
  }
  return rendered;
}

function BlockContent({ block, anchor, listValue }: { block: Block; anchor: string | undefined; listValue?: number }) {
  // The page's title line also says how far into its part the page is, at its right.
  const progress = usePageProgress(block.id);

  // A section left out (unreleased): its heading is only for the table of contents.
  if (isLeftOut(block)) {
    return null;
  }

  const data = typeData(block);
  const richText = (data.rich_text as RichText[] | undefined) ?? [];
  const hasText = richText.length > 0;
  // Glossary terms open from the text, but not from headings.
  const text = block.type.startsWith('heading_') ? (
    <WithoutTerms>
      <RichTextView values={richText} />
    </WithoutTerms>
  ) : (
    <RichTextView values={richText} />
  );
  const children = block.children?.length ? <Blocks blocks={block.children} /> : null;

  const headingText = progress ? (
    <>
      <span>{text}</span>
      <span className="page-progress">{progress}</span>
    </>
  ) : (
    text
  );
  const headingClass = progress ? 'has-page-progress' : undefined;

  switch (block.type) {
    // The page title is the only <h1>, so Notion headings start at <h2>.
    case 'heading_1':
      return (
        <section className="section-heading">
          <h2 id={anchor} className={headingClass}>
            {headingText}
          </h2>
          {children}
        </section>
      );

    case 'heading_2':
      return (
        <>
          <h3 id={anchor} className={headingClass}>
            {headingText}
          </h3>
          {children}
        </>
      );

    case 'heading_3':
      return (
        <>
          <h4 id={anchor} className={headingClass}>
            {headingText}
          </h4>
          {children}
        </>
      );

    case 'paragraph':
      return (
        <>
          <p>{text}</p>
          {children}
        </>
      );

    // Always inside the <ul>/<ol> that `Blocks` wraps around them. Nested
    // items arrive as children, so they become a nested list.
    case 'bulleted_list_item':
    case 'numbered_list_item':
      return (
        <li value={listValue}>
          {text}
          {children}
        </li>
      );

    case 'quote':
      return (
        <blockquote>
          {text}
          {children}
        </blockquote>
      );

    // A highlighted aside, with an optional icon: an emoji, or one of Notion's
    // own icons, drawn here. Image icons aren't shown: they'd mean loading
    // files from Notion.
    case 'callout': {
      const icon = data.icon as { type?: string; emoji?: string; icon?: { name: string; color?: string } } | undefined;
      const color = typeof data.color === 'string' ? data.color : 'default';

      return (
        <aside className="callout" data-color={color}>
          {icon?.type === 'emoji' && (
            <span className="callout-icon" aria-hidden="true">
              {icon.emoji}
            </span>
          )}
          {icon?.type === 'icon' && icon.icon && <NotionIcon name={icon.icon.name} color={icon.icon.color} />}
          <div className="callout-body">
            {hasText && <p>{text}</p>}
            {children}
          </div>
        </aside>
      );
    }

    case UNRELEASED_BLOCK:
      return <UnreleasedCallout data={data as UnreleasedData} />;

    case 'table':
      return <TableView block={block} />;

    case 'image':
      return <ImageView data={data} />;

    // Content shared between several places in Notion. Its children are the
    // shared content, so it renders as if they were written here. If they're
    // missing (e.g. the original is on a page the integration can't read),
    // say so rather than silently showing nothing.
    case 'synced_block':
      return (
        children ?? (
          <div className="unsupported" role="note">
            Synced block with no content
          </div>
        )
      );

    case 'column_list':
      return (
        <div className="columns" style={{ '--column-widths': columnWidths(block) } as React.CSSProperties}>
          {children}
        </div>
      );

    case 'column':
      return <div className="column">{children}</div>;

    case 'equation':
      return <MathExpression expression={String(data.expression ?? '')} display />;

    case 'divider':
      return <hr />;

    // Our own demos render directly. Any other embed is never loaded from
    // content: it shows a placeholder until its demo is rebuilt here.
    case 'embed': {
      const demo = demoFromUrl(typeof data.url === 'string' ? data.url : undefined);
      return demo ? (
        <div className="demo-embed">
          <demo.Demo params={demo.params} title={demo.title} />
        </div>
      ) : (
        <DemoPlaceholder />
      );
    }

    default:
      return (
        <div className="unsupported" role="note">
          Unsupported block: {block.type}
          {children}
        </div>
      );
  }
}

/** The type-specific payload, e.g. `block.paragraph` for a paragraph. */
function typeData(block: Block): Record<string, unknown> {
  return (block[block.type] ?? {}) as Record<string, unknown>;
}

function DemoPlaceholder() {
  return (
    <div className="embed-placeholder">
      <span className="embed-placeholder-label">Interactive demo</span>
      <strong>Listening experiment</strong>
      <p>A future home for sound and interaction.</p>
      <span className="embed-placeholder-status">Not yet implemented</span>
    </div>
  );
}

/**
 * An image from the story, served from the site (see scripts/images.ts).
 * Notion's API has no alt text, so the caption doubles as the text
 * alternative. An image that isn't available locally gets a visible notice.
 */
function ImageView({ data }: { data: Record<string, unknown> }) {
  const caption = (data.caption as RichText[] | undefined) ?? [];
  const url = data.type === 'local' && typeof data.path === 'string' ? storyImageUrl(data.path) : undefined;

  if (!url) {
    return (
      <div className="unsupported" role="note">
        Image not available: run the import to download it
      </div>
    );
  }

  return (
    <figure className="story-image">
      <img src={url} alt={caption.map((run) => run.plain_text).join('')} loading="lazy" decoding="async" />
      {caption.length > 0 && (
        <figcaption>
          <RichTextView values={caption} />
        </figcaption>
      )}
    </figure>
  );
}

/**
 * A part that's unreleased: a callout saying so, and what its sections will
 * cover (see unreleased.ts).
 */
function UnreleasedCallout({ data }: { data: UnreleasedData }) {
  return (
    <aside className="callout unreleased" data-color="yellow_background">
      <span className="callout-icon" aria-hidden="true">
        🚧
      </span>
      <div className="callout-body">
        <p className="unreleased-title">Coming soon</p>
        <p>This {data.kind} is under revision and will be released when it’s ready. Thank you for your patience.</p>
        {/* What's coming: each section, and the first line of what it's about. */}
        {data.sections.length > 0 && (
          <ul className="unreleased-sections" aria-label="Its sections">
            {data.sections.map((section) => (
              <li key={section.title}>
                <strong>{section.title}</strong>
                {section.summary && <> – {section.summary}</>}
              </li>
            ))}
          </ul>
        )}
        {data.revealed && (
          <p className="unreleased-preview">
            {data.kind === 'part'
              ? 'Its sections are showing, on the pages that follow,'
              : 'Its content is showing, below,'}{' '}
            from a link with <code>?unreleased</code>. Other readers only see this much.{' '}
            <a href={`?${REVEAL_PARAMETER}=0`}>Hide it</a>
          </p>
        )}
      </div>
    </aside>
  );
}

/**
 * A column list's grid tracks: one per column, sized by the widths Notion gives
 * them (as fractions of the row), or evenly when it gives none.
 */
function columnWidths(block: Block): string {
  const columns = (block.children ?? []).filter((child) => child.type === 'column');
  const ratio = (column: Block) => {
    const value = (column.column as { width_ratio?: unknown } | undefined)?.width_ratio;
    return typeof value === 'number' && value > 0 ? value : 1 / columns.length;
  };
  return columns.map((column) => `minmax(0, ${Math.round(ratio(column) * 1000) / 1000}fr)`).join(' ');
}

import { useEffect, useRef, useState, type RefObject } from 'react'

import type { Block, RichText } from './model'
import { RichTextView } from './RichTextView'

type TableData = {
  has_column_header?: boolean
  has_row_header?: boolean
}

/**
 * A Notion table: the `table` block holds the settings, and each child is a
 * `table_row` whose `cells` are arrays of rich text.
 *
 * The first row becomes a header row when the table has a column header, and
 * each row's first cell becomes a row header when it has a row header.
 */
export function TableView({ block }: { block: Block }): React.JSX.Element {
  const table = (block.table ?? {}) as TableData
  const wrapperRef = useRef<HTMLDivElement>(null)
  const isScrollable = useIsScrollable(wrapperRef)
  const rows = (block.children ?? []).map((row) => ({ id: row.id, cells: cellsOf(row) }))

  const headerRow = table.has_column_header ? rows[0] : undefined
  const bodyRows = headerRow ? rows.slice(1) : rows

  return (
    // The wrapper scrolls sideways on narrow screens instead of squeezing columns.
    // While it does, it takes keyboard focus, so the arrow keys can scroll it,
    // and screen readers name it.
    <div
      ref={wrapperRef}
      className="table-wrapper"
      tabIndex={isScrollable ? 0 : undefined}
      role={isScrollable ? 'region' : undefined}
      aria-label={isScrollable ? 'Table, scrolls sideways' : undefined}
    >
      <table>
        {headerRow && (
          <thead>
            <tr>
              {headerRow.cells.map((cell, index) => (
                <th key={index} scope="col">
                  <RichTextView values={cell} inTable />
                </th>
              ))}
            </tr>
          </thead>
        )}

        <tbody>
          {bodyRows.map((row) => (
            <tr key={row.id}>
              {row.cells.map((cell, index) =>
                table.has_row_header && index === 0 ? (
                  <th key={index} scope="row">
                    <RichTextView values={cell} inTable />
                  </th>
                ) : (
                  <td key={index}>
                    <RichTextView values={cell} inTable />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function cellsOf(row: Block): RichText[][] {
  return ((row.table_row ?? {}) as { cells?: RichText[][] }).cells ?? []
}

/**
 * Whether the element in `ref` is wider inside than it is on screen, so it
 * scrolls sideways. It is checked again whenever the element changes size,
 * e.g. when a phone turns. It is false until the element has been drawn,
 * including in prerendered pages.
 */
function useIsScrollable(ref: RefObject<HTMLDivElement | null>): boolean {
  const [isScrollable, setIsScrollable] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) {
      return
    }

    const update = (): void => setIsScrollable(element.scrollWidth > element.clientWidth)
    update()

    const observer = new ResizeObserver(update)
    observer.observe(element)
    if (element.firstElementChild) {
      observer.observe(element.firstElementChild)
    }

    return () => observer.disconnect()
  }, [ref])

  return isScrollable
}

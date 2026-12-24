/**
 * The full table of contents, at /contents/: every part and its sections,
 * each with the first line of what it's about. An unreleased part is listed
 * on its own, its sections left out, as in the contents menu.
 */

import type { ContentsPart } from './contents'
import { PAGE_TEXT_ID } from './skipLink'

export function ContentsPage({ parts, hrefFor }: { parts: ContentsPart[]; hrefFor: (anchor: string) => string }) {
  return (
    <article>
      <div className="reading section-page contents-page" id={PAGE_TEXT_ID} tabIndex={-1}>
        <section className="section-heading">
          <h2>Table of contents</h2>
        </section>

        <ol className="contents-outline">
          {parts.map((part) => (
            <li key={part.anchor}>
              <a href={hrefFor(part.anchor)} className="contents-outline-part">
                {part.title}
              </a>
              {part.unreleased && <span className="contents-outline-tag">Coming soon</span>}
              {part.summary && <p className="contents-outline-summary">{part.summary}</p>}

              {!part.unreleased && part.sections.length > 0 && (
                <ol className="contents-outline-sections">
                  {part.sections.map((section) => (
                    <li key={section.anchor}>
                      <a href={hrefFor(section.anchor)}>{section.title}</a>
                      {section.summary && <p className="contents-outline-summary">{section.summary}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      </div>
    </article>
  )
}

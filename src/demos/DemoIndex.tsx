/**
 * The demo index at /demos/: every rebuilt demo, with a link to its page,
 * the URL to embed in Notion, ready-made variants with their own URLs, and
 * the parameters for setting up others.
 * Generated from the registry, so a new demo appears here automatically.
 *
 * With `?view=newest`, every URL instead, demos' own pages and variants
 * alike, newest first, by the day each went live: a page to bookmark, to grab
 * the latest URLs to embed.
 */

import { useState } from 'react';

import { formatDay, linksByDay } from './demoLinks';
import { DEMOS, TITLE_PARAMETER } from './registry';

export type IndexView = 'by-demo' | 'newest';

/** The view from the address: `?view=newest`, or grouped by demo by default. */
export function viewFromParams(params: URLSearchParams): IndexView {
  return params.get('view') === 'newest' ? 'newest' : 'by-demo';
}

import './demo.css';
import './DemoIndex.css';

export function DemoIndex({ origin, view = 'by-demo' }: { origin: string; view?: IndexView }) {
  return (
    <div className="demo demo-index">
      <h1>Demos</h1>
      <p className="demo-index-intro">
        Interactive demos for The Fake Story of Music. Each has its own page, which can be embedded in Notion: paste its
        URL into an embed block. Add parameters to the URL to set up a variant.
      </p>

      {/* Two views, each at its own address, so either can be bookmarked. */}
      <nav className="demo-index-views" aria-label="Views">
        <a href="/demos/" aria-current={view === 'by-demo' ? 'page' : undefined}>
          By demo
        </a>
        <a href="/demos/?view=newest" aria-current={view === 'newest' ? 'page' : undefined}>
          Newest first
        </a>
      </nav>

      {view === 'newest' ? <NewestFirst origin={origin} /> : <ByDemo origin={origin} />}
    </div>
  );
}

/** Every demo URL, newest first, under the day it went live. */
function NewestFirst({ origin }: { origin: string }) {
  return (
    <div className="demo-index-newest">
      {linksByDay().map(({ day, links }) => (
        <section key={day}>
          <h2 className="demo-index-day">
            <time dateTime={day}>{formatDay(day)}</time>
          </h2>
          <ul className="demo-index-variants">
            {links.map((link) => (
              <li key={link.path}>
                <a href={encodeURI(link.path)}>
                  {link.variantName ? (
                    <>
                      <span className="demo-index-demo-name">{link.demoTitle}:</span> {link.variantName}
                    </>
                  ) : (
                    link.demoTitle
                  )}
                </a>
                <div className="demo-index-url">
                  <code>{origin + link.path}</code>
                  <CopyButton text={encodeURI(origin + link.path)} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Every demo, with its URL, its variants and its parameters. */
function ByDemo({ origin }: { origin: string }) {
  return (
    <>
      <ul className="demo-index-list">
        {Object.entries(DEMOS).map(([slug, demo]) => {
          const url = `${origin}/demos/${slug}/`;

          // Every demo also takes a title for its header bar.
          const parameters = [
            ...demo.parameters,
            {
              name: TITLE_PARAMETER,
              values: 'text',
              description: `The title in the demo’s header bar, after “Demo:”. Default “${demo.title}”.`,
            },
          ];

          return (
            <li key={slug} className="demo-panel">
              <h2>
                <a href={`/demos/${slug}/`}>{demo.title}</a>
              </h2>
              <p>{demo.description}</p>

              <div className="demo-index-url">
                <code>{url}</code>
                <CopyButton text={url} />
              </div>

              {demo.variants.length > 0 && (
                <>
                  <h3 className="demo-index-heading">Variants</h3>
                  <ul className="demo-index-variants">
                    {demo.variants.map((variant) => {
                      // Shown as written, copied percent-encoded (e.g. spaces in captions).
                      const query = variant.title
                        ? `${variant.query}&${TITLE_PARAMETER}=${variant.title}`
                        : variant.query;
                      const path = `/demos/${slug}/?${query}`;
                      const embedUrl = encodeURI(origin + path);

                      return (
                        <li key={variant.query}>
                          <a href={encodeURI(path)}>{variant.name}</a>
                          <div className="demo-index-url">
                            <code>{origin + path}</code>
                            <CopyButton text={embedUrl} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}

              {parameters.length > 0 && (
                <table className="demo-index-parameters">
                  <caption>Parameters</caption>
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Values</th>
                      <th scope="col">Effect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parameters.map((parameter) => (
                      <tr key={parameter.name}>
                        <th scope="row">
                          <code>{parameter.name}</code>
                        </th>
                        <td>{parameter.values}</td>
                        <td>{parameter.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable (e.g. not a secure context): the URL is still selectable.
    }
  };

  return (
    <button type="button" onClick={copy} aria-live="polite">
      {copied ? 'Copied' : 'Copy URL'}
    </button>
  );
}

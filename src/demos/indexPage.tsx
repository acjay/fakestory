/** Entry point for the demo index page (demos/index.html). */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { DemoIndex, viewFromParams } from './DemoIndex'

import './standalone.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* The index is the page's main content, in a <main> landmark for screen readers. */}
    <main>
      <DemoIndex origin={location.origin} view={viewFromParams(new URLSearchParams(location.search))} />
    </main>
  </StrictMode>,
)

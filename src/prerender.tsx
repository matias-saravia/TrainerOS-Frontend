// The landing as static HTML, for the build (see vite.prerender.ts): search
// engines and link previews read it without running JavaScript.
import { Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import LandingPage from './features/landing/pages/LandingPage'

// The same boundaries as App.tsx around the page, so the browser can take this
// HTML over (hydrate) instead of drawing it again.
export function render(): string {
  return renderToString(
    <Suspense fallback={null}>
      <StaticRouter location="/">
        <LandingPage />
      </StaticRouter>
    </Suspense>,
  )
}

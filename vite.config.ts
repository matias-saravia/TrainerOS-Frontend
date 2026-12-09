import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { prerenderLanding } from './vite.prerender.ts'

// The manual is a static page in public/manual. Vercel serves its index.html
// for /manual/ (and vercel.json redirects /manual there); the dev server would
// answer with the app instead, so do the same here.
const manualIndex: Connect.NextHandleFunction = (req, res, next) => {
  const url = req.url ?? ''
  const cut = url.indexOf('?')
  const path = cut < 0 ? url : url.slice(0, cut)
  const query = cut < 0 ? '' : url.slice(cut)
  if (path === '/manual') {
    res.writeHead(301, { Location: `/manual/${query}` }).end()
    return
  }
  if (path === '/manual/') req.url = `/manual/index.html${query}`
  next()
}

// The built index.html is the prerendered landing; like vercel.json, `vite
// preview` serves the app's other routes from the empty shell, app.html.
const appShell: Connect.NextHandleFunction = (req, _res, next) => {
  const path = (req.url ?? '').split('?')[0]
  if (path !== '/' && !path.includes('.') && !path.startsWith('/manual')) req.url = '/app.html'
  next()
}

const manualPage: Plugin = {
  name: 'manual-page',
  configureServer: server => { server.middlewares.use(manualIndex) },
  configurePreviewServer: server => {
    server.middlewares.use(manualIndex)
    server.middlewares.use(appShell)
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [manualPage, tailwindcss(), react(), prerenderLanding()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})

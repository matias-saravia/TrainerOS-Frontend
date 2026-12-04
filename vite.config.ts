import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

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

const manualPage: Plugin = {
  name: 'manual-page',
  configureServer: server => { server.middlewares.use(manualIndex) },
  configurePreviewServer: server => { server.middlewares.use(manualIndex) },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [manualPage, tailwindcss(), react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})

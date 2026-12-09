import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const SITE = 'https://www.traineros.com.ar'

/**
 * After `vite build`, writes the landing's HTML into dist/index.html, so the page
 * search engines and link previews read already has the headline, the copy and
 * the questions, without running JavaScript. The empty shell goes to
 * dist/app.html: every other route is served from it (see vercel.json), so they
 * don't flash the landing while the app loads.
 */
export function prerenderLanding(): Plugin {
  let outDir = 'dist'
  let root = process.cwd()

  return {
    name: 'prerender-landing',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      // A throwaway dev server just to load the landing as a module, for Node
      const server = await createServer({
        root,
        configFile: false,
        logLevel: 'error',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false },
        plugins: [tailwindcss(), react()],
      })
      try {
        const { render } = (await server.ssrLoadModule('/src/prerender.tsx')) as { render: () => string }
        const shell = await readFile(resolve(outDir, 'index.html'), 'utf8')
        if (!shell.includes('<div id="root"></div>')) throw new Error('prerender: no empty #root in index.html')

        await writeFile(resolve(outDir, 'app.html'), shell)
        const landing = shell
          .replace('<div id="root"></div>', `<div id="root">${render()}</div>`)
          // Only the landing is the home page; the app's routes share the shell
          .replace('</title>', `</title>\n    <link rel="canonical" href="${SITE}/" />`)
        await writeFile(resolve(outDir, 'index.html'), landing)
      } finally {
        await server.close()
      }
    },
  }
}

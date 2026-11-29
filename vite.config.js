import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// On GitHub Pages the site lives at username.github.io/<repo>/, so files need that prefix.
// The GitHub Action passes it in as BASE_PATH. Once a custom domain is connected
// (a public/CNAME file exists), the site lives at the domain root, so the prefix is "/".
const base = existsSync('public/CNAME') ? '/' : process.env.BASE_PATH || '/'

// Browser-tab title + Google description come from the admin page ("Page text").
const pageText = () => ({
  name: 'page-text',
  transformIndexHtml(html) {
    const p = JSON.parse(readFileSync('src/content/site/pages.json', 'utf8'))
    const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
    return html
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(p.seoTitle)}</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(p.seoDescription)}`)
  },
})

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), pageText()],
})

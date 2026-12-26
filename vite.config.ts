import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import {
  PRIVACY_PRERENDER_HTML,
  PRIVACY_PRERENDER_TITLE,
  TERMS_PRERENDER_HTML,
  TERMS_PRERENDER_TITLE,
} from './scripts/legalPrerenderContent.ts'

function prerenderLegalPagesPlugin(): Plugin {
  let outDir = 'dist'
  return {
    name: 'gjob-prerender-legal-pages',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const indexPath = path.resolve(outDir, 'index.html')
      if (!fs.existsSync(indexPath)) return
      const template = fs.readFileSync(indexPath, 'utf8')

      const pages = [
        { file: 'privacy.html', title: PRIVACY_PRERENDER_TITLE, body: PRIVACY_PRERENDER_HTML },
        { file: 'terms.html', title: TERMS_PRERENDER_TITLE, body: TERMS_PRERENDER_HTML },
      ]

      for (const page of pages) {
        const rendered = template
          .replace(/<title>[^<]*<\/title>/, `<title>${page.title}</title>`)
          .replace('<div id="root"></div>', `<div id="root">${page.body}</div>`)
        fs.writeFileSync(path.resolve(outDir, page.file), rendered, 'utf8')
      }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    prerenderLegalPagesPlugin(),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 20,
            },
            {
              name: 'network-vendor',
              test: /node_modules[\\/]axios[\\/]/,
              priority: 15,
            },
            {
              name: 'icons-vendor',
              test: /node_modules[\\/]lucide-react[\\/]/,
              priority: 10,
              entriesAware: true,
            },
          ],
        },
      },
    },
  },
})

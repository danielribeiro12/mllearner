/// <reference types="vitest/config" />
import mdx from '@mdx-js/rollup'
import react from '@vitejs/plugin-react'
import rehypeKatex from 'rehype-katex'
import remarkMath from 'remark-math'
import { defineConfig } from 'vite'

/**
 * The public address, for the link preview image: most sites that show previews need a full URL.
 * Set SITE_URL yourself, or let the host's own variable do (Netlify: URL, Cloudflare Pages: CF_PAGES_URL).
 */
const siteUrl = (process.env.SITE_URL ?? process.env.URL ?? process.env.CF_PAGES_URL ?? '').replace(/\/+$/, '')

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    { name: 'site-url', transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE_URL%', siteUrl) } },
    { enforce: 'pre', ...mdx({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex], providerImportSource: '@mdx-js/react' }) },
    react({ include: /\.(jsx|js|mdx|md|tsx|ts)$/ }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})

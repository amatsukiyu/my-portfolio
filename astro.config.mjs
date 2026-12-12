// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  output: 'static',
  build: { format: 'file' },
  trailingSlash: 'never',
  compressHTML: false,
  markdown: { smartypants: false },
  integrations: [mdx(), react()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // The home page's "Artboard burst" stylesheet (src/components/portfolio/home-burst.css) is inlined into
      // index.html instead of being a second render-blocking request; every other asset keeps Vite's default.
      assetsInlineLimit: (file, content) => (file.endsWith('.css') && content.includes('.hb-on') ? true : undefined),
    },
  },
});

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
  vite: { plugins: [tailwindcss()] },
});

import sitemap from "@astrojs/sitemap";
// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';
import react from '@astrojs/react';

const isCloudflareBuild = Boolean(process.env.WORKERS_CI || process.env.CF_PAGES || process.env.CF_BUILD);

// https://astro.build/config
export default defineConfig({
  site: 'https://chuyendungphucuong.vn',
  output: isCloudflareBuild ? 'static' : 'server',
  ...(isCloudflareBuild
    ? {}
    : {
        adapter: node({
          mode: 'standalone'
        })
      }),
  integrations: [react(), sitemap()],
  vite: {
    plugins: [tailwindcss()]
  }
});

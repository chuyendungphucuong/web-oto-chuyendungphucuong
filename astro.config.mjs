import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const isCloudflareBuild = Boolean(process.env.WORKERS_CI || process.env.CF_PAGES || process.env.CF_BUILD);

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

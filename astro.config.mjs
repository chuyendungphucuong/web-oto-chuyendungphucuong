import fs from 'node:fs';
import sitemap from "@astrojs/sitemap";
// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';
import react from '@astrojs/react';

const isCloudflareBuild = Boolean(process.env.WORKERS_CI || process.env.CF_PAGES || process.env.CF_BUILD);

const lastmodByPath = {};
let dupRescuePath = '/danh-muc/xe-cuu-ho-giao-thong';

try {
  const navRaw = fs.readFileSync(new URL('./src/data/navigation.json', import.meta.url), 'utf8');
  if (navRaw.includes('/danh-muc/xe-cuu-ho-giao-thong') && !navRaw.includes('/danh-muc/cuu-ho')) {
    dupRescuePath = '/danh-muc/cuu-ho';
  }
} catch {}

function toIsoLastmod(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const dmy = raw.trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    return dmy[3] + '-' + dmy[2].padStart(2, '0') + '-' + dmy[1].padStart(2, '0') + 'T08:00:00+07:00';
  }
  const parsed = new Date(raw);
  return isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

try {
  const postsRaw = JSON.parse(fs.readFileSync(new URL('./src/data/posts.json', import.meta.url), 'utf8'));
  if (Array.isArray(postsRaw)) {
    for (const p of postsRaw) {
      if (!p?.slug || p?.isHidden) continue;
      const iso = toIsoLastmod(p.updatedAt || p.date);
      if (iso) lastmodByPath['/tin-tuc/' + p.slug] = iso;
    }
  }
} catch {}


try {
  const categoriesDir = new URL('./src/data/categories/', import.meta.url);
  for (const fname of fs.readdirSync(categoriesDir)) {
    if (!fname.endsWith('.json')) continue;
    const raw = JSON.parse(fs.readFileSync(new URL(fname, categoriesDir), 'utf8'));
    const arr = Array.isArray(raw) ? raw : [];
    for (const v of arr) {
      if (!v?.slug || v?.isHidden) continue;
      const iso = toIsoLastmod(v.updatedAt);
      if (iso) lastmodByPath['/san-pham/' + v.slug] = iso;
    }
  }
} catch {}

const excludedSitemapPaths = [
  '/san-pham',
  '/tin-tuc/mau-bai-viet',
  '/san-pham/mau-chuan',
  '/mau-chuan',
  '/cam-on',
  '/404',
  '/admin',
  '/api',
  '/danh-muc/all',
  '/danh-muc/16-cho',
  '/danh-muc/29-cho',
  '/danh-muc/34-cho',
  '/danh-muc/47-cho',
  '/danh-muc/xe-nang-khac',
  dupRescuePath
];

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
  integrations: [
    react(),
    sitemap({
      filter: (page) => {
        try {
          const pathname = new URL(page).pathname.replace(/\/+$/, '') || '/';
          if (pathname.includes('mau-chuan') || pathname.includes('template') || pathname.includes('preview')) return false;
      return !excludedSitemapPaths.some((ex) => ex === '/san-pham' ? pathname === '/san-pham' : (pathname === ex || pathname.startsWith(ex + '/')));
        } catch {
          return true;
        }
      },
      serialize: (item) => {
        try {
          const pathname = new URL(item.url).pathname.replace(/\/+$/, '') || '/';
          if (lastmodByPath[pathname]) {
            return { ...item, lastmod: lastmodByPath[pathname] };
          }
        } catch {}
        const cleanUrl = item.url === 'https://chuyendungphucuong.vn/' ? item.url : item.url.replace(/\/+$/, '');
      return { ...item, url: cleanUrl };
      }
    })
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});

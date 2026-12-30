import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { thinPages } from './src/lib/thin-pages.mjs';

// Netlify sets URL to the site's main address, so a custom domain is picked up on the next deploy.
const site = process.env.URL || 'https://eamonn-books.netlify.app';
const hidden = thinPages();

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !hidden.has(new URL(page).pathname) })],
});

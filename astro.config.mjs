import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { thinPages } from './src/lib/thin-pages.mjs';

// Netlify sets URL to the site's main address, so a custom domain is picked up on the next deploy.
const site = process.env.URL || 'https://eamonn-books.netlify.app';
const hidden = thinPages();

// Base.astro preloads the Latin letters. Rarer accented letters are a family of their own, listed
// first in global.css, so they load only on pages that use them.
const latin = ['U+0000-00FF', 'U+0131', 'U+0152-0153', 'U+02BB-02BC', 'U+02C6', 'U+02DA', 'U+02DC', 'U+0304', 'U+0308', 'U+0329', 'U+2000-206F', 'U+20AC', 'U+2122', 'U+2191', 'U+2193', 'U+2212', 'U+2215', 'U+FEFF', 'U+FFFD'];
const latinExt = ['U+0100-02BA', 'U+02BD-02C5', 'U+02C7-02CC', 'U+02CE-02D7', 'U+02DD-02FF', 'U+1D00-1DBF', 'U+1E00-1E9F', 'U+1EF2-1EFF', 'U+2020', 'U+20A0-20AB', 'U+20AD-20C0', 'U+2113', 'U+2C60-2C7F', 'U+A720-A7FF'];
const font = (pkg, cssVariable, weight, fallback) => {
  const family = (name, variable, subset, unicodeRange, fallbacks) => ({
    name,
    cssVariable: variable,
    provider: fontProviders.local(),
    fallbacks,
    options: {
      variants: [{ weight, style: 'normal', unicodeRange, src: [`@fontsource-variable/${pkg}/files/${pkg}-${subset}-wght-normal.woff2`] }],
    },
  });
  return [
    family(pkg, cssVariable, 'latin', latin, [fallback]),
    family(`${pkg}-ext`, `${cssVariable}-ext`, 'latin-ext', latinExt, []),
  ];
};

export default defineConfig({
  site,
  // Every page carries its own small stylesheet, so nothing blocks the first paint.
  build: { inlineStylesheets: 'always' },
  fonts: [
    ...font('literata', '--font-serif', '200 900', 'serif'),
    ...font('instrument-sans', '--font-sans', '400 700', 'sans-serif'),
  ],
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.endsWith('/admin/') && !hidden.has(new URL(page).pathname) })],
});

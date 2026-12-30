import type { APIContext } from 'astro';
export const GET = ({ site }: APIContext) =>
  new Response(`User-agent: *\nDisallow: /admin/\n\nSitemap: ${new URL('sitemap-index.xml', site)}\n`);

import type { APIRoute } from 'astro';
import covers from '../../styles/covers.css?raw';
import site from '../../styles/global.css?raw';

// The preview pane in /admin/ is a separate document, so it needs the site's styles as a file.
export const GET: APIRoute = () => new Response(covers + site.replace(/^@import.*$/m, ''), { headers: { 'Content-Type': 'text/css; charset=utf-8' } });

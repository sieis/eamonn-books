import { readdirSync, readFileSync } from 'node:fs';

/**
 * Book pages with no note and no video carry a noindex tag and stay out of the
 * sitemap. They join search results as soon as a note or video is added.
 */
export function thinPages(dir = 'src/content/books') {
  const paths = new Set();
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    const [, front = '', body = ''] = readFileSync(`${dir}/${file}`, 'utf8').split(/^---\s*$/m);
    if (!body.trim() && !/^videos:\s*\n\s+-/m.test(front)) paths.add(`/books/${file.slice(0, -3)}/`);
  }
  return paths;
}

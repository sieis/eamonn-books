import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { allBooks, hasNote, readingLog, url } from '../lib/books';

export async function GET(context: APIContext) {
  const log = readingLog(await allBooks()).filter((e) => hasNote(e.book)).slice(0, 30);
  return rss({
    title: "Eamonn's Books",
    description: "Notes on the books I've read.",
    site: context.site!,
    items: log.map(({ book, date }) => ({
      title: [book.data.title, book.data.author].filter(Boolean).join(' by '),
      link: url(book),
      description: book.body!.trim(),
      // A year on its own is not a publish date, so leave it out.
      ...(date.length === 10 && { pubDate: new Date(`${date}T12:00:00Z`) }),
    })),
  });
}

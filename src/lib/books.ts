import { getCollection, type CollectionEntry } from 'astro:content';
import authors from '../data/authors.json';
import site from '../data/site.json';

export type Book = CollectionEntry<'books'>;

export const allBooks = () => getCollection('books');
export const url = (b: Book) => `/books/${b.id}/`;
export const hasNote = (b: Book) => Boolean(b.body?.trim());
export const worthIndexing = (b: Book) => hasNote(b) || b.data.videos.length > 0;

/** One entry per time a book was finished, newest first. */
export function readingLog(books: Book[]) {
  return books
    .filter((b) => b.data.status === 'read')
    .flatMap((book) =>
      // A read book with no date sorts last, under "Earlier".
      (book.data.finished.length ? book.data.finished : ['']).map((date) => ({ book, date, year: date.slice(0, 4) })),
    )
    .sort(
      (a, b) =>
        b.year.localeCompare(a.year) ||
        b.date.localeCompare(a.date) ||
        (b.book.data.order ?? 0) - (a.book.data.order ?? 0),
    );
}

/** Sort titles without a leading The, A or An. */
export const byTitle = (a: Book, b: Book) => {
  const key = (x: Book) => x.data.title.replace(/^(the|a|an) /i, '');
  return key(a).localeCompare(key(b), 'en', { numeric: true });
};

export const allTimeFavorites = (books: Book[]) =>
  books.filter((b) => b.data.allTime).sort((a, b) => a.data.allTime! - b.data.allTime!);

/** What I think of an author in general, from src/data/authors.json. */
export const authorNote = (author = '') => authors.authors.find((a) => author.split(' & ').includes(a.name))?.note;

export const the100 = (books: Book[]) =>
  books.filter((b) => b.data.list100).sort((a, b) => a.data.list100! - b.data.list100!);

export function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  if (!m) return String(y);
  return new Date(Date.UTC(y, m - 1, d || 1)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    ...(d ? { day: 'numeric' } : {}),
  });
}

/**
 * Where "Buy on Amazon" goes: the book's own affiliate link, then its ASIN,
 * then a search for the title. The last two carry the tag from site settings.
 */
export function amazonUrl({ data }: Book) {
  if (data.amazon) return data.amazon;
  const u = new URL(
    data.asin ? `https://www.amazon.com/dp/${data.asin}` : 'https://www.amazon.com/s',
  );
  if (!data.asin) {
    u.searchParams.set('k', [data.title, data.author].filter(Boolean).join(' '));
    u.searchParams.set('i', 'stripbooks');
  }
  if (site.amazonTag) u.searchParams.set('tag', site.amazonTag);
  return u.href;
}

export const productUrl = (asin: string) => `https://www.amazon.com/dp/${asin}?tag=${site.amazonTag}`;

export function seriesLabel({ data }: Book) {
  if (!data.series) return '';
  return data.seriesNumber ? `${data.series}, book ${data.seriesNumber}` : data.series;
}

/** Small stable number from a string, so each book keeps the same cover design. */
export function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function youtubeId(link: string) {
  return link.match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/)?.[1];
}

export const searchText = ({ data }: Book) =>
  [data.title, data.author, data.series].filter(Boolean).join(' ').toLowerCase();

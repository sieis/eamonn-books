import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { GENRES, MOODS } from './lib/taxonomy';

// YAML can read 1984 or 2026-02-15 as a number or a date. Turn both back into text.
const text = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'number' ? String(v) : v),
  z.string(),
);

const moodIds = MOODS.map((m) => m.id) as [string, ...string[]];

const books = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/books' }),
  schema: z.object({
    title: text,
    author: text.optional(),
    series: text.optional(),
    seriesNumber: z.number().optional(),
    year: z.number().int().optional(),
    genre: z.enum(GENRES),
    /**
     * read, reading, want (on my list), paused (started, not finished), shelf (I own
     * it and haven't read it) or someday (only here because it is one of the 100)
     */
    status: z.enum(['read', 'reading', 'want', 'paused', 'shelf', 'someday']),
    /** I have a copy */
    owned: z.boolean().default(false),
    /** Every time I finished it: 2026, 2026-02 or 2026-02-15 */
    finished: z
      .array(text.refine((d) => /^\d{4}(-\d{2}(-\d{2})?)?$/.test(d), 'Use 2026, 2026-02 or 2026-02-15'))
      .default([]),
    /** Position within the year when only the year is known. Higher is later. */
    order: z.number().optional(),
    reread: z.boolean().default(false),
    favorite: z.boolean().default(false),
    /** Place among my all-time favorites, 1 first */
    allTime: z.number().int().min(1).optional(),
    rating: z.number().min(0.5).max(5).optional(),
    /** Leave empty to keep a book off the Pick one page */
    moods: z.array(z.enum(moodIds)).default([]),
    /** Position on the 100 list */
    list100: z.number().int().min(1).max(100).optional(),
    blurb: z.string().optional(),
    cover: z.string().optional(),
    /** Full affiliate link. Wins over asin. */
    amazon: z.url().optional(),
    asin: z.string().regex(/^[A-Z0-9]{10}$/, 'An ASIN is 10 letters and numbers').optional(),
    /** A better place than Amazon to get it, such as a free edition */
    link: z.url().optional(),
    videos: z.array(z.object({ title: z.string(), url: z.url() })).default([]),
  }),
});

export const collections = { books };

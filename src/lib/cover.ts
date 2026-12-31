// Shared by the book page, the shelf and the live preview in /admin/.
import type { GENRES } from './taxonomy';

/** Small stable number from a string, so each book keeps the same cover design. */
export function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Names correspond to the cutouts in plates.webp (see covers.css).
const plates = {
  Classic: ['oak', 'ship', 'whale', 'key'],
  Fiction: ['oak', 'key', 'river', 'mountains'],
  Fantasy: ['raven', 'mountains', 'castle', 'lantern'],
  'Sci-fi': ['planet', 'ship', 'whale', 'planet'],
  Thriller: ['raven', 'key', 'lantern', 'raven'],
  Faith: ['dove', 'lantern', 'oak', 'mountains'],
  Nonfiction: ['oak', 'mountains', 'ship', 'key'],
  'Young readers': ['fox', 'castle', 'whale', 'ship'],
} satisfies Record<(typeof GENRES)[number], string[]>;

export function coverDesign(id: string, title: string, genre: keyof typeof plates) {
  const h = hash(id);
  const longest = Math.max(1, ...title.split(/[\s-]/).map((w) => w.length));
  const byLength = title.length <= 12 ? 16 : title.length <= 24 ? 12.5 : title.length <= 36 ? 10.5 : 9;
  return {
    seed: h,
    shade: (h >>> 12) % 3,
    layout: (h >>> 4) % 4,
    size: `${Math.min(byLength, 108 / longest).toFixed(1)}cqi`,
    plate: (plates[genre] ?? plates.Fiction)[(h >>> 14) % 4],
  };
}

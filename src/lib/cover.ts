// How a drawn cover looks. The site and the preview in /admin/ both use this, so it imports nothing.

/** Small stable number from a string, so each book keeps the same cover design. */
export function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function coverDesign(id: string, title: string) {
  const h = hash(id);
  const longest = Math.max(1, ...title.split(/[\s-]/).map((w) => w.length));
  const byLength = title.length <= 12 ? 17 : title.length <= 24 ? 13 : title.length <= 42 ? 10.5 : 9;
  return {
    shade: h % 3,
    layout: (h >>> 4) % 8,
    size: `${Math.min(byLength, 126 / longest).toFixed(1)}cqi`,
    initial: title.replace(/^(the|a|an) /i, '').charAt(0).toUpperCase(),
  };
}

const form = document.querySelector<HTMLFormElement>('[data-filters]');
if (form) {
  const items = [...document.querySelectorAll<HTMLElement>('[data-item]')];
  const groups = [...document.querySelectorAll<HTMLElement>('[data-group]')];
  const count = form.querySelector<HTMLElement>('[data-count]')!;
  const empty = document.querySelector<HTMLElement>('[data-empty]')!;
  const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
  const haystack = items.map((el) => plain(el.dataset.search ?? ''));

  const apply = () => {
    const f = new FormData(form);
    const words = plain(String(f.get('q') ?? '')).split(/\s+/).filter(Boolean);
    const genre = f.get('genre');
    const status = f.get('status');
    let shown = 0;
    items.forEach((el, i) => {
      const ok =
        words.every((w) => haystack[i].includes(w)) &&
        (!genre || el.dataset.genreName === genre) &&
        (!status || el.dataset.status === status) &&
        (!f.get('favorite') || el.dataset.favorite !== undefined);
      el.hidden = !ok;
      if (ok) shown++;
    });
    groups.forEach((g) => {
      const size = g.querySelectorAll('[data-item]:not([hidden])').length;
      g.hidden = !size;
      const label = g.querySelector('h2 small');
      if (label) label.textContent = `${size} ${size === 1 ? 'book' : 'books'}`;
      document.querySelector<HTMLElement>(`[data-jump] a[href="#${g.id}"]`)?.toggleAttribute('hidden', g.hidden);
    });
    count.textContent = `${shown} ${shown === 1 ? 'book' : 'books'}`;
    empty.hidden = shown > 0;
  };

  form.addEventListener('input', apply);
  form.addEventListener('submit', (e) => e.preventDefault());
  apply();
}

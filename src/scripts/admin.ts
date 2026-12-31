// Makes /admin/ look like the site: drawn covers in the book list, and a preview of the book page.
import { coverDesign } from '../lib/cover';

type Data = Record<string, any>;
const CMS = (window as any).CMS;
const h = CMS.React.createElement;

const STATUS: Record<string, string> = {
  read: 'Read',
  reading: 'Reading now',
  want: 'Want to read',
  paused: 'Started, not finished',
  shelf: 'On my shelf',
  someday: 'Someday',
};

const slugify = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function cover(data: Data, slug: string, image?: string) {
  if (image) return h('img', { className: 'cover cover-photo', src: image, alt: '' });
  const title = String(data.title || 'Untitled');
  const design = coverDesign(slug || slugify(title), title, data.genre);
  return h(
    'span',
    {
      className: 'cover',
      'data-genre': data.genre,
      'data-shade': design.shade,
      'data-layout': design.layout,
      style: { '--title': design.size },
      'aria-hidden': true,
    },
    h(
      'span',
      { className: 'cover-face' },
      h('span', { className: 'cover-title' }, title),
      h('span', { className: 'plate', 'data-plate': design.plate }),
      h('span', { className: 'cover-author' }, data.author),
    ),
  );
}

const photo = (data: Data, getAsset: (path: string) => any) => (data.cover ? String(getAsset(data.cover) ?? '') : '');
const latest = (data: Data) => [...(data.finished ?? [])].map(String).sort().pop();
const stars = (rating: number) =>
  h('span', { className: 'stars', role: 'img', 'aria-label': `${rating} out of 5 stars`, style: { '--rating': rating } });

CMS.registerEntrySummary({
  collection: 'books',
  component: ({ data, slug, summary, getAsset }: any) =>
    h(
      'span',
      { className: 'eb-row' },
      h('span', { className: 'eb-thumb' }, cover(data, slug, photo(data, getAsset))),
      h(
        'span',
        { className: 'eb-text' },
        h('strong', null, data.title ?? summary),
        h('span', null, data.author),
      ),
      h(
        'span',
        { className: 'eb-status', 'data-status': data.status },
        STATUS[data.status] ?? data.status,
        latest(data) && ` ${latest(data)!.slice(0, 4)}`,
        data.favorite && h('span', { className: 'eb-star', title: 'Favorite' }, ' ★'),
      ),
    ),
});

CMS.registerPreviewTemplate('books', ({ data, entry, renderField, getAsset }: any) => {
  const note = String(data.body ?? '').trim();
  const slug = entry.get('slug') || '';
  const section = (title: string, body: any) => h('section', null, h('h2', null, title), body);
  return h(
    'article',
    null,
    h(
      'header',
      { className: 'stage', 'data-genre': data.genre, 'data-shade': coverDesign(slug || slugify(data.title ?? ''), data.title ?? '', data.genre).shade },
      h(
        'div',
        { className: 'wrap book' },
        h('div', { className: 'book-cover' }, cover(data, slug, photo(data, getAsset))),
        h(
          'div',
          { className: 'book-head' },
          h('h1', null, data.title || 'Untitled'),
          h('p', { className: 'book-by' }, data.author, data.year && h('span', null, data.year)),
          h(
            'p',
            { className: 'status-line' },
            data.rating && stars(data.rating),
            h('span', { className: data.status === 'read' ? 'tag done' : 'tag' }, STATUS[data.status]),
            (data.favorite || data.allTime) && h('span', { className: 'fav' }, data.allTime ? 'All-time favorite' : 'Favorite'),
          ),
        ),
      ),
    ),
    h(
      'div',
      { className: 'wrap book book-rest' },
      h(
        'div',
        { className: 'book-body' },
        note && h('div', { className: 'my-note' }, section('What I thought', h('div', { className: 'note' }, renderField('body')))),
        data.blurb && section('What it’s about', h('p', null, data.blurb)),
        !note && !data.blurb && h('p', { className: 'lede' }, 'Your note will show up here as you type.'),
      ),
    ),
  );
});

// The preview pane is its own document. It gets the site's stylesheet and the same two fonts.
const faces = [...document.styleSheets]
  .flatMap((sheet) => [...sheet.cssRules])
  .filter((rule) => rule instanceof CSSFontFaceRule)
  .map((rule) => rule.cssText.replace(/url\("\//g, `url("${location.origin}/`));
CMS.registerPreviewStyle('/admin/site.css');
CMS.registerPreviewStyle(
  `${faces.join('')}
  :root { --serif: 'Literata Variable', serif; --sans: 'Instrument Sans Variable', sans-serif; }`,
  { raw: true },
);

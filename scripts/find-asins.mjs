#!/usr/bin/env node
/**
 * Fill in ASINs in bulk. A printed book's ASIN is its ISBN-10, so this looks up
 * a recent English paperback on Open Library for every book without an ASIN.
 *
 *   npm run asins                 look up every book that has no ASIN
 *   npm run asins -- check        compare every saved ASIN with its book
 *   npm run asins -- file.csv     save ASINs from a CSV with "book" and "asin" columns
 *
 * A lookup only writes asins-review.csv. Check its links, fix any wrong ASIN in
 * the file, then save it with the second command.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const DIR = 'src/content/books';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const plain = (s = '') =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/['’.,!?]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const bare = (s) => plain(s).replace(/^(the|a|an) /, '');
const sameTitle = (title, other) => [title, title.split(':')[0]].map(bare).includes(bare(other));

export function validAsin(s = '') {
  if (/^B[A-Z0-9]{9}$/.test(s)) return true;
  if (!/^\d{9}[\dX]$/.test(s)) return false;
  return [...s].reduce((sum, c, i) => sum + (10 - i) * (c === 'X' ? 10 : +c), 0) % 11 === 0;
}

const SKIP = /abridged|large print|study|guide|notes|summary|workbook|audio|cassette|\bcd\b|kindle|ebook|electronic|library binding|graphic|box(ed)? set|screenplay/i;

// Old classics have hundreds of self-published reprints, so a known publisher comes first.
const KNOWN = /penguin|random house|vintage|knopf|doubleday|anchor|bantam|\bdell\b|ballantine|del rey|crown|convergent|waterbrook|multnomah|modern library|everyman|viking|putnam|berkley|\bace\b|\bdaw\b|\broc\b|signet|plume|dutton|riverhead|harper|morrow|avon|ecco|zondervan|thomas nelson|houghton|mariner|clarion|simon (& schuster|pulse|spotlight)|scribner|atria|pocket|gallery|washington square|saga|free press|macmillan|\btor\b|st\.? martin|picador|farrar|henry holt|square fish|flatiron|hachette|little,? brown|grand central|orbit|back bay|faithwords|scholastic|arthur a\. levine|norton|liveright|grove|bloomsbury|oxford|cambridge|dover|barnes|disney|\blucas|crossway|baker|revell|bethany|tyndale|navpress|moody|ivp|intervarsity|eerdmans|banner of truth|p ?& ?r|new growth|b ?& ?h|david c\.? cook|university/i;

// British printings are harder to buy in the US, so they come after American ones.
const BRITISH = /^(000|0099|0330|0340|0552|0571|0747|0748|0749|0753|0857|140[78]|1444|1447|1471|1473|1509|152[69]|178[0-9]|1800|1035)/;

/**
 * Best edition to link: right title, English, known publisher, American, paperback, newest.
 * `rivals` counts the other paperbacks from the last ten years, where the newest
 * may not be the one people buy.
 */
export function pickEdition(title, editions, thisYear = new Date().getFullYear()) {
  const fits = editions
    .filter((e) => {
      const extra = [e.subtitle, e.physical_format, e.edition_name].filter(Boolean).join(' ');
      const languages = (e.languages ?? []).map((l) => l.key);
      return sameTitle(title, e.title) && !SKIP.test(extra) && (!languages.length || languages.includes('/languages/eng'));
    })
    .map((e) => ({
      // ISBNs starting 0 or 1 are from English-language publishers.
      asin: (e.isbn_10 ?? []).find((i) => /^[01]/.test(i) && validAsin(i)),
      known: KNOWN.test((e.publishers ?? []).join(' ')),
      paper: /paper/i.test(e.physical_format ?? ''),
      year: Number(String(e.publish_date ?? '').match(/\d{4}/)?.[0] ?? 0),
      publisher: e.publishers?.[0] ?? '',
    }))
    .filter((e) => e.asin && e.year <= thisYear)
    .map((e) => ({ ...e, british: BRITISH.test(e.asin) }))
    .sort((a, b) => b.known - a.known || a.british - b.british || b.paper - a.paper || b.year - a.year);
  const [best] = fits;
  if (!best) return;
  const recent = fits.filter((e) => e.known && !e.british && e.paper && e.year >= thisYear - 10 && e.asin !== best.asin);
  return { ...best, rivals: new Set(recent.map((e) => e.asin)).size };
}

async function getJson(url) {
  for (let i = 1; i <= 4; i++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    if (res.status !== 429 && res.status < 500) throw new Error(`Open Library answered ${res.status}`);
    await sleep(3000 * i);
  }
  throw new Error('Open Library did not answer');
}

async function lookUp({ title, author }) {
  const surname = plain(author.split(' & ')[0]).split(' ').pop();
  const q = new URLSearchParams({ title: title.split(':')[0], author: surname, fields: 'key,title,author_name', limit: '5' });
  const { docs = [] } = await getJson(`https://openlibrary.org/search.json?${q}`);
  const works = docs.filter((d) => sameTitle(title, d.title) && (d.author_name ?? []).some((a) => plain(a).includes(surname)));
  for (const work of works.slice(0, 2)) {
    await sleep(500);
    const { entries = [] } = await getJson(`https://openlibrary.org${work.key}/editions.json?limit=500`);
    const hit = pickEdition(title, entries);
    if (hit) return hit;
  }
}

function readBook(file) {
  const front = readFileSync(`${DIR}/${file}`, 'utf8').split(/^---$/m)[1] ?? '';
  const get = (k) => front.match(new RegExp(`^${k}: *"?(.*?)"? *$`, 'm'))?.[1];
  return { id: file.slice(0, -3), title: get('title') ?? '', author: get('author') ?? '', asin: get('asin'), link: get('link') };
}

export function withAsin(src, asin) {
  const line = `asin: "${asin}"`;
  return src.replace(/^---\n([\s\S]*?\n)---(?=\n|$)/, (_, front) =>
    /^asin:/m.test(front) ? `---\n${front.replace(/^asin:.*$/m, line)}---` : `---\n${front}${line}\n---`,
  );
}

export function parseCsv(text) {
  const [head, ...rows] = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((line) =>
    [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map((m) => m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim()),
  );
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h.toLowerCase(), r[i] ?? ''])));
}

function save(path) {
  const books = readdirSync(DIR).filter((f) => f.endsWith('.md')).map(readBook);
  let saved = 0;
  for (const { book = '', asin: raw } of parseCsv(readFileSync(path, 'utf8'))) {
    if (!raw) continue;
    // Spreadsheets drop the leading zeros of an ISBN.
    const asin = raw.toUpperCase().replace(/-/g, '').padStart(10, '0');
    const match = books.find((b) => b.id === book) ?? books.find((b) => bare(b.title) === bare(book));
    if (!match || !validAsin(asin)) {
      console.log(`Skipped ${book}: ${match ? `${raw} is not a valid ASIN` : 'no such book'}`);
      continue;
    }
    const file = `${DIR}/${match.id}.md`;
    writeFileSync(file, withAsin(readFileSync(file, 'utf8'), asin));
    saved++;
  }
  console.log(`Saved ${saved} ASINs.`);
}

async function findAll() {
  const todo = readdirSync(DIR).filter((f) => f.endsWith('.md')).map(readBook).filter((b) => !b.asin && !b.link && b.author);
  const cell = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = [];
  let found = 0;
  for (const [i, b] of todo.entries()) {
    let hit;
    let problem = 'not found';
    try {
      hit = await lookUp(b);
    } catch (e) {
      problem = e.message;
    }
    if (hit) found++;
    console.log(`${i + 1}/${todo.length} ${b.title}: ${hit ? hit.asin : problem}`);
    const check = hit
      ? `https://www.amazon.com/dp/${hit.asin}`
      : `https://www.amazon.com/s?${new URLSearchParams({ k: `${b.title} ${b.author}`, i: 'stripbooks' })}`;
    rows.push([!hit ? 'missing' : !hit.known || hit.british || !hit.paper ? 'unsure' : hit.rivals ? 'several editions' : '', b.id, b.title, b.author, hit?.asin ?? '', hit ? `${hit.publisher} ${hit.year || ''}`.trim() : '', check].map(cell).join(','));
    // Rows that need a look go first.
    const sorted = [...rows].sort((x, y) => x.startsWith('""') - y.startsWith('""'));
    writeFileSync('asins-review.csv', ['look,book,title,author,asin,edition,check', ...sorted].join('\n') + '\n');
    await sleep(500);
  }
  console.log(`\nFound ${found} of ${todo.length}. Check asins-review.csv, then run: npm run asins -- asins-review.csv`);
}

async function check(path) {
  const books = readdirSync(DIR).filter((f) => f.endsWith('.md')).map(readBook);
  const list = path
    ? parseCsv(readFileSync(path, 'utf8')).map((r) => ({ ...books.find((b) => b.id === r.book), asin: r.asin }))
    : books.filter((b) => b.asin);
  const counts = {};
  for (const b of list) {
    let verdict = 'not listed';
    let found = '';
    if (b.asin.startsWith('B')) verdict = 'not a print book';
    else {
      try {
        const e = await getJson(`https://openlibrary.org/isbn/${b.asin}.json`);
        verdict = [e.title, e.full_title, `${e.title} ${e.subtitle ?? ''}`].some((t) => t && (sameTitle(b.title, t) || bare(t).includes(bare(b.title)))) ? 'ok' : 'DIFFERENT';
        found = [e.title, e.publishers?.[0], e.publish_date, e.physical_format, e.number_of_pages && `${e.number_of_pages} pages`].filter(Boolean).join(', ');
      } catch (e) {
        if (!e.message.includes('404')) verdict = e.message;
      }
      await sleep(500);
    }
    counts[verdict] = (counts[verdict] ?? 0) + 1;
    console.log([verdict, b.id, b.asin, found].join('|'));
  }
  console.log(counts);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, file] = process.argv.slice(2);
  await (command === 'check' ? check(file) : command ? save(command) : findAll());
}

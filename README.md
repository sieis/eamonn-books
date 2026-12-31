# Eamonn's Books

The source of truth for books I've read and want to read, and the website built from it.

## Add or update a book

**In the browser.** Go to `/admin/` on the site, sign in with GitHub, pick **New Book**, fill in the form and save. Netlify republishes the site.

**By hand.** Every book is one file in `src/content/books/`. Copy this into a new file named after the title, such as `the-road.md`:

```md
---
title: "The Road"
author: "Cormac McCarthy"
genre: "Fiction"
status: "read"
finished:
  - "2027-01-15"
favorite: true
moods:
  - "dark"
asin: "0307387895"
videos:
  - title: "My review"
    url: "https://youtu.be/XXXXXXXXXXX"
---

What I thought goes here.
```

Only `title`, `genre` and `status` are required.

| Field | What it does |
| --- | --- |
| `status` | `read`, `reading`, `want`, `paused` (started, not finished), `shelf` (I own it and haven't read it), or `someday` (only here because it's on the 100 list) |
| `genre` | Classic, Fiction, Fantasy, Sci-fi, Thriller, Faith, Nonfiction, Young readers |
| `finished` | `2026`, `2026-02` or `2026-02-15`. Add a line for each reread. A read book with no date goes under Earlier |
| `allTime` | Its place among my all-time favorites, `1` first. Shows on the Favorites page |
| `owned` | `true` puts it on the Shelf page |
| `moods` | Puts the book on the Pick one page: `page-turner`, `big-world`, `moving`, `short`, `dark`, `faith`, `practical`, `family` |
| `list100` | Its number on the 100 list |
| `blurb` | One line on what it's about |
| `cover` | Optional image. Without one, the site draws a cover |

All fields are defined in `src/content.config.ts`. A mistake in a book file stops the build, and the live site stays as it was.

## Amazon links

Each book uses the first of these it has:

1. `amazon`: a full affiliate link
2. `asin`: becomes a product link with the tag from `src/data/site.json`
3. Neither: an Amazon search for the title, with the same tag

Set `amazonTag` once in `src/data/site.json` (or Site settings in `/admin/`) and it applies everywhere.

### Fill in ASINs in bulk

A printed book's ASIN is its ISBN-10. `npm run asins` looks one up on Open Library for every book without an ASIN and writes `asins-review.csv`. It picks the newest paperback from a known publisher. Books with something in the `look` column (several recent editions, unsure or missing) come first. Click through those links, fix any wrong ASIN, then save them all with:

```sh
npm run asins -- asins-review.csv
```

`npm run asins -- check` compares every saved ASIN with its book. Any CSV with `book` (title or file name) and `asin` columns works.

## Notes on authors

What I think of an author lives in `src/data/authors.json` (or Notes on authors in `/admin/`). It shows on the Favorites page and on that author's books.

## Search engines

Book pages with no note and no video are marked `noindex` and left out of the sitemap. They switch on when a note or video is added.

## Sign-in for /admin/

Either option works:

- **Access token.** Create a GitHub fine-grained token for this repo with Contents set to read and write, then choose "Sign In Using Access Token".
- **GitHub button.** Create a GitHub OAuth app with the callback `https://api.netlify.com/auth/done`, then add its ID and secret to the Netlify project's OAuth settings.

## How the editor looks

Colors, fonts, tabs and filters for `/admin/` are in `public/admin/config.yml`. The drawn covers in its book list and the live preview come from `src/scripts/admin.ts`, which shares the cover design (`src/lib/cover.ts`) and styles (`src/styles/covers.css`) with the site.

## Artwork and type

The book’s file name and genre determine its cloth color, layout and woodcut. The twelve woodcuts share one four-column image in `public/art/plates.webp`. The cover styles select a square from that image and print it in the book’s foil color. The shelf, page headings and mood picker use the same artwork.

The homepage illustration has two sizes in `public/art/`. The small SVG textures there add grain to the paper and ink. Anton is self-hosted with its license in `public/fonts/`. Literata and Instrument Sans come from the existing Fontsource packages.

## Run it locally

```sh
npm install
npm run dev
```

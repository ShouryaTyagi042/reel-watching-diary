# Reel

A personal archive of everything watched, read, played and found worth
remembering: films, shows, books, games, articles, the lines worth keeping from
them, and the cinemas they were seen in. Standalone: the SQLite database is the
source of truth, and nothing overwrites it.

[docs/REDESIGN.md](docs/REDESIGN.md) explains how the product is organised and why.

The interesting part is the cinemas. An entry records *that* you were in a
cinema, not which one, but the photos you took there carry GPS. Upload one and
the venue is placed; a later photo within 250 m counts as the same cinema. A
venue arrives unnamed, as a fix on the earth, and you name it.

## Getting data in

**Add an entry** at `/add`: a film, show, book, game or article. Title is the
only required field. Pressing `n` anywhere opens it, and so does searching for
something that is not there yet.

**Add one by name** with facts resolved from Wikipedia and Wikidata rather than
typed from memory:

```bash
npx tsx scripts/add-film.ts "About Time" --dry-run
npx tsx scripts/add-film.ts "About Time" && npm run import
```

**Seed from an exported collection** (Markdown and CSV, as the source tool and similar
tools produce). This is additive: anything already in the diary is left exactly
as it is, edits included.

```
your-folder/
├── d/      An exported collection, if you have one to seed from
├── src/    Your artwork, headshots and screening photos
│   ├── Movies Thumbnails/
│   ├── Actors/
│   ├── Directors/
│   └── Movie Shots/
└── web/    This repository
```

```bash
npm run seed -- --export ../d --assets ../src
```

## Games

A second shelf at `/games` for video games played: status, hours, rating and
series. It is seeded from `../d/Video Games/video-games.json`, a snapshot of
the diary's Video Games database, by `npm run import` (additive, like films).

Covers live in `../src/Game Covers/<slug>.<ext>`. Drop your own there, or
fetch the box art from each game's Wikipedia article:

```bash
npm run covers:games && npm run import
```

Each game's developer and publisher come from its Wikipedia infobox, and every company has
a page at `/games/companies/<slug>` listing their games. For new games:

```bash
npm run companies:games && npm run import
```

Games and books both carry `genres` in their seed file. A genre has one page,
`/genres/<slug>`, whatever carries it. The old per-shelf addresses redirect there.

## Books

A third shelf at `/books` for books read: status, rating, author, summary and
reading notes. Authors are people like any other, at `/people/<slug>`. It is seeded
from `../d/Books/books.json`, a snapshot of the books in the Notion Books Diary,
by `npm run import` (additive, like films).

Covers live in `../src/Book Covers/<slug>.<ext>`. Drop your own there, or fetch
them. Each comes from the book's `coverUrl` in the seed if it has one, otherwise
from its `wikipediaPage`:

```bash
npm run covers:books && npm run import
```

## Articles

Articles read, at `/articles`: organised like the books, with no artwork. Each
title links to the piece itself, and the entry's own page holds the notes. Seeded
from `../d/Articles/articles.json` by `npm run import` (additive, like films).

## Editing

Signed in, every entry has **Edit** for all of its fields and **Update** for the
common ones: status, rating, date, hours played, page reached. The same dialog is
on every cover, so something can come off the watchlist without leaving it.

- Marking something finished dates it today unless you say otherwise. Clear the
  date if you do not remember it.
- **Watched again** records another viewing, with its own date, cinema and note.
  It appears in the diary and counts as a visit to that cinema.
- Lines can be added from any entry or from `/quotes`.
- Photos from a screening are uploaded on the film's page, and their GPS is what
  places the cinema.

Because the database is the source of truth, a saved edit is simply the record
now. Re-running the seed will not revert it.

| Key | Does |
|---|---|
| `Cmd+K` or `/` | Search everything |
| `n` | Add an entry (signed in) |
| Arrow keys | Move around a wall of covers |

---

**Requires Node 20+.**

## Setup

```bash
cd cinema-tracker/web
npm install
npm run setup          # migrate + import, in one step
npm run dev            # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run db:migrate` | Create/upgrade `data/diary.db` from `drizzle/*.sql` |
| `npm run import` / `npm run seed` | Seed from an exported collection. Additive; never overwrites |
| `npm run setup` | `db:migrate` then `import` |
| `npm run db:reset` | Delete the database and re-migrate (then run `import`) |
| `npm run verify` | Check the database, sign-in, route guards and colour contrast |
| `npm run check:privacy` | Ask a running server for every page as a stranger, and look for locations |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run db:generate` | Regenerate migrations after editing `src/db/schema.ts` |

The importer takes optional paths if your export lives elsewhere:

```bash
npm run import -- --export ../d --assets ../src
npm run import -- --json          # machine-readable report
```

---

## Database schema

SQLite via Drizzle ORM (`src/db/schema.ts`). Imported records
keep their source page id so re-importing updates rows rather than duplicating
them; entries added in the app get an `app_…` id and an `origin` of `"app"`.

| Table | Holds |
|---|---|
| `movies` | One row per entry, imported or added here. Keeps both the raw and the normalised form of anything stored oddly at source, plus `origin` so the importer knows which rows are its own. |
| `genres` + `movie_genres` | The Genres database and its relation |
| `actors` + `movie_actors` | The Casts database; `position` keeps billing order. `photo_match` / `photo_source` record which headshot was attached and how. |
| `directors` + `movie_directors` | The Director database, same headshot columns |
| `quotes` | Lines, each linked to the film, book, game or article it came from |
| `rewatches` | Every viewing after the first: date, cinema, note |
| `books`, `book_authors`, `authors` | The book shelf |
| `games`, `game_companies`, `companies` | The game shelf, with developers and publishers |
| `articles` | The article shelf |
| `movie_shots` | Each "Movie Shots" photo, with its EXIF timestamp, GPS and camera |
| `venues` | Cinemas, derived from photo GPS. `name` is yours to set. |
| `cinema_visits` | One row per record with `Theatre = Yes` |
| `import_issues` + `import_runs` | The import audit, shown on the **Data** page |

Where a source property has no clean relational equivalent, both forms are kept:

- **Rating** — `rating_raw` keeps `★★★½✰` exactly as written; `rating_value`
  is the score out of 10 derived from it (★ = 2, ½ = 1, ✰ = 0). Unrated stays
  `NULL`, never `0`.
- **Cover** — the source tool stores either a file path or a URL in one property, so
  `cover_raw` keeps the original cell, `cover_kind` says which it was, and
  `poster_path` / `poster_url` hold the resolved image.
- **Title** — `title_raw` preserves the string exactly as the source tool stored it,
  including any trailing whitespace; `title` is the trimmed display form used
  for search, sorting and slugs.

---

## How an imported collection maps to the schema

**Movies and TV Shows** (39 records)

| the source tool property | Type | Column(s) |
|---|---|---|
| Title | Title | `title_raw` (verbatim), `title`, `slug` |
| Year | Number | `year` — the *release* year |
| Format | Select | `format` — "Movie" / "TV Show" |
| Status | Select | `status` — "Watched" / "Watching" / "To Watch" |
| Rating | Text (stars) | `rating_raw`, `rating_value` |
| Series Name | Text | `series_name` |
| Theatre | Checkbox | `watched_in_theatre`, and a row in `cinema_visits` |
| Created time | Created time | `created_time` (ISO) |
| Cover | File or URL | `cover_raw`, `cover_kind`, `poster_path`, `poster_url` |
| Movie Shots | Files | `movie_shots` rows, one per file, with EXIF |
| Genres | Relation | `movie_genres` |
| Cast | Relation | `movie_actors` |
| Director | Relation | `movie_directors` |
| Movie Quotes | Relation | `quotes.movie_id` |

**Genres** — `Name` → `genres.name`. The the source tool rollups (`Total Movies`,
`Summary`) are kept in `notion_total_movies` / `notion_summary` for reference;
the UI counts live rows instead, so the numbers stay right if the data changes.
`Display Total Movies`, `To Watch`, `Watched` and `Watching` are the same
rollups re-formatted by the source tool and are not stored separately — the identical
information is available from `Summary` and from the live counts.

**Casts** → `actors`. **Director** → `directors`. Both relation columns in
those CSVs are the inverse of the movie relations, already captured by the join
tables. **Quotes** → `quotes` (`Quote`, `Said by`, `Favorite`, `Created time`).

### A note on dates

Seeded records carry only the date their entry was created, which is when it was
written down rather than when it was watched. `movies.watched_on` (and
`finished_on` on the shelves) holds the real day when it is known. The interface
says "Logged" when it is not, and the diary folds a day of bulk cataloguing into
one line rather than showing forty films in an evening.

## Thumbnail matching

`src/Movies Thumbnails` and the covers inside the the source tool export turned out to be
the **same files**, so the mapping is established by MD5 rather than by guessing
at filenames:

| Strategy | Count | What it means |
|---|---|---|
| `content-hash` | 36 | A curated thumbnail is byte-identical to that record's cover. Exact. |
| `export-cover` | 1 | No identical curated copy; the export's own cover file was used. |
| `slug` | 0 | Filename match — only accepted on a strong, unambiguous match. |
| remote URL only | 2 | The the source tool cover is an https URL and no local file matches. |

Generic download filenames (`images.jpg`, `download_(1).jpeg`, …) are excluded
from filename matching entirely — they carry no information about which film
they belong to, and a wrong poster is worse than no poster. Anything that cannot
be matched confidently is reported instead of guessed at.

### Headshots

Actor and director headshots from `src/Actors ` and `src/Directors` are matched
by name slug, then by a single near-miss within an edit distance of 2 — those
folders contain hand-typed filenames with the occasional typo. A fuzzy match is
only taken when exactly one candidate is close enough, and it is always
reported so it can be checked rather than trusted silently.

Every supplied headshot ends up in one of three states — **exact** (filename
slug equals the person's name slug), **fuzzy** (a single near-miss, reported
so it can be checked), or **unmatched** (nobody by that name is in the export;
reported, never attached to the wrong face).

`npm run verify` asserts that every file in those folders is either attached to
somebody or reported as unmatched, so a headshot can never go missing quietly.

People appear on **/people** (by role, the most often met first), on
**/people/[slug]** with everything they directed, appeared in or wrote and who
they turn up alongside, and in the cast on every film page.

---

## Cinemas

**Nothing in the data carries a cinema name.** An entry records only *that* it
was watched in a cinema — that is the whole of the cinema data.

What it *does* have is photos. The images attached as "Movie Shots" during
theatre visits carry GPS EXIF, and that is the only evidence in the export that
tells one cinema from another. So the importer:

1. reads GPS + capture time from every Movie Shot,
2. clusters the shots belonging to `Theatre = Yes` records — anything within
   250 m is the same venue (`src/lib/geo.ts`),
3. creates one `venues` row per cluster, labelled by its coordinates,
4. creates one `cinema_visits` row per theatre-flagged record, dated from the
   photo when there is one and from Created time when there isn't.

Venues are created **without names**, because there are none to import. You can
name one on its cinema page; the name is stored on the venue row and the
importer never overwrites it on subsequent runs.

Records with `Theatre = Yes` but no geotagged photo are still counted as visits
and grouped under **"Somewhere else"** rather than being attached to a
guessed venue.

---

## Data-quality issues found

Run `npm run import`, or open the **Data** page in the app, for the live list
against your own export. The importer classifies and reports each of these
rather than resolving them silently:

| Finding | How it is handled |
|---|---|
| Cover is a remote URL with no local asset | The the source tool URL is stored and rendered. Nothing is downloaded. |
| No byte-identical curated thumbnail | The export's own cover file is used. |
| Thumbnail matching no record | Left unassigned and reported. No movie is invented for it. |
| Geotagged photos on a record not marked as watched in a cinema | **The recorded value wins.** No cinema visit is created; the conflict is reported instead. |
| `Theatre = Yes` but no geotagged photo | Counted as a visit; venue left unknown rather than guessed. |
| Trailing whitespace in a title | Preserved in `title_raw`, trimmed for display. |
| Genres with zero movies | Imported and kept; hidden from the dashboard breakdown. |
| People in the Casts database with no film linked | Imported as-is, shown under "No film attached" on /people. |
| Headshot filename typo | Attached as a near-miss and reported for checking. |
| Headshot matching nobody | Left unassigned and reported. |
| Duplicate titles / missing page files | Kept distinct by record id; reported. |

Nothing is deleted, merged, re-dated or re-rated.

---

## Architecture

```
src/
├── app/            Pages (Next.js App Router) and the write routes under api/
├── components/     Shell (search, logging), Card/Cover, Detail, Diary, forms
├── db/             Schema and connections
└── lib/
    ├── kinds.ts      The one shape everything shares (`Item`) and each kind's words
    ├── items.ts      Reads the whole archive into `Item`s; the diary; cinema visits
    ├── queries.ts    Single entries, people, companies, cinemas, lines
    ├── library.ts    Filtering and sorting from a query string
    ├── watchlist.ts  What could come next, in series order
    ├── search.ts     The search behind Cmd+K
    ├── entry.ts      Creating and editing films and shows (shared with the scripts)
    ├── shelf.ts      Creating and editing books, games and articles
    └── mutations.ts  Every write the app makes
```

Pages never touch SQL: `items.ts` and `queries.ts` own every read and
`mutations.ts` every write. Every mutating route is wrapped in `withAdmin`, and
`npm run check:routes` fails if one is not.

Positions never leave the server for a visitor. An unnamed cinema's address
contains its coordinates, so visitors are not shown that it exists.

### Rendering

Everything renders on demand (`dynamic = "force-dynamic"` in the root layout), so
a change shows immediately without a rebuild. There is deliberately no root
`loading.tsx`: a root Suspense boundary would swallow the 404 status on unknown
addresses.

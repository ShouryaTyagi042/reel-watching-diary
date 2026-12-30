# Reel: how it is organised, and why

## What was wrong (the audit)

Most serious first.

1. **Nothing but films could be added or edited in the app.** Books, games and
   articles came only from a seed file. No entry of any kind could be deleted.
2. **Coming off the watchlist never recorded when a film was watched.** The entry
   kept the day it was saved, so the diary was wrong in the most common case.
3. **"Diary" was a dashboard.** There was no chronological view anywhere.
4. **Rewatches could not be recorded**, nor could a line be added.
5. **No search across the archive.** Each list had its own, or none.
6. **Ten equal links across the top**, in no order, too tight at laptop width.
7. **Nine pages were one template.** A game, a book and a genre looked alike.
8. **Titles hid until hover**, so a wall could not be read, least of all on a phone.
9. **9 to 11px monospaced capitals** carried real information.
10. **Square and wide posters were cropped** through their titles.
11. Authors, genres and people had separate pages per shelf for the same thing.

## How it is organised now

| Place | Answers |
|---|---|
| Home | What just happened, what is under way, what is next |
| Diary | What happened, and when: a timeline and a calendar |
| Library | Everything, to search and filter |
| Watchlist, Cinemas, Books, Articles, Games | One activity, in its own shape |
| People, Genres, Lines | Ways across all of it |

Every page can reach search and logging. Everything that names something links to it.

## Design rules

- **Artwork is the colour.** Neutrals are near-black. Each entry's page, and the
  top of home, is lit by its own cover (`CoverLight`).
- **Coral means yours:** a rating, where you are, the main action. Never decoration.
- **Three voices.** Bricolage names things, Geist runs the interface, and
  Newsreader is only ever somebody's words: a line, a note, a summary.
- **Nothing under 12px, no capitals for labels, no monospace** except for records.
- **Artwork is never cropped through its title.** Art of the wrong shape is shown
  whole over a blur of itself. Missing art becomes a plain printed cover.
- **Say only what is known.** "Logged" and "watched" are different claims.
- Motion answers something you did. Nothing animates because you scrolled.

## Data decisions

Migration `0016_journal.sql` only adds columns, one table and indexes. No row is
rewritten.

- `Item` (in `src/lib/kinds.ts`) is a view over the separate tables, not a new
  table. Each kind keeps its own columns and words; only status is unified.
- The whole archive is read into memory per request. It takes milliseconds for
  hundreds of entries and would want revisiting past about ten thousand.
- The first viewing is the entry itself; `rewatches` holds only later ones, so
  no existing record had to move.

## Left out on purpose

Social features, streaks and goals, maps for visitors, and automatic lookups that
would send titles to another service from the app.

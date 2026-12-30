/**
 * Database schema.
 *
 * This database is the source of truth for the diary. Records can be created in
 * the app or seeded from an exported collection; once here they are equal, and
 * nothing overwrites them.
 *
 * Every property has a home here. Where a property has no exact
 * relational equivalent (star-string ratings, "Cover" which is either a file or
 * a URL, multi-file "Movie Shots"), the raw original value is preserved
 * alongside the normalised one so nothing from the export is lost.
 */
import { sql, relations } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  real,
  primaryKey,
  index,
  uniqueIndex,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";

/* ------------------------------------------------------------------ movies */
/** Movies and TV Shows. */
export const movies = sqliteTable(
  "movies",
  {
    /** Stable record id. Seeded records keep the id from their source file. */
    id: text("id").primaryKey(),
    /** Title exactly as first recorded, including any trailing whitespace. */
    titleRaw: text("title_raw").notNull(),
    /** Trimmed title used for display and search. */
    title: text("title").notNull(),
    /** URL-safe identifier derived from `title`. */
    slug: text("slug").notNull(),

    /** Release year, not the watch year. */
    year: integer("year"),
    /** "Format" select: "Movie" | "TV Show". */
    format: text("format"),
    /** "Status" select: "Watched" | "Watching" | "To Watch". */
    status: text("status"),
    /** "Series Name" (text), e.g. "James Bond - Daniel Craig". */
    seriesName: text("series_name"),

    /** "Rating" as written: "★★★½✰" from the export (verbatim), "7/10" when set in the app. */
    ratingRaw: text("rating_raw"),
    /** Score out of 10 in whole steps (export stars doubled: ★=2, ½=1). NULL when unrated. */
    ratingValue: real("rating_value"),

    /** "Theatre" checkbox — Yes means this was watched in a cinema. */
    watchedInTheatre: integer("watched_in_theatre", { mode: "boolean" })
      .notNull()
      .default(false),

    /** "Created time" — the diary entry date (ISO 8601). */
    createdTime: text("created_time"),
    /** When the entry was last edited in the app (ISO 8601), NULL if never. */
    updatedAt: text("updated_at"),
    /**
     * The day it was watched (YYYY-MM-DD), when that is known. NULL means only
     * the logging date is, and the UI says "Logged" rather than "Watched".
     */
    watchedOn: text("watched_on"),
    /** What the owner thought, in the small Markdown subset `Notes` renders. */
    notes: text("notes"),

    /** "Cover" cell verbatim (either a relative export path or an https URL). */
    coverRaw: text("cover_raw"),
    /** "local" when the export shipped a file, "external" for a remote URL, NULL when absent. */
    coverKind: text("cover_kind"),
    /** Web path under /public for the poster copied out of the export. */
    posterPath: text("poster_path"),
    /** Remote cover URL when the export only referenced one. */
    posterUrl: text("poster_url"),
    /** Which strategy matched the poster: "content-hash" | "export-cover" | "slug" | NULL. */
    posterMatch: text("poster_match"),
    /** Original filename of the matched asset, for traceability. */
    posterSource: text("poster_source"),

    /**
     * Where this record was first seeded from, if it was.
     * NULL for entries created in the app. Informational only: the database is
     * the source of truth and nothing re-reads this.
     */
    sourcePath: text("source_path"),
  },
  (t) => [
    uniqueIndex("movies_slug_idx").on(t.slug),
    index("movies_status_idx").on(t.status),
    index("movies_created_idx").on(t.createdTime),
  ],
);

/* ------------------------------------------------------------------ genres */
/** Genres. */
export const genres = sqliteTable(
  "genres",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    /** rollup "Total Movies" as exported. Kept for reference; the UI counts live rows. */
    sourceTotalMovies: integer("source_total_movies"),
    /** formula "Summary", e.g. "To watch: 1 | Watching: 0 | Watched: 10". */
    sourceSummary: text("source_summary"),
  },
  (t) => [uniqueIndex("genres_slug_idx").on(t.slug)],
);

export const movieGenres = sqliteTable(
  "movie_genres",
  {
    movieId: text("movie_id").notNull().references(() => movies.id, { onDelete: "cascade" }),
    genreId: text("genre_id").notNull().references(() => genres.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.movieId, t.genreId] }),
    index("movie_genres_genre_idx").on(t.genreId),
  ],
);

/* ------------------------------------------------------------------ people */
/** Casts. */
export const actors = sqliteTable(
  "actors",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    /** Headshot copied from `src/Actors`, when one exists for this name. */
    photoPath: text("photo_path"),
    /** How the headshot was matched: "exact" (name slug) or "fuzzy" (near-miss filename). */
    photoMatch: text("photo_match"),
    /** Original filename of the matched headshot, for traceability. */
    photoSource: text("photo_source"),
  },
  (t) => [uniqueIndex("actors_slug_idx").on(t.slug)],
);

export const movieActors = sqliteTable(
  "movie_actors",
  {
    movieId: text("movie_id").notNull().references(() => movies.id, { onDelete: "cascade" }),
    actorId: text("actor_id").notNull().references(() => actors.id, { onDelete: "cascade" }),
    /** Billing order as listed in the "Cast" relation. */
    position: integer("position").notNull().default(0),
    /**
     * The character this actor played in this entry.
     *
     * It belongs on the relationship rather than on the actor: the same person
     * plays someone different in every film. NULL when the character is not
     * known, which is honest and common for minor credits.
     */
    role: text("role"),
  },
  (t) => [
    primaryKey({ columns: [t.movieId, t.actorId] }),
    index("movie_actors_actor_idx").on(t.actorId),
  ],
);

/** Director. */
export const directors = sqliteTable(
  "directors",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    photoPath: text("photo_path"),
    photoMatch: text("photo_match"),
    photoSource: text("photo_source"),
  },
  (t) => [uniqueIndex("directors_slug_idx").on(t.slug)],
);

export const movieDirectors = sqliteTable(
  "movie_directors",
  {
    movieId: text("movie_id").notNull().references(() => movies.id, { onDelete: "cascade" }),
    directorId: text("director_id").notNull().references(() => directors.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.movieId, t.directorId] }),
    index("movie_directors_director_idx").on(t.directorId),
  ],
);

/* ------------------------------------------------------------------ quotes */
/**
 * Lines worth keeping. Each comes from at most one work, so exactly one of
 * movieId, bookId, gameId and articleId is set, or none when the source is not
 * in the archive.
 */
export const quotes = sqliteTable(
  "quotes",
  {
    id: text("id").primaryKey(),
    text: text("text").notNull(),
    /** "Said by" — the character who says the line. */
    saidBy: text("said_by"),
    /** "Favorite" checkbox. */
    favorite: integer("favorite", { mode: "boolean" }).notNull().default(false),
    createdTime: text("created_time"),
    movieId: text("movie_id").references(() => movies.id, { onDelete: "cascade" }),
    bookId: text("book_id").references((): AnySQLiteColumn => books.id, { onDelete: "cascade" }),
    gameId: text("game_id").references((): AnySQLiteColumn => games.id, { onDelete: "cascade" }),
    articleId: text("article_id").references((): AnySQLiteColumn => articles.id, { onDelete: "cascade" }),
    /** Why it was kept. */
    note: text("note"),
  },
  (t) => [index("quotes_movie_idx").on(t.movieId)],
);

/* ------------------------------------------------------------------ venues */
/**
 * Cinemas.
 *
 * The export records only a `Theatre` yes/no checkbox — it has no cinema
 * names. Distinct venues are therefore derived from the GPS EXIF embedded in the
 * "Movie Shots" photos taken during theatre visits: shots within ~250 m of each
 * other are treated as the same venue.
 *
 * `name` is deliberately NULL on import — no cinema name exists in the source
 * data and inventing one would be fabrication. The user can name a venue in the
 * app; the importer never overwrites a name that has been set.
 */
export const venues = sqliteTable(
  "venues",
  {
    id: text("id").primaryKey(),
    /** User-supplied cinema name. NULL until named — never populated by the importer. */
    name: text("name"),
    /** Fallback display label, e.g. "Cinema at 51.5074, -0.1278". */
    label: text("label").notNull(),
    slug: text("slug").notNull(),
    /** Cluster centroid, averaged over the venue's geotagged shots. */
    lat: real("lat"),
    lng: real("lng"),
    /** How the venue was identified. Currently always "photo-gps". */
    source: text("source").notNull().default("photo-gps"),
    notes: text("notes"),
  },
  (t) => [uniqueIndex("venues_slug_idx").on(t.slug)],
);

/**
 * One row per cinema outing: a movie whose `Theatre` checkbox is Yes.
 *
 * `venueId` is NULL when the visit has no geotagged photo to place it — the
 * visit is still real and still counted, the venue is simply unknown.
 */
export const cinemaVisits = sqliteTable(
  "cinema_visits",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id").notNull().references(() => movies.id, { onDelete: "cascade" }),
    venueId: text("venue_id").references(() => venues.id, { onDelete: "set null" }),
    /** Photo capture time when available, otherwise the "Created time". */
    visitedAt: text("visited_at"),
    /** "photo-exif" when dated from a shot, "record-date" otherwise. */
    visitedAtSource: text("visited_at_source"),
  },
  (t) => [
    uniqueIndex("cinema_visits_movie_idx").on(t.movieId),
    index("cinema_visits_venue_idx").on(t.venueId),
  ],
);

/* --------------------------------------------------------------- rewatches */
/**
 * Every viewing after the first.
 *
 * The first is the entry itself (`movies.watched_on` and its cinema visit), so
 * it is not repeated here. A rewatch can have its own cinema, which counts as a
 * visit there like any other.
 */
export const rewatches = sqliteTable(
  "rewatches",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id").notNull().references(() => movies.id, { onDelete: "cascade" }),
    /** YYYY-MM-DD. */
    watchedOn: text("watched_on").notNull(),
    inCinema: integer("in_cinema", { mode: "boolean" }).notNull().default(false),
    venueId: text("venue_id").references(() => venues.id, { onDelete: "set null" }),
    note: text("note"),
    createdTime: text("created_time").notNull(),
  },
  (t) => [
    index("rewatches_movie_idx").on(t.movieId),
    index("rewatches_venue_idx").on(t.venueId),
  ],
);

/* ------------------------------------------------------------- movie shots */
/** "Movie Shots" files — photos taken by the user, one row per file. */
export const movieShots = sqliteTable(
  "movie_shots",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id").notNull().references(() => movies.id, { onDelete: "cascade" }),
    /** Web path under /public for the copied image. */
    path: text("path").notNull(),
    /** Original filename inside the export. */
    sourceName: text("source_name").notNull(),
    /** EXIF DateTimeOriginal (ISO 8601). */
    capturedAt: text("captured_at"),
    lat: real("lat"),
    lng: real("lng"),
    cameraMake: text("camera_make"),
    cameraModel: text("camera_model"),
    venueId: text("venue_id").references(() => venues.id, { onDelete: "set null" }),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("movie_shots_movie_idx").on(t.movieId)],
);

/* ------------------------------------------------------------ import audit */
/**
 * Findings recorded by the importer: unmatched thumbnails, missing posters,
 * malformed rows, source inconsistencies. Surfaced in the app's Data Health page
 * so nothing is silently dropped.
 */
export const importIssues = sqliteTable("import_issues", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runAt: text("run_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  /** "error" | "warning" | "info" */
  severity: text("severity").notNull(),
  /** Machine-readable grouping, e.g. "poster-missing", "theatre-flag-conflict". */
  kind: text("kind").notNull(),
  subject: text("subject"),
  detail: text("detail").notNull(),
});

/** Counters from the most recent import run, for the Data Health page. */
export const importRuns = sqliteTable("import_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runAt: text("run_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  stats: text("stats").notNull(), // JSON blob
});

/* --------------------------------------------------------------- relations */
export const moviesRelations = relations(movies, ({ many, one }) => ({
  genres: many(movieGenres),
  actors: many(movieActors),
  directors: many(movieDirectors),
  quotes: many(quotes),
  shots: many(movieShots),
  visit: one(cinemaVisits),
}));

export const genresRelations = relations(genres, ({ many }) => ({ movies: many(movieGenres) }));
export const actorsRelations = relations(actors, ({ many }) => ({ movies: many(movieActors) }));
export const directorsRelations = relations(directors, ({ many }) => ({ movies: many(movieDirectors) }));

export const movieGenresRelations = relations(movieGenres, ({ one }) => ({
  movie: one(movies, { fields: [movieGenres.movieId], references: [movies.id] }),
  genre: one(genres, { fields: [movieGenres.genreId], references: [genres.id] }),
}));

export const movieActorsRelations = relations(movieActors, ({ one }) => ({
  movie: one(movies, { fields: [movieActors.movieId], references: [movies.id] }),
  actor: one(actors, { fields: [movieActors.actorId], references: [actors.id] }),
}));

export const movieDirectorsRelations = relations(movieDirectors, ({ one }) => ({
  movie: one(movies, { fields: [movieDirectors.movieId], references: [movies.id] }),
  director: one(directors, { fields: [movieDirectors.directorId], references: [directors.id] }),
}));

export const quotesRelations = relations(quotes, ({ one }) => ({
  movie: one(movies, { fields: [quotes.movieId], references: [movies.id] }),
}));

export const venuesRelations = relations(venues, ({ many }) => ({
  visits: many(cinemaVisits),
  shots: many(movieShots),
}));

export const cinemaVisitsRelations = relations(cinemaVisits, ({ one }) => ({
  movie: one(movies, { fields: [cinemaVisits.movieId], references: [movies.id] }),
  venue: one(venues, { fields: [cinemaVisits.venueId], references: [venues.id] }),
}));

export const movieShotsRelations = relations(movieShots, ({ one }) => ({
  movie: one(movies, { fields: [movieShots.movieId], references: [movies.id] }),
  venue: one(venues, { fields: [movieShots.venueId], references: [venues.id] }),
}));

/* ------------------------------------------------------------------- games */
/**
 * Video games played. Seeded from the Video Games database of the user's
 * diary (snapshot at `../d/Video Games/video-games.json`), and like everything
 * else here the database is the source of truth once a row exists.
 */
export const games = sqliteTable(
  "games",
  {
    /** Source page id, or `app_…` for a game created in the app. */
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    /** Release year. */
    year: integer("year"),
    /** "To Play" | "Playing" | "Completed" | "Abandoned", or NULL for a game with no end to reach. */
    status: text("status"),
    /** Franchise, e.g. "God of War". */
    series: text("series"),
    /** Comma-joined, e.g. "Action-Adventure, Hack and Slash". */
    genres: text("genres"),
    /** Rating as written, e.g. "★★★★✰". */
    ratingRaw: text("rating_raw"),
    /** Score out of 10 (stars doubled), NULL when unrated. */
    ratingValue: real("rating_value"),
    /** Hours played. */
    hours: real("hours"),
    /** Date finished (YYYY-MM-DD). */
    finishedOn: text("finished_on"),
    summary: text("summary"),
    /** What it was played on, e.g. "PlayStation 5". */
    platform: text("platform"),
    /** What the owner thought, in the small Markdown subset `Notes` renders. */
    notes: text("notes"),
    /** When the entry was last edited in the app (ISO 8601), NULL if never. */
    updatedAt: text("updated_at"),
    /** When the entry was added to the diary. */
    createdTime: text("created_time"),
    /** Web path under /public for the cover art. */
    coverPath: text("cover_path"),
    /** Original filename of the cover, for traceability. */
    coverSource: text("cover_source"),
    /** Where the row was seeded from, if it was. */
    sourceUrl: text("source_url"),
  },
  (t) => [
    uniqueIndex("games_slug_idx").on(t.slug),
    index("games_status_idx").on(t.status),
  ],
);

/** Game studios and publishers, e.g. "Naughty Dog", "Rockstar Games". */
export const companies = sqliteTable(
  "companies",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
  },
  (t) => [uniqueIndex("companies_slug_idx").on(t.slug)],
);

/**
 * Who made or released a game. `role` is "developer" or "publisher"; a company
 * can hold both on one game (Rockstar Games on Red Dead Redemption 2).
 */
export const gameCompanies = sqliteTable(
  "game_companies",
  {
    gameId: text("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
    companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.gameId, t.companyId, t.role] }),
    index("game_companies_company_idx").on(t.companyId),
  ],
);

/* ------------------------------------------------------------------- books */
/**
 * Books read. Seeded from the Books Diary in Notion (snapshot at
 * `../d/Books/books.json`); the database is the source of truth once a row exists.
 */
export const books = sqliteTable(
  "books",
  {
    /** Source page id. */
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    /** Year first published. */
    year: integer("year"),
    /** "To Read" | "Reading" | "Finished", or NULL when not recorded. */
    status: text("status"),
    /** Comma-joined, e.g. "Fiction, Thriller". */
    genres: text("genres"),
    /** Rating as written, e.g. "★★★★✰". */
    ratingRaw: text("rating_raw"),
    /** Score out of 10 (stars doubled), NULL when unrated. */
    ratingValue: real("rating_value"),
    /** Date finished (YYYY-MM-DD). */
    finishedOn: text("finished_on"),
    summary: text("summary"),
    /** Reading notes, in the small Markdown subset `Notes` renders. */
    notes: text("notes"),
    /** Where the reader is, and how long the book is. Either may be unknown. */
    currentPage: integer("current_page"),
    pageCount: integer("page_count"),
    /** When the entry was last edited in the app (ISO 8601), NULL if never. */
    updatedAt: text("updated_at"),
    /** When the entry was added to the diary. */
    createdTime: text("created_time"),
    /** Web path under /public for the cover art. */
    coverPath: text("cover_path"),
    /** Original filename of the cover, for traceability. */
    coverSource: text("cover_source"),
    /** Where the row was seeded from, if it was. */
    sourceUrl: text("source_url"),
  },
  (t) => [
    uniqueIndex("books_slug_idx").on(t.slug),
    index("books_status_idx").on(t.status),
  ],
);

export const authors = sqliteTable(
  "authors",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
  },
  (t) => [uniqueIndex("authors_slug_idx").on(t.slug)],
);

export const bookAuthors = sqliteTable(
  "book_authors",
  {
    bookId: text("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
    authorId: text("author_id").notNull().references(() => authors.id, { onDelete: "cascade" }),
    /** Order on the cover. */
    position: integer("position").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.bookId, t.authorId] }),
    index("book_authors_author_idx").on(t.authorId),
  ],
);

/* ---------------------------------------------------------------- articles */
/**
 * Articles read. Seeded from the Books Diary in Notion (snapshot at
 * `../d/Articles/articles.json`), and organised like the books, but a title
 * links out to the piece itself and there is no artwork.
 */
export const articles = sqliteTable(
  "articles",
  {
    /** Source page id. */
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    /** Where to read it (http or https), NULL when the link is not known. */
    url: text("url"),
    /** Publication, e.g. "velvet noise". */
    site: text("site"),
    /** Comma-joined, like the genres. */
    authors: text("authors"),
    /** Date published (YYYY-MM-DD). */
    publishedOn: text("published_on"),
    /** "To Read" | "Reading" | "Finished", or NULL when not recorded. */
    status: text("status"),
    /** Comma-joined, e.g. "Psychology, Relationships". */
    genres: text("genres"),
    ratingRaw: text("rating_raw"),
    /** Score out of 10, NULL when unrated. */
    ratingValue: real("rating_value"),
    summary: text("summary"),
    /** Reading notes, in the small Markdown subset `Notes` renders. */
    notes: text("notes"),
    /** Date finished (YYYY-MM-DD). */
    finishedOn: text("finished_on"),
    /** When the entry was last edited in the app (ISO 8601), NULL if never. */
    updatedAt: text("updated_at"),
    /** When the entry was added to the diary. */
    createdTime: text("created_time"),
    /** Where the row was seeded from, if it was. */
    sourceUrl: text("source_url"),
  },
  (t) => [uniqueIndex("articles_slug_idx").on(t.slug)],
);

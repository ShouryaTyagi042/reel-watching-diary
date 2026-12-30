-- Watch dates apart from logging dates, rewatches, notes on everything, reading
-- progress, and lines from any kind of work. Additive only: no column is
-- dropped or rewritten, so the previous version of the app still runs on it.
ALTER TABLE `movies` ADD `watched_on` text;--> statement-breakpoint
ALTER TABLE `movies` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `games` ADD `platform` text;--> statement-breakpoint
ALTER TABLE `games` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `games` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `books` ADD `current_page` integer;--> statement-breakpoint
ALTER TABLE `books` ADD `page_count` integer;--> statement-breakpoint
ALTER TABLE `books` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `articles` ADD `finished_on` text;--> statement-breakpoint
ALTER TABLE `articles` ADD `updated_at` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `book_id` text REFERENCES `books`(`id`) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE `quotes` ADD `game_id` text REFERENCES `games`(`id`) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE `quotes` ADD `article_id` text REFERENCES `articles`(`id`) ON DELETE cascade;--> statement-breakpoint
ALTER TABLE `quotes` ADD `note` text;--> statement-breakpoint
CREATE TABLE `rewatches` (
	`id` text PRIMARY KEY NOT NULL,
	`movie_id` text NOT NULL,
	`watched_on` text NOT NULL,
	`in_cinema` integer DEFAULT false NOT NULL,
	`venue_id` text,
	`note` text,
	`created_time` text NOT NULL,
	FOREIGN KEY (`movie_id`) REFERENCES `movies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`venue_id`) REFERENCES `venues`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `rewatches_movie_idx` ON `rewatches` (`movie_id`);--> statement-breakpoint
CREATE INDEX `rewatches_venue_idx` ON `rewatches` (`venue_id`);--> statement-breakpoint
-- The join tables were only indexed from the film's side, so every person and
-- genre page scanned them whole.
CREATE INDEX `movie_genres_genre_idx` ON `movie_genres` (`genre_id`);--> statement-breakpoint
CREATE INDEX `movie_actors_actor_idx` ON `movie_actors` (`actor_id`);--> statement-breakpoint
CREATE INDEX `movie_directors_director_idx` ON `movie_directors` (`director_id`);

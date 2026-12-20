-- Video games played: a second shelf beside the films, seeded from the diary's
-- Video Games database.
CREATE TABLE `games` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`slug` text NOT NULL,
	`year` integer,
	`status` text,
	`series` text,
	`rating_raw` text,
	`rating_value` real,
	`hours` real,
	`finished_on` text,
	`summary` text,
	`created_time` text,
	`cover_path` text,
	`cover_source` text,
	`source_url` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `games_slug_idx` ON `games` (`slug`);
--> statement-breakpoint
CREATE INDEX `games_status_idx` ON `games` (`status`);

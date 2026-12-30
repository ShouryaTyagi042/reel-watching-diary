-- Articles read: links out to pieces on the web, organised like the books.
CREATE TABLE `articles` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`slug` text NOT NULL,
	`url` text,
	`site` text,
	`authors` text,
	`published_on` text,
	`status` text,
	`genres` text,
	`rating_raw` text,
	`rating_value` real,
	`summary` text,
	`notes` text,
	`created_time` text,
	`source_url` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `articles_slug_idx` ON `articles` (`slug`);

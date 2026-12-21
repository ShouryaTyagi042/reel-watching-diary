-- Who published each game. A game can have more than one (Fall Guys moved from
-- Devolver Digital to Epic Games), so it is a join table, as with directors.
CREATE TABLE `publishers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `publishers_slug_idx` ON `publishers` (`slug`);
--> statement-breakpoint
CREATE TABLE `game_publishers` (
	`game_id` text NOT NULL,
	`publisher_id` text NOT NULL,
	PRIMARY KEY(`game_id`, `publisher_id`),
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`publisher_id`) REFERENCES `publishers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `game_publishers_publisher_idx` ON `game_publishers` (`publisher_id`);

-- Publishers become companies, joined to games with a role, so developers can
-- sit beside them and a studio that both made and released a game (Rockstar
-- Games) has one page rather than two. Existing publisher links carry over.
CREATE TABLE `companies` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `companies_slug_idx` ON `companies` (`slug`);
--> statement-breakpoint
CREATE TABLE `game_companies` (
	`game_id` text NOT NULL,
	`company_id` text NOT NULL,
	`role` text NOT NULL,
	PRIMARY KEY(`game_id`, `company_id`, `role`),
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `game_companies_company_idx` ON `game_companies` (`company_id`);
--> statement-breakpoint
INSERT INTO `companies` (`id`, `name`, `slug`) SELECT `id`, `name`, `slug` FROM `publishers`;
--> statement-breakpoint
INSERT INTO `game_companies` (`game_id`, `company_id`, `role`)
  SELECT `game_id`, `publisher_id`, 'publisher' FROM `game_publishers`;
--> statement-breakpoint
DROP TABLE `game_publishers`;
--> statement-breakpoint
DROP TABLE `publishers`;

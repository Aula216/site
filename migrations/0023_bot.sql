CREATE TABLE `bot` (
	`id` integer PRIMARY KEY NOT NULL,
	`token_hash` text,
	`phone` text,
	`staff_group` text,
	`public_group` text,
	`last_seen_at` integer,
	CONSTRAINT "bot_one_row_check" CHECK("bot"."id" = 1)
);
--> statement-breakpoint
-- The key of the bot that already runs. A key is random and long, so its hash says nothing about it.
INSERT INTO `bot` (`id`, `token_hash`) VALUES (1, '326db242a5617178f0841e8e04bdb5f09aa798574097a816b45c857fe7449bf1');

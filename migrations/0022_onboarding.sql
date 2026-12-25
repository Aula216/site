CREATE TABLE `onboarding` (
	`user_id` text PRIMARY KEY NOT NULL,
	`welcomed_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`steps_hidden_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);

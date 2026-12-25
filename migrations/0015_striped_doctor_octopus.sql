CREATE TABLE `team_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`line` text,
	`since_year` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);

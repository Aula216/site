CREATE TABLE `events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`actor_id` text,
	`kind` text NOT NULL,
	`subject_id` text NOT NULL,
	`detail` text,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `events_subject_idx` ON `events` (`subject_id`,`id`);--> statement-breakpoint
ALTER TABLE `user` ADD `suspended_at` integer;--> statement-breakpoint
UPDATE `user` SET `suspended_at` = cast(unixepoch('subsec') * 1000 as integer), `role` = 'user' WHERE `role` = 'suspended';--> statement-breakpoint
UPDATE `user` SET `email` = lower(trim(`email`)) WHERE `email` <> lower(trim(`email`));

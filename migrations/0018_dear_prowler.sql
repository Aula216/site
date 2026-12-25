CREATE TABLE `stock_check_marks` (
	`check_id` text NOT NULL,
	`copy_id` text NOT NULL,
	`result` text NOT NULL,
	`at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`marked_by` text NOT NULL,
	PRIMARY KEY(`check_id`, `copy_id`),
	FOREIGN KEY (`check_id`) REFERENCES `stock_checks`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`copy_id`) REFERENCES `copies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`marked_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "stock_check_marks_result_check" CHECK("stock_check_marks"."result" IN ('seen', 'missing'))
);
--> statement-breakpoint
CREATE INDEX `stock_check_marks_copy_idx` ON `stock_check_marks` (`copy_id`);--> statement-breakpoint
CREATE TABLE `stock_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`started_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`started_by` text NOT NULL,
	`closed_at` integer,
	`closed_by` text,
	FOREIGN KEY (`started_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`closed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);

CREATE TABLE `follow_ups` (
	`id` text PRIMARY KEY NOT NULL,
	`loan_id` text NOT NULL,
	`author_id` text NOT NULL,
	`at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`channel` text NOT NULL,
	`note` text NOT NULL,
	`next_day` integer,
	FOREIGN KEY (`loan_id`) REFERENCES `loans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "follow_ups_channel_check" CHECK("follow_ups"."channel" IN ('whatsapp', 'call', 'email', 'in_person'))
);
--> statement-breakpoint
CREATE INDEX `follow_ups_loan_idx` ON `follow_ups` (`loan_id`,`at`);--> statement-breakpoint
CREATE TABLE `reminders` (
	`loan_id` text NOT NULL,
	`due_at` integer NOT NULL,
	`kind` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`sent_at` integer,
	PRIMARY KEY(`loan_id`, `due_at`, `kind`),
	FOREIGN KEY (`loan_id`) REFERENCES `loans`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "reminders_kind_check" CHECK("reminders"."kind" IN ('due_soon', 'overdue', 'overdue_week'))
);
--> statement-breakpoint
CREATE INDEX `reminders_unsent_idx` ON `reminders` (`loan_id`) WHERE "reminders"."sent_at" IS NULL;--> statement-breakpoint
ALTER TABLE `loans` ADD `renewed_at` integer;--> statement-breakpoint
ALTER TABLE `loans` ADD `followed_by` text REFERENCES user(id) ON DELETE set null;--> statement-breakpoint
CREATE INDEX `loans_followed_idx` ON `loans` (`followed_by`);
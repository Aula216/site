CREATE TABLE `loans` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`book_id` text NOT NULL,
	`copy_id` text NOT NULL,
	`request_id` text,
	`lent_by` text NOT NULL,
	`lent_at` integer NOT NULL,
	`due_at` integer NOT NULL,
	`outcome` text,
	`ended_by` text,
	`ended_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`request_id`) REFERENCES `requests`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`lent_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`ended_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`book_id`,`copy_id`) REFERENCES `copies`(`book_id`,`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "loans_outcome_check" CHECK("loans"."outcome" IS NULL OR "loans"."outcome" IN ('returned', 'lost', 'written_off')),
	CONSTRAINT "loans_ended_check" CHECK(("loans"."outcome" IS NULL) = ("loans"."ended_at" IS NULL) AND ("loans"."outcome" IS NULL) = ("loans"."ended_by" IS NULL))
);
--> statement-breakpoint
CREATE INDEX `loans_user_idx` ON `loans` (`user_id`,`lent_at`);--> statement-breakpoint
CREATE INDEX `loans_book_idx` ON `loans` (`book_id`,`copy_id`);--> statement-breakpoint
CREATE INDEX `loans_copy_idx` ON `loans` (`copy_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `loans_request_idx` ON `loans` (`request_id`);--> statement-breakpoint
CREATE INDEX `loans_due_idx` ON `loans` (`due_at`,`id`) WHERE "loans"."outcome" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `loans_open_copy_idx` ON `loans` (`copy_id`) WHERE "loans"."outcome" IS NULL;--> statement-breakpoint
CREATE TABLE `requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`book_id` text NOT NULL,
	`copy_id` text,
	`status` text DEFAULT 'waiting' NOT NULL,
	`note` text,
	`requested_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`decided_by` text,
	`decided_at` integer,
	`held_until` integer,
	`refusal_reason` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`decided_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`book_id`,`copy_id`) REFERENCES `copies`(`book_id`,`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "requests_status_check" CHECK("requests"."status" IN ('waiting', 'set_aside', 'collected', 'refused', 'expired')),
	CONSTRAINT "requests_refusal_check" CHECK("requests"."status" <> 'refused' OR length(trim(coalesce("requests"."refusal_reason", ''))) > 0),
	CONSTRAINT "requests_held_check" CHECK("requests"."status" <> 'set_aside' OR ("requests"."copy_id" IS NOT NULL AND "requests"."held_until" IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX `requests_user_idx` ON `requests` (`user_id`,`requested_at`);--> statement-breakpoint
CREATE INDEX `requests_book_idx` ON `requests` (`book_id`,`copy_id`);--> statement-breakpoint
CREATE INDEX `requests_queue_idx` ON `requests` (`requested_at`,`id`) WHERE "requests"."status" = 'waiting';--> statement-breakpoint
CREATE UNIQUE INDEX `requests_open_idx` ON `requests` (`book_id`,`user_id`) WHERE "requests"."status" IN ('waiting', 'set_aside');--> statement-breakpoint
CREATE UNIQUE INDEX `requests_held_copy_idx` ON `requests` (`copy_id`) WHERE "requests"."status" = 'set_aside';--> statement-breakpoint
ALTER TABLE `books` ADD `archived_at` integer;
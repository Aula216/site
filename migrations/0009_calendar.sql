CREATE TABLE `attendance` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`arrived_at` integer NOT NULL,
	`expected_until` integer NOT NULL,
	`left_at` integer,
	`ending` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "attendance_ending_check" CHECK(("attendance"."left_at" IS NULL) = ("attendance"."ending" IS NULL) AND ("attendance"."ending" IS NULL OR "attendance"."ending" IN ('marked', 'unmarked', 'corrected'))),
	CONSTRAINT "attendance_expected_check" CHECK("attendance"."arrived_at" < "attendance"."expected_until"),
	CONSTRAINT "attendance_left_check" CHECK("attendance"."left_at" IS NULL OR "attendance"."arrived_at" <= "attendance"."left_at")
);
--> statement-breakpoint
CREATE INDEX `attendance_arrived_idx` ON `attendance` (`arrived_at`);--> statement-breakpoint
CREATE INDEX `attendance_user_idx` ON `attendance` (`user_id`,`arrived_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `attendance_present_idx` ON `attendance` (`user_id`) WHERE "attendance"."left_at" IS NULL;--> statement-breakpoint
CREATE TABLE `closures` (
	`id` text PRIMARY KEY NOT NULL,
	`from_day` integer NOT NULL,
	`until_day` integer NOT NULL,
	`reason` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	CONSTRAINT "closures_days_check" CHECK("closures"."from_day" <= "closures"."until_day")
);
--> statement-breakpoint
CREATE INDEX `closures_until_idx` ON `closures` (`until_day`);--> statement-breakpoint
CREATE TABLE `shift_changes` (
	`slot_id` text NOT NULL,
	`day` integer NOT NULL,
	`user_id` text,
	PRIMARY KEY(`slot_id`, `day`),
	FOREIGN KEY (`slot_id`) REFERENCES `weekly_slots`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `shift_changes_day_idx` ON `shift_changes` (`day`);--> statement-breakpoint
CREATE INDEX `shift_changes_user_idx` ON `shift_changes` (`user_id`);--> statement-breakpoint
CREATE TABLE `weekly_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`weekday` integer NOT NULL,
	`starts_at` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`user_id` text,
	`from_day` integer NOT NULL,
	`until_day` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "weekly_slots_weekday_check" CHECK("weekly_slots"."weekday" BETWEEN 0 AND 6),
	CONSTRAINT "weekly_slots_hours_check" CHECK("weekly_slots"."starts_at" >= 0 AND "weekly_slots"."starts_at" < "weekly_slots"."ends_at" AND "weekly_slots"."ends_at" <= 1440)
);
--> statement-breakpoint
CREATE INDEX `weekly_slots_user_idx` ON `weekly_slots` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `weekly_slots_person_idx` ON `weekly_slots` (`weekday`,`starts_at`,`ends_at`,`user_id`) WHERE "weekly_slots"."until_day" IS NULL;--> statement-breakpoint
-- Its rows moved to `requests` and `loans` in 0008.
DROP TABLE `borrow_requests`;

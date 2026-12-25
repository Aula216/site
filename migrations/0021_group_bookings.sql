CREATE TABLE `group_bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`day` integer NOT NULL,
	`starts_at` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`people` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`cancelled_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "group_bookings_hours_check" CHECK("group_bookings"."starts_at" >= 0 AND "group_bookings"."ends_at" <= 1440 AND "group_bookings"."ends_at" - "group_bookings"."starts_at" BETWEEN 1 AND 60),
	CONSTRAINT "group_bookings_people_check" CHECK("group_bookings"."people" BETWEEN 2 AND 8)
);
--> statement-breakpoint
CREATE INDEX `group_bookings_day_idx` ON `group_bookings` (`day`);--> statement-breakpoint
CREATE INDEX `group_bookings_user_idx` ON `group_bookings` (`user_id`,`day`);
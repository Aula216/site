CREATE TABLE `terms` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`from_day` integer NOT NULL,
	`until_day` integer NOT NULL,
	CONSTRAINT "terms_days_check" CHECK("terms"."from_day" <= "terms"."until_day")
);
--> statement-breakpoint
CREATE INDEX `terms_until_idx` ON `terms` (`until_day`);
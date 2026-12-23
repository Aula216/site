CREATE TABLE `loan_rules` (
	`id` integer PRIMARY KEY NOT NULL,
	`loan_days` integer NOT NULL,
	`hold_days` integer NOT NULL,
	`renewable` integer NOT NULL,
	CONSTRAINT "loan_rules_one_row_check" CHECK("loan_rules"."id" = 1),
	CONSTRAINT "loan_rules_loan_days_check" CHECK("loan_rules"."loan_days" BETWEEN 0 AND 60),
	CONSTRAINT "loan_rules_hold_days_check" CHECK("loan_rules"."hold_days" BETWEEN 1 AND 14)
);
--> statement-breakpoint
-- The rules in force until now.
INSERT INTO `loan_rules` (`id`, `loan_days`, `hold_days`, `renewable`) VALUES (1, 14, 2, 1);

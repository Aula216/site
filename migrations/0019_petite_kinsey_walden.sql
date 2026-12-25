ALTER TABLE `books` ADD `merged_into` text REFERENCES books(id) ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `books_merged_idx` ON `books` (`merged_into`);
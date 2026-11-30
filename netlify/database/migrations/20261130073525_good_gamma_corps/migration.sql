CREATE TABLE "episode_revisions" (
	"id" serial PRIMARY KEY,
	"entry_id" integer NOT NULL,
	"novel_id" integer NOT NULL,
	"episode_number" integer,
	"title" text NOT NULL,
	"author_name" text,
	"word_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"content_hash" text NOT NULL,
	"content_snapshot" text NOT NULL,
	"recorded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "read_logs" (
	"id" serial PRIMARY KEY,
	"novel_id" integer NOT NULL,
	"entry_id" integer NOT NULL,
	"episode_number" integer,
	"user_id" text NOT NULL,
	"email" text,
	"reader_name" text NOT NULL,
	"viewed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reader_pledges" (
	"id" serial PRIMARY KEY,
	"user_id" text NOT NULL UNIQUE,
	"email" text,
	"approved_name" text,
	"pledge_version" text DEFAULT 'v1' NOT NULL,
	"agreed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "content_hash" text;--> statement-breakpoint
ALTER TABLE "episode_revisions" ADD CONSTRAINT "episode_revisions_entry_id_entries_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "entries"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "episode_revisions" ADD CONSTRAINT "episode_revisions_novel_id_novels_id_fkey" FOREIGN KEY ("novel_id") REFERENCES "novels"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "read_logs" ADD CONSTRAINT "read_logs_novel_id_novels_id_fkey" FOREIGN KEY ("novel_id") REFERENCES "novels"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "read_logs" ADD CONSTRAINT "read_logs_entry_id_entries_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "entries"("id") ON DELETE CASCADE;
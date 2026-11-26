CREATE TABLE "novels" (
	"id" serial PRIMARY KEY,
	"slug" text NOT NULL UNIQUE,
	"title" text NOT NULL,
	"synopsis" text DEFAULT '' NOT NULL,
	"genre" text,
	"cover_blob_key" text,
	"visibility" text DEFAULT 'unlisted' NOT NULL,
	"status" text DEFAULT 'ongoing' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "novel_id" integer;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "author_note" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "word_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_novel_id_novels_id_fkey" FOREIGN KEY ("novel_id") REFERENCES "novels"("id") ON DELETE CASCADE;
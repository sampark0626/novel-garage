CREATE TABLE "study_progress" (
	"id" serial PRIMARY KEY,
	"user_id" text NOT NULL,
	"subject" text NOT NULL,
	"progress_json" text DEFAULT '{}' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "study_progress_user_subject_idx" ON "study_progress" ("user_id","subject");
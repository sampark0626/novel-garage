import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const novels = pgTable("novels", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  authorName: text("author_name"),
  synopsis: text("synopsis").notNull().default(""),
  genre: text("genre"),
  coverBlobKey: text("cover_blob_key"),
  coverStylePrompt: text("cover_style_prompt"),
  visibility: text("visibility").notNull().default("unlisted"),
  status: text("status").notNull().default("ongoing"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const entries = pgTable("entries", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(),
  novelId: integer("novel_id").references(() => novels.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  content: text("content").notNull().default(""),
  series: text("series"),
  episode: integer("episode"),
  authorNote: text("author_note"),
  wordCount: integer("word_count").notNull().default(0),
  bookTitle: text("book_title"),
  bookAuthor: text("book_author"),
  coverBlobKey: text("cover_blob_key"),
  contentHash: text("content_hash"),
  tags: text("tags")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const images = pgTable("images", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id")
    .notNull()
    .references(() => entries.id, { onDelete: "cascade" }),
  blobKey: text("blob_key").notNull(),
  caption: text("caption"),
  place: text("place"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const episodeRevisions = pgTable("episode_revisions", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id")
    .notNull()
    .references(() => entries.id, { onDelete: "cascade" }),
  novelId: integer("novel_id")
    .notNull()
    .references(() => novels.id, { onDelete: "cascade" }),
  episodeNumber: integer("episode_number"),
  title: text("title").notNull(),
  authorName: text("author_name"),
  wordCount: integer("word_count").notNull().default(0),
  status: text("status").notNull().default("draft"),
  contentHash: text("content_hash").notNull(),
  contentSnapshot: text("content_snapshot").notNull(),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const readerPledges = pgTable("reader_pledges", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  email: text("email"),
  approvedName: text("approved_name"),
  pledgeVersion: text("pledge_version").notNull().default("v1"),
  agreedAt: timestamp("agreed_at").notNull().defaultNow(),
});

export const readLogs = pgTable("read_logs", {
  id: serial("id").primaryKey(),
  novelId: integer("novel_id")
    .notNull()
    .references(() => novels.id, { onDelete: "cascade" }),
  entryId: integer("entry_id")
    .notNull()
    .references(() => entries.id, { onDelete: "cascade" }),
  episodeNumber: integer("episode_number"),
  userId: text("user_id").notNull(),
  email: text("email"),
  readerName: text("reader_name").notNull(),
  viewedAt: timestamp("viewed_at").notNull().defaultNow(),
});

export const studyProgress = pgTable(
  "study_progress",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    subject: text("subject").notNull(),
    progressJson: text("progress_json").notNull().default("{}"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("study_progress_user_subject_idx").on(
      table.userId,
      table.subject
    ),
  ]
);

export type Novel = typeof novels.$inferSelect;
export type NewNovel = typeof novels.$inferInsert;
export type Entry = typeof entries.$inferSelect;
export type NewEntry = typeof entries.$inferInsert;
export type ImageRecord = typeof images.$inferSelect;
export type NewImageRecord = typeof images.$inferInsert;
export type EpisodeRevision = typeof episodeRevisions.$inferSelect;
export type NewEpisodeRevision = typeof episodeRevisions.$inferInsert;
export type ReaderPledge = typeof readerPledges.$inferSelect;
export type ReadLog = typeof readLogs.$inferSelect;
export type StudyProgressRecord = typeof studyProgress.$inferSelect;

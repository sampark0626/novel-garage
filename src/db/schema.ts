import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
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

export type Novel = typeof novels.$inferSelect;
export type NewNovel = typeof novels.$inferInsert;
export type Entry = typeof entries.$inferSelect;
export type NewEntry = typeof entries.$inferInsert;
export type ImageRecord = typeof images.$inferSelect;
export type NewImageRecord = typeof images.$inferInsert;

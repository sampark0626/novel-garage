import { createHash } from "node:crypto";
import type { User } from "@netlify/identity";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { entries, episodeRevisions, novels, type Entry } from "@/db/schema";

export function computeEpisodeHash(params: {
  novelId: number;
  episode: number | null;
  title: string;
  authorName: string | null;
  content: string;
  recordedAtIso: string;
}): string {
  const payload = JSON.stringify({
    novelId: params.novelId,
    episode: params.episode,
    title: params.title,
    authorName: params.authorName ?? "",
    content: params.content,
    recordedAt: params.recordedAtIso,
  });
  return createHash("sha256").update(payload, "utf8").digest("hex");
}

export async function recordEpisodeSnapshot(entry: Entry): Promise<Entry> {
  if (entry.category !== "novel" || entry.novelId === null) {
    return entry;
  }

  const db = getDb();
  const [parentNovel] = await db
    .select({ authorName: novels.authorName })
    .from(novels)
    .where(eq(novels.id, entry.novelId))
    .limit(1);

  const authorName = parentNovel?.authorName ?? null;
  const now = new Date();
  const contentHash = computeEpisodeHash({
    novelId: entry.novelId,
    episode: entry.episode,
    title: entry.title,
    authorName,
    content: entry.content,
    recordedAtIso: now.toISOString(),
  });

  const [updated] = await db
    .update(entries)
    .set({ contentHash })
    .where(eq(entries.id, entry.id))
    .returning();

  await db.insert(episodeRevisions).values({
    entryId: entry.id,
    novelId: entry.novelId,
    episodeNumber: entry.episode,
    title: entry.title,
    authorName,
    wordCount: entry.wordCount,
    status: entry.status,
    contentHash,
    contentSnapshot: entry.content,
    recordedAt: now,
  });

  return updated ?? { ...entry, contentHash };
}

function readMetaString(
  obj: Record<string, unknown> | undefined,
  key: string
): string | null {
  const val = obj?.[key];
  return typeof val === "string" && val.trim() ? val.trim() : null;
}

export function extractIdentityDisplayName(user: User | null): string {
  if (!user) return "작가 (로컬 미리보기)";
  return (
    readMetaString(user.appMetadata, "approved_name") ??
    readMetaString(user.userMetadata, "real_name") ??
    (typeof user.name === "string" && user.name.trim() ? user.name.trim() : null) ??
    readMetaString(user.userMetadata, "full_name") ??
    user.email ??
    "승인된 독자"
  );
}

import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries, episodeRevisions, novels } from "@/db/schema";
import { computeEpisodeHash } from "@/lib/ip-proof";
import { requireRole } from "@/lib/server-auth";

export async function GET(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const novelIdRaw = searchParams.get("novelId");
  const novelId = Number(novelIdRaw);

  if (!Number.isInteger(novelId) || novelId <= 0) {
    return NextResponse.json(
      { error: "유효한 novelId 파라미터가 필요합니다." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const [novel] = await db
      .select()
      .from(novels)
      .where(eq(novels.id, novelId))
      .limit(1);

    if (!novel) {
      return NextResponse.json(
        { error: "작품을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const [episodeRows, revisionRows] = await Promise.all([
      db
        .select()
        .from(entries)
        .where(eq(entries.novelId, novel.id))
        .orderBy(asc(entries.episode), asc(entries.createdAt)),
      db
        .select()
        .from(episodeRevisions)
        .where(eq(episodeRevisions.novelId, novel.id))
        .orderBy(asc(episodeRevisions.recordedAt)),
    ]);

    const exportedAt = new Date().toISOString();
    const payload = {
      schema: "novel-garage-copyright-proof-v1",
      exportedAt,
      work: {
        novelId: novel.id,
        slug: novel.slug,
        title: novel.title,
        authorName: novel.authorName,
        genre: novel.genre,
        synopsis: novel.synopsis,
        createdAt: novel.createdAt,
        updatedAt: novel.updatedAt,
      },
      episodes: episodeRows.map((ep) => ({
        entryId: ep.id,
        episode: ep.episode,
        title: ep.title,
        status: ep.status,
        wordCount: ep.wordCount,
        createdAt: ep.createdAt,
        updatedAt: ep.updatedAt,
        sha256:
          ep.contentHash ??
          computeEpisodeHash({
            novelId: novel.id,
            episode: ep.episode,
            title: ep.title,
            authorName: novel.authorName,
            content: ep.content,
            recordedAtIso: new Date(ep.updatedAt).toISOString(),
          }),
        content: ep.content,
        authorNote: ep.authorNote,
      })),
      revisions: revisionRows.map((rev) => ({
        revisionId: rev.id,
        entryId: rev.entryId,
        episodeNumber: rev.episodeNumber,
        title: rev.title,
        authorName: rev.authorName,
        status: rev.status,
        wordCount: rev.wordCount,
        sha256: rev.contentHash,
        recordedAt: rev.recordedAt,
        contentSnapshot: rev.contentSnapshot,
      })),
    };

    const jsonBody = JSON.stringify(payload, null, 2);
    const manifestSha256 = createHash("sha256")
      .update(jsonBody, "utf8")
      .digest("hex");

    const finalDocument = JSON.stringify(
      {
        manifestSha256,
        ...payload,
      },
      null,
      2
    );

    const safeSlug = novel.slug.replace(/[^a-zA-Z0-9_-]/g, "_");
    return new Response(finalDocument, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="copyright-proof-${safeSlug}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/ip/certificate failed:", error);
    return NextResponse.json(
      { error: "저작권 증빙 파일 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}

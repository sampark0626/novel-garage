import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries, images, novels } from "@/db/schema";
import { getImageStore } from "@/lib/blobs";
import { recordEpisodeSnapshot } from "@/lib/ip-proof";
import { requireRole } from "@/lib/server-auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: idRaw } = await context.params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: "유효하지 않은 기록 ID입니다." },
      { status: 400 }
    );
  }

  const auth = await requireRole("reader");
  if (!auth.ok) return auth.response;

  try {
    const db = getDb();
    const [entry] = await db
      .select()
      .from(entries)
      .where(eq(entries.id, id))
      .limit(1);

    if (!entry) {
      return NextResponse.json(
        { error: "기록을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    if (
      !auth.isAuthor &&
      (entry.category !== "novel" || entry.status !== "published")
    ) {
      return NextResponse.json(
        { error: "작가만 볼 수 있는 기록입니다." },
        { status: 403 }
      );
    }

    const entryImages = await db
      .select()
      .from(images)
      .where(eq(images.entryId, entry.id))
      .orderBy(asc(images.createdAt));

    return NextResponse.json({ entry: { ...entry, images: entryImages } });
  } catch (error) {
    console.error("GET /api/entries/[id] failed:", error);
    return NextResponse.json(
      { error: "기록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  const { id: idRaw } = await context.params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: "유효하지 않은 기록 ID입니다." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      content?: string;
      authorNote?: string | null;
      episode?: number | null;
      bookTitle?: string | null;
      bookAuthor?: string | null;
      coverBlobKey?: string | null;
      tags?: string[];
      status?: string;
    };

    const updates: {
      title?: string;
      content?: string;
      wordCount?: number;
      authorNote?: string | null;
      episode?: number | null;
      bookTitle?: string | null;
      bookAuthor?: string | null;
      coverBlobKey?: string | null;
      tags?: string[];
      status?: string;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (typeof body.title === "string") {
      if (!body.title.trim()) {
        return NextResponse.json(
          { error: "제목은 비워 둘 수 없습니다." },
          { status: 400 }
        );
      }
      updates.title = body.title.trim();
    }
    if (typeof body.content === "string") {
      updates.content = body.content;
      updates.wordCount = body.content.trim().length;
    }
    if (body.authorNote !== undefined) {
      updates.authorNote = body.authorNote?.trim()
        ? body.authorNote.trim()
        : null;
    }
    if (body.episode !== undefined) {
      updates.episode = body.episode;
    }
    if (body.bookTitle !== undefined) {
      updates.bookTitle = body.bookTitle?.trim() ? body.bookTitle.trim() : null;
    }
    if (body.bookAuthor !== undefined) {
      updates.bookAuthor = body.bookAuthor?.trim()
        ? body.bookAuthor.trim()
        : null;
    }
    if (body.coverBlobKey !== undefined) {
      updates.coverBlobKey = body.coverBlobKey;
    }
    if (Array.isArray(body.tags)) {
      updates.tags = body.tags;
    }
    if (body.status === "published" || body.status === "draft") {
      updates.status = body.status;
    }

    const db = getDb();
    const [updated] = await db
      .update(entries)
      .set(updates)
      .where(eq(entries.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "기록을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const shouldRecordSnapshot =
      updated.category === "novel" &&
      updated.novelId !== null &&
      (typeof body.title === "string" ||
        typeof body.content === "string" ||
        body.status === "published" ||
        body.status === "draft");

    const finalUpdated = shouldRecordSnapshot
      ? await recordEpisodeSnapshot(updated)
      : updated;

    if (finalUpdated.novelId !== null) {
      await db
        .update(novels)
        .set({ updatedAt: new Date() })
        .where(eq(novels.id, finalUpdated.novelId));
    }

    const entryImages = await db
      .select()
      .from(images)
      .where(eq(images.entryId, finalUpdated.id))
      .orderBy(asc(images.createdAt));

    return NextResponse.json({
      entry: { ...finalUpdated, images: entryImages },
    });
  } catch (error) {
    console.error("PATCH /api/entries/[id] failed:", error);
    return NextResponse.json(
      { error: "기록 수정에 실패했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  const { id: idRaw } = await context.params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: "유효하지 않은 기록 ID입니다." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const attachedImages = await db
      .select()
      .from(images)
      .where(eq(images.entryId, id));

    const [deleted] = await db
      .delete(entries)
      .where(eq(entries.id, id))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "기록을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    if (attachedImages.length > 0) {
      try {
        const store = getImageStore();
        await Promise.allSettled(
          attachedImages.map((img) => store.delete(img.blobKey))
        );
      } catch {
        // Best-effort blob cleanup
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/entries/[id] failed:", error);
    return NextResponse.json(
      { error: "기록 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}

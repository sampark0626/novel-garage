import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { novels } from "@/db/schema";
import { requireRole } from "@/lib/server-auth";

const ALLOWED_VISIBILITIES = new Set(["private", "unlisted", "public"]);
const ALLOWED_STATUSES = new Set(["ongoing", "completed", "hiatus"]);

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
      { error: "유효하지 않은 작품 ID입니다." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      authorName?: string | null;
      synopsis?: string;
      genre?: string | null;
      status?: string;
      visibility?: string;
      coverBlobKey?: string | null;
      coverStylePrompt?: string | null;
    };

    const updates: {
      title?: string;
      authorName?: string | null;
      synopsis?: string;
      genre?: string | null;
      status?: string;
      visibility?: string;
      coverBlobKey?: string | null;
      coverStylePrompt?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (typeof body.title === "string") {
      if (!body.title.trim()) {
        return NextResponse.json(
          { error: "작품 제목은 비워 둘 수 없습니다." },
          { status: 400 }
        );
      }
      updates.title = body.title.trim();
    }
    if (body.authorName !== undefined) {
      updates.authorName = body.authorName?.trim()
        ? body.authorName.trim()
        : null;
    }
    if (typeof body.synopsis === "string") {
      updates.synopsis = body.synopsis.trim();
    }
    if (body.genre !== undefined) {
      updates.genre = body.genre?.trim() ? body.genre.trim() : null;
    }
    if (body.status && ALLOWED_STATUSES.has(body.status)) {
      updates.status = body.status;
    }
    if (body.visibility && ALLOWED_VISIBILITIES.has(body.visibility)) {
      updates.visibility = body.visibility;
    }
    if (body.coverBlobKey !== undefined) {
      updates.coverBlobKey = body.coverBlobKey;
    }
    if (body.coverStylePrompt !== undefined) {
      updates.coverStylePrompt = body.coverStylePrompt?.trim()
        ? body.coverStylePrompt.trim()
        : null;
    }

    const db = getDb();
    const [updated] = await db
      .update(novels)
      .set(updates)
      .where(eq(novels.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "작품을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ novel: updated });
  } catch (error) {
    console.error("PATCH /api/novels/[id] failed:", error);
    return NextResponse.json(
      { error: "작품 수정에 실패했습니다." },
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
      { error: "유효하지 않은 작품 ID입니다." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(novels)
      .where(eq(novels.id, id))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "작품을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/novels/[id] failed:", error);
    return NextResponse.json(
      { error: "작품 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}

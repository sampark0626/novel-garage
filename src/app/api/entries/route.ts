import { and, asc, desc, eq, inArray, max, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries, images, novels } from "@/db/schema";
import { isValidCategory } from "@/lib/categories";
import { recordEpisodeSnapshot } from "@/lib/ip-proof";
import { requireRole } from "@/lib/server-auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const novelIdParam = searchParams.get("novelId");
  const scope = searchParams.get("scope");

  if (category && !isValidCategory(category) && category !== "memo") {
    return NextResponse.json(
      { error: "유효하지 않은 카테고리입니다." },
      { status: 400 }
    );
  }

  const requiresAuthor =
    scope === "garage" ||
    (category !== null && category !== "novel") ||
    (category === null && novelIdParam === null);

  const auth = await requireRole(requiresAuthor ? "author" : "reader");
  if (!auth.ok) return auth.response;

  let novelId: number | null = null;
  if (novelIdParam !== null) {
    const parsed = Number(novelIdParam);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return NextResponse.json(
        { error: "유효하지 않은 novelId입니다." },
        { status: 400 }
      );
    }
    novelId = parsed;
  }

  try {
    const db = getDb();
    const conditions = [];
    if (scope === "garage") {
      conditions.push(ne(entries.category, "novel"));
    }
    if (category === "idea" || category === "memo") {
      conditions.push(inArray(entries.category, ["idea", "memo"]));
    } else if (category) {
      conditions.push(eq(entries.category, category));
    }
    if (novelId !== null) {
      conditions.push(eq(entries.novelId, novelId));
    }
    if (!auth.isAuthor) {
      conditions.push(eq(entries.category, "novel"));
      conditions.push(eq(entries.status, "published"));
    }

    const whereClause =
      conditions.length === 0
        ? undefined
        : conditions.length === 1
          ? conditions[0]
          : and(...conditions);

    const rows =
      novelId !== null
        ? await db
            .select()
            .from(entries)
            .where(whereClause)
            .orderBy(asc(entries.episode), asc(entries.createdAt))
        : whereClause
          ? await db
              .select()
              .from(entries)
              .where(whereClause)
              .orderBy(desc(entries.updatedAt), desc(entries.createdAt))
          : await db
              .select()
              .from(entries)
              .orderBy(desc(entries.updatedAt), desc(entries.createdAt));

    if (rows.length === 0) {
      return NextResponse.json({ entries: [] });
    }

    const entryIds = rows.map((r) => r.id);
    const imageRows = await db
      .select()
      .from(images)
      .where(inArray(images.entryId, entryIds))
      .orderBy(asc(images.createdAt));

    const imagesByEntry = new Map<number, typeof imageRows>();
    for (const img of imageRows) {
      const list = imagesByEntry.get(img.entryId) ?? [];
      list.push(img);
      imagesByEntry.set(img.entryId, list);
    }

    const enriched = rows.map((row) => ({
      ...row,
      images: imagesByEntry.get(row.id) ?? [],
    }));

    return NextResponse.json({ entries: enriched });
  } catch (error) {
    console.error("GET /api/entries failed:", error);
    return NextResponse.json(
      { error: "기록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      category?: string;
      novelId?: number | null;
      title?: string;
      content?: string;
      series?: string | null;
      episode?: number | null;
      authorNote?: string | null;
      bookTitle?: string | null;
      bookAuthor?: string | null;
      coverBlobKey?: string | null;
      tags?: string[];
      status?: string;
    };

    if (!body.category || !isValidCategory(body.category)) {
      return NextResponse.json(
        { error: "올바른 카테고리를 선택해 주세요." },
        { status: 400 }
      );
    }

    if (!body.title || !body.title.trim()) {
      return NextResponse.json(
        { error: "제목을 입력해 주세요." },
        { status: 400 }
      );
    }

    const db = getDb();
    const content = body.content ?? "";
    const wordCount = content.trim().length;
    const novelId =
      typeof body.novelId === "number" &&
      Number.isInteger(body.novelId) &&
      body.novelId > 0
        ? body.novelId
        : null;

    let episode = body.episode ?? null;
    if (body.category === "novel" && novelId !== null && episode === null) {
      const [row] = await db
        .select({ maxEp: max(entries.episode) })
        .from(entries)
        .where(eq(entries.novelId, novelId));
      episode = (row?.maxEp ?? 0) + 1;
    }

    const [created] = await db
      .insert(entries)
      .values({
        category: body.category,
        novelId,
        title: body.title.trim(),
        content,
        series: body.series ?? null,
        episode,
        authorNote: body.authorNote?.trim() ? body.authorNote.trim() : null,
        wordCount,
        bookTitle: body.bookTitle?.trim() ? body.bookTitle.trim() : null,
        bookAuthor: body.bookAuthor?.trim() ? body.bookAuthor.trim() : null,
        coverBlobKey: body.coverBlobKey ?? null,
        tags: Array.isArray(body.tags) ? body.tags : [],
        status: body.status === "published" ? "published" : "draft",
      })
      .returning();

    const finalEntry =
      created.category === "novel" && created.novelId !== null
        ? await recordEpisodeSnapshot(created)
        : created;

    if (novelId !== null) {
      await db
        .update(novels)
        .set({ updatedAt: new Date() })
        .where(eq(novels.id, novelId));
    }

    return NextResponse.json(
      { entry: { ...finalEntry, images: [] } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/entries failed:", error);
    return NextResponse.json(
      { error: "기록 저장에 실패했습니다." },
      { status: 500 }
    );
  }
}

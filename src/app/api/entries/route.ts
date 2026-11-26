import { and, asc, desc, eq, max } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries } from "@/db/schema";
import { isValidCategory } from "@/lib/categories";
import { requireRole } from "@/lib/server-auth";

export async function GET(request: Request) {
  const auth = await requireRole("reader");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const novelIdParam = searchParams.get("novelId");

  if (category && !isValidCategory(category)) {
    return NextResponse.json(
      { error: "유효하지 않은 카테고리입니다." },
      { status: 400 }
    );
  }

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
    if (category) {
      conditions.push(eq(entries.category, category));
    }
    if (novelId !== null) {
      conditions.push(eq(entries.novelId, novelId));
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
              .orderBy(desc(entries.createdAt))
          : await db.select().from(entries).orderBy(desc(entries.createdAt));

    return NextResponse.json({ entries: rows });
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
        authorNote: body.authorNote ?? null,
        wordCount,
        bookTitle: body.bookTitle ?? null,
        bookAuthor: body.bookAuthor ?? null,
        tags: Array.isArray(body.tags) ? body.tags : [],
        status: body.status === "published" ? "published" : "draft",
      })
      .returning();

    return NextResponse.json({ entry: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/entries failed:", error);
    return NextResponse.json(
      { error: "기록 저장에 실패했습니다." },
      { status: 500 }
    );
  }
}

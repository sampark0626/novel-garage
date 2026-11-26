import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries } from "@/db/schema";
import { isValidCategory } from "@/lib/categories";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  if (category && !isValidCategory(category)) {
    return NextResponse.json(
      { error: "유효하지 않은 카테고리입니다." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const rows = category
      ? await db
          .select()
          .from(entries)
          .where(eq(entries.category, category))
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
  try {
    const body = (await request.json()) as {
      category?: string;
      title?: string;
      content?: string;
      series?: string | null;
      episode?: number | null;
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
    const [created] = await db
      .insert(entries)
      .values({
        category: body.category,
        title: body.title.trim(),
        content: body.content ?? "",
        series: body.series ?? null,
        episode: body.episode ?? null,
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

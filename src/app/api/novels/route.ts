import { and, asc, desc, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries, novels } from "@/db/schema";
import { requireRole } from "@/lib/server-auth";

const ALLOWED_VISIBILITIES = new Set(["private", "unlisted", "public"]);
const ALLOWED_STATUSES = new Set(["ongoing", "completed", "hiatus"]);

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; cause?: { code?: unknown } };
  return err.code === "23505" || err.cause?.code === "23505";
}

export async function GET(request: Request) {
  const auth = await requireRole("reader");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");

  try {
    const db = getDb();

    if (slug) {
      const [novel] = await db
        .select()
        .from(novels)
        .where(eq(novels.slug, slug))
        .limit(1);

      if (!novel || (novel.visibility === "private" && !auth.isAuthor)) {
        return NextResponse.json(
          { error: "작품을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      const episodeConditions = [eq(entries.novelId, novel.id)];
      if (!auth.isAuthor) {
        episodeConditions.push(eq(entries.status, "published"));
      }

      const episodeRows = await db
        .select()
        .from(entries)
        .where(and(...episodeConditions))
        .orderBy(asc(entries.episode), asc(entries.createdAt));

      return NextResponse.json({ novel, episodes: episodeRows });
    }

    const novelRows = auth.isAuthor
      ? await db.select().from(novels).orderBy(desc(novels.updatedAt))
      : await db
          .select()
          .from(novels)
          .where(ne(novels.visibility, "private"))
          .orderBy(desc(novels.updatedAt));

    const episodeMetaRows = await db
      .select({
        novelId: entries.novelId,
        status: entries.status,
      })
      .from(entries)
      .where(eq(entries.category, "novel"));

    const countsByNovel = new Map<
      number,
      { total: number; published: number }
    >();
    for (const row of episodeMetaRows) {
      if (row.novelId === null) continue;
      const current = countsByNovel.get(row.novelId) ?? {
        total: 0,
        published: 0,
      };
      current.total += 1;
      if (row.status === "published") {
        current.published += 1;
      }
      countsByNovel.set(row.novelId, current);
    }

    const enriched = novelRows.map((n) => {
      const counts = countsByNovel.get(n.id) ?? { total: 0, published: 0 };
      return {
        ...n,
        totalEpisodes: counts.total,
        publishedEpisodes: counts.published,
      };
    });

    return NextResponse.json({ novels: enriched });
  } catch (error) {
    console.error("GET /api/novels failed:", error);
    return NextResponse.json(
      { error: "작품 목록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      title?: string;
      authorName?: string | null;
      slug?: string;
      synopsis?: string;
      genre?: string | null;
      coverBlobKey?: string | null;
      coverStylePrompt?: string | null;
      visibility?: string;
      status?: string;
    };

    if (!body.title || !body.title.trim()) {
      return NextResponse.json(
        { error: "작품 제목을 입력해 주세요." },
        { status: 400 }
      );
    }

    const cleanedSlug = body.slug ? sanitizeSlug(body.slug) : "";
    const slug =
      cleanedSlug || `novel-${crypto.randomUUID().slice(0, 8)}`;
    const visibility =
      body.visibility && ALLOWED_VISIBILITIES.has(body.visibility)
        ? body.visibility
        : "unlisted";
    const status =
      body.status && ALLOWED_STATUSES.has(body.status)
        ? body.status
        : "ongoing";

    const db = getDb();
    const [created] = await db
      .insert(novels)
      .values({
        slug,
        title: body.title.trim(),
        authorName: body.authorName?.trim() ? body.authorName.trim() : null,
        synopsis: body.synopsis?.trim() ?? "",
        genre: body.genre?.trim() ? body.genre.trim() : null,
        coverBlobKey: body.coverBlobKey ?? null,
        coverStylePrompt: body.coverStylePrompt?.trim()
          ? body.coverStylePrompt.trim()
          : null,
        visibility,
        status,
      })
      .returning();

    return NextResponse.json({ novel: created }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        {
          error:
            "이미 사용 중인 공유 주소입니다. 다른 주소를 입력하거나 비워 두세요.",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/novels failed:", error);
    return NextResponse.json(
      { error: "작품 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}

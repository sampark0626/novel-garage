import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { novels } from "@/db/schema";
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

      if (!novel) {
        return NextResponse.json(
          { error: "작품을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      return NextResponse.json({ novel });
    }

    const rows = await db
      .select()
      .from(novels)
      .orderBy(desc(novels.updatedAt));

    return NextResponse.json({ novels: rows });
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
      slug?: string;
      synopsis?: string;
      genre?: string | null;
      coverBlobKey?: string | null;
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
        synopsis: body.synopsis ?? "",
        genre: body.genre ?? null,
        coverBlobKey: body.coverBlobKey ?? null,
        visibility,
        status,
      })
      .returning();

    return NextResponse.json({ novel: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/novels failed:", error);
    return NextResponse.json(
      { error: "작품 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}

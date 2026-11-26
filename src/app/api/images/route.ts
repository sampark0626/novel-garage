import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { images } from "@/db/schema";
import { getImageStore } from "@/lib/blobs";
import { requireRole } from "@/lib/server-auth";

export async function GET(request: Request) {
  const auth = await requireRole("reader");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");

  if (!key) {
    return NextResponse.json(
      { error: "key 파라미터가 필요합니다." },
      { status: 400 }
    );
  }

  try {
    const store = getImageStore();
    const entry = await store.getWithMetadata(key, { type: "stream" });

    if (entry === null) {
      return NextResponse.json(
        { error: "이미지를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const contentType =
      typeof entry.metadata?.contentType === "string"
        ? entry.metadata.contentType
        : "application/octet-stream";

    return new Response(entry.data as ReadableStream, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("GET /api/images failed:", error);
    return NextResponse.json(
      { error: "이미지를 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const entryIdRaw = formData.get("entryId");
    const caption = formData.get("caption");
    const place = formData.get("place");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "업로드할 이미지 파일이 필요합니다." },
        { status: 400 }
      );
    }

    const entryId = Number(entryIdRaw);
    if (!Number.isInteger(entryId) || entryId <= 0) {
      return NextResponse.json(
        { error: "유효한 entryId가 필요합니다." },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const blobKey = `${entryId}/${crypto.randomUUID()}-${safeName}`;

    const store = getImageStore();
    await store.set(blobKey, file, {
      metadata: {
        contentType: file.type || "application/octet-stream",
        originalName: file.name,
      },
    });

    const db = getDb();
    const [created] = await db
      .insert(images)
      .values({
        entryId,
        blobKey,
        caption: typeof caption === "string" ? caption : null,
        place: typeof place === "string" ? place : null,
      })
      .returning();

    return NextResponse.json({ image: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/images failed:", error);
    return NextResponse.json(
      { error: "이미지 업로드에 실패했습니다." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { images } from "@/db/schema";
import { getImageStore } from "@/lib/blobs";
import { requireRole } from "@/lib/server-auth";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB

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
        "Cache-Control": "private, max-age=31536000, immutable",
        "Netlify-CDN-Cache-Control": "no-store",
        "Netlify-Vary": "query=key",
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
    const purpose = formData.get("purpose");
    const entryIdRaw = formData.get("entryId");
    const caption = formData.get("caption");
    const place = formData.get("place");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "업로드할 이미지 파일이 필요합니다." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "이미지 파일(PNG, JPG, WebP 등)만 업로드할 수 있습니다." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "이미지 크기는 10MB 이하만 업로드할 수 있습니다." },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_") || "image.png";
    const store = getImageStore();

    if (purpose === "cover") {
      const blobKey = `covers/${crypto.randomUUID()}-${safeName}`;
      await store.set(blobKey, file, {
        metadata: {
          contentType: file.type || "application/octet-stream",
          originalName: file.name,
        },
      });
      return NextResponse.json(
        {
          blobKey,
          url: `/api/images?key=${encodeURIComponent(blobKey)}`,
        },
        { status: 201 }
      );
    }

    const entryId = Number(entryIdRaw);
    if (!Number.isInteger(entryId) || entryId <= 0) {
      return NextResponse.json(
        { error: "유효한 entryId가 필요합니다." },
        { status: 400 }
      );
    }

    const blobKey = `${entryId}/${crypto.randomUUID()}-${safeName}`;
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
        caption: typeof caption === "string" && caption.trim() ? caption.trim() : null,
        place: typeof place === "string" && place.trim() ? place.trim() : null,
      })
      .returning();

    return NextResponse.json(
      {
        image: created,
        url: `/api/images?key=${encodeURIComponent(blobKey)}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/images failed:", error);
    return NextResponse.json(
      { error: "이미지 업로드에 실패했습니다." },
      { status: 500 }
    );
  }
}

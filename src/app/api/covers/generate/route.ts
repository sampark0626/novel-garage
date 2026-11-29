import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries, novels } from "@/db/schema";
import {
  generateEpisodeCoverImage,
  generateNovelCoverImage,
} from "@/lib/cover-generator";
import { requireRole } from "@/lib/server-auth";

export async function POST(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      mode?: "novel" | "episode";
      novelId?: number;
      entryId?: number;
      title?: string;
      authorName?: string | null;
      genre?: string | null;
      synopsis?: string | null;
      styleNote?: string | null;
      episodeNumber?: number | null;
      episodeTitle?: string | null;
      episodeContent?: string | null;
      authorNote?: string | null;
    };

    if (body.mode === "novel") {
      if (!body.title || !body.title.trim()) {
        return NextResponse.json(
          { error: "표지를 만들려면 먼저 작품 제목을 입력해 주세요." },
          { status: 400 }
        );
      }

      const generated = await generateNovelCoverImage({
        title: body.title.trim(),
        authorName: body.authorName,
        genre: body.genre,
        synopsis: body.synopsis,
        styleNote: body.styleNote,
      });

      if (
        typeof body.novelId === "number" &&
        Number.isInteger(body.novelId) &&
        body.novelId > 0
      ) {
        const db = getDb();
        const [updated] = await db
          .update(novels)
          .set({
            coverBlobKey: generated.blobKey,
            ...(body.styleNote !== undefined
              ? {
                  coverStylePrompt: body.styleNote?.trim()
                    ? body.styleNote.trim()
                    : null,
                }
              : {}),
            updatedAt: new Date(),
          })
          .where(eq(novels.id, body.novelId))
          .returning();

        return NextResponse.json(
          {
            ...generated,
            novel: updated ?? null,
          },
          { status: 201 }
        );
      }

      return NextResponse.json(generated, { status: 201 });
    }

    if (body.mode === "episode") {
      if (
        typeof body.novelId !== "number" ||
        !Number.isInteger(body.novelId) ||
        body.novelId <= 0
      ) {
        return NextResponse.json(
          { error: "연재 작품 정보(novelId)가 필요합니다." },
          { status: 400 }
        );
      }

      if (!body.episodeTitle?.trim() && !body.episodeContent?.trim()) {
        return NextResponse.json(
          { error: "회차 소제목이나 본문 내용을 먼저 적어 주세요." },
          { status: 400 }
        );
      }

      const db = getDb();
      const [parentNovel] = await db
        .select()
        .from(novels)
        .where(eq(novels.id, body.novelId))
        .limit(1);

      if (!parentNovel) {
        return NextResponse.json(
          { error: "작품을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      const generated = await generateEpisodeCoverImage({
        novelTitle: parentNovel.title,
        novelGenre: parentNovel.genre,
        novelSynopsis: parentNovel.synopsis,
        styleNote: parentNovel.coverStylePrompt,
        novelCoverBlobKey: parentNovel.coverBlobKey,
        episodeNumber: body.episodeNumber,
        episodeTitle: body.episodeTitle,
        episodeContent: body.episodeContent,
        authorNote: body.authorNote,
      });

      if (
        typeof body.entryId === "number" &&
        Number.isInteger(body.entryId) &&
        body.entryId > 0
      ) {
        const [updatedEntry] = await db
          .update(entries)
          .set({
            coverBlobKey: generated.blobKey,
            updatedAt: new Date(),
          })
          .where(eq(entries.id, body.entryId))
          .returning();

        return NextResponse.json(
          {
            ...generated,
            entry: updatedEntry ?? null,
          },
          { status: 201 }
        );
      }

      return NextResponse.json(generated, { status: 201 });
    }

    return NextResponse.json(
      { error: "유효한 표지 생성 모드(novel | episode)가 필요합니다." },
      { status: 400 }
    );
  } catch (error) {
    const rawMessage =
      error instanceof Error
        ? error.message
        : "AI 표지 생성 중 오류가 발생했습니다.";
    const friendlyMessage =
      rawMessage.includes("input_tokens_exceeded") ||
      rawMessage.includes("Request size exceeds")
        ? "요청 크기가 현재 AI 게이트웨이 요금제 한도를 초과했습니다. 본문이나 참고 이미지를 줄여 다시 시도해 주세요."
        : rawMessage;
    console.error("POST /api/covers/generate failed:", error);
    return NextResponse.json({ error: friendlyMessage }, { status: 500 });
  }
}

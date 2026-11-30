import { and, desc, eq, gte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { entries, novels, readerPledges, readLogs } from "@/db/schema";
import { extractIdentityDisplayName } from "@/lib/ip-proof";
import { requireRole } from "@/lib/server-auth";

export async function GET(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const novelIdParam = searchParams.get("novelId");
  const limitRaw = Number(searchParams.get("limit") ?? "40");
  const limit = Number.isInteger(limitRaw)
    ? Math.min(100, Math.max(1, limitRaw))
    : 40;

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
    const logRows = novelId
      ? await db
          .select()
          .from(readLogs)
          .where(eq(readLogs.novelId, novelId))
          .orderBy(desc(readLogs.viewedAt))
          .limit(limit)
      : await db
          .select()
          .from(readLogs)
          .orderBy(desc(readLogs.viewedAt))
          .limit(limit);

    const [novelRows, entryRows, pledgeRows] = await Promise.all([
      db.select({ id: novels.id, title: novels.title }).from(novels),
      db.select({ id: entries.id, title: entries.title }).from(entries),
      db
        .select()
        .from(readerPledges)
        .orderBy(desc(readerPledges.agreedAt))
        .limit(50),
    ]);

    const novelTitleMap = new Map(novelRows.map((n) => [n.id, n.title]));
    const entryTitleMap = new Map(entryRows.map((e) => [e.id, e.title]));

    const enrichedLogs = logRows.map((row) => ({
      ...row,
      novelTitle: novelTitleMap.get(row.novelId) ?? "작품",
      episodeTitle: entryTitleMap.get(row.entryId) ?? "회차",
    }));

    return NextResponse.json({
      logs: enrichedLogs,
      pledges: pledgeRows,
    });
  } catch (error) {
    console.error("GET /api/ip/read-log failed:", error);
    return NextResponse.json(
      { error: "열람 기록을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRole("reader");
  if (!auth.ok) return auth.response;

  if (auth.isAuthor || !auth.user) {
    return NextResponse.json({ logged: false, skipped: "author" });
  }

  try {
    const body = (await request.json()) as {
      novelId?: number;
      entryId?: number;
      episodeNumber?: number | null;
    };

    if (
      typeof body.novelId !== "number" ||
      !Number.isInteger(body.novelId) ||
      body.novelId <= 0 ||
      typeof body.entryId !== "number" ||
      !Number.isInteger(body.entryId) ||
      body.entryId <= 0
    ) {
      return NextResponse.json(
        { error: "유효한 novelId와 entryId가 필요합니다." },
        { status: 400 }
      );
    }

    const db = getDb();
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const [recent] = await db
      .select({ id: readLogs.id })
      .from(readLogs)
      .where(
        and(
          eq(readLogs.userId, auth.user.id),
          eq(readLogs.entryId, body.entryId),
          gte(readLogs.viewedAt, tenMinutesAgo)
        )
      )
      .limit(1);

    if (recent) {
      return NextResponse.json({ logged: false, skipped: "deduped" });
    }

    const readerName = extractIdentityDisplayName(auth.user);
    await db.insert(readLogs).values({
      novelId: body.novelId,
      entryId: body.entryId,
      episodeNumber: body.episodeNumber ?? null,
      userId: auth.user.id,
      email: auth.user.email ?? null,
      readerName,
    });

    return NextResponse.json({ logged: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/ip/read-log failed:", error);
    return NextResponse.json(
      { error: "열람 기록 저장에 실패했습니다." },
      { status: 500 }
    );
  }
}

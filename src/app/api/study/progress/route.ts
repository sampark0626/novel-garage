import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { studyProgress } from "@/db/schema";
import { requireRole } from "@/lib/server-auth";

const DEFAULT_SUBJECT = "social-g5-2";

function sanitizeSubject(raw: string | null): string {
  const trimmed = (raw ?? DEFAULT_SUBJECT).trim();
  if (!trimmed || trimmed.length > 64 || !/^[a-z0-9-]+$/i.test(trimmed)) {
    return DEFAULT_SUBJECT;
  }
  return trimmed;
}

export async function GET(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const subject = sanitizeSubject(searchParams.get("subject"));

  if (!auth.user) {
    return NextResponse.json({
      localOnly: true,
      subject,
      progress: null,
    });
  }

  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(studyProgress)
      .where(
        and(
          eq(studyProgress.userId, auth.user.id),
          eq(studyProgress.subject, subject)
        )
      )
      .limit(1);

    if (!row) {
      return NextResponse.json({
        localOnly: false,
        subject,
        progress: null,
        updatedAt: null,
      });
    }

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(row.progressJson);
    } catch {
      parsed = null;
    }

    return NextResponse.json({
      localOnly: false,
      subject,
      progress: parsed,
      updatedAt: row.updatedAt,
    });
  } catch (error) {
    console.error("GET /api/study/progress failed:", error);
    return NextResponse.json({
      localOnly: true,
      subject,
      progress: null,
    });
  }
}

export async function PUT(request: Request) {
  const auth = await requireRole("author");
  if (!auth.ok) return auth.response;

  let body: { subject?: string; progress?: unknown };
  try {
    body = (await request.json()) as { subject?: string; progress?: unknown };
  } catch {
    return NextResponse.json(
      { error: "요청 형식이 올바르지 않습니다." },
      { status: 400 }
    );
  }

  const subject = sanitizeSubject(body.subject ?? null);

  if (!auth.user) {
    return NextResponse.json({
      ok: true,
      localOnly: true,
      subject,
    });
  }

  if (!body.progress || typeof body.progress !== "object") {
    return NextResponse.json(
      { error: "저장할 학습 기록이 없습니다." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const now = new Date();
    const serialized = JSON.stringify(body.progress);

    await db
      .insert(studyProgress)
      .values({
        userId: auth.user.id,
        subject,
        progressJson: serialized,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [studyProgress.userId, studyProgress.subject],
        set: {
          progressJson: serialized,
          updatedAt: now,
        },
      });

    return NextResponse.json({
      ok: true,
      localOnly: false,
      subject,
      updatedAt: now,
    });
  } catch (error) {
    console.error("PUT /api/study/progress failed:", error);
    return NextResponse.json(
      { error: "학습 기록 저장에 실패했습니다." },
      { status: 500 }
    );
  }
}

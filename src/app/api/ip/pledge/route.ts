import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { readerPledges } from "@/db/schema";
import { extractIdentityDisplayName } from "@/lib/ip-proof";
import { requireRole } from "@/lib/server-auth";

const PLEDGE_VERSION = "v1";

export async function GET() {
  const auth = await requireRole("reader");
  if (!auth.ok) return auth.response;

  if (auth.isAuthor || !auth.user) {
    return NextResponse.json({
      agreed: true,
      bypassAuthor: true,
      pledgeVersion: PLEDGE_VERSION,
    });
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(readerPledges)
      .where(eq(readerPledges.userId, auth.user.id))
      .limit(1);

    return NextResponse.json({
      agreed: Boolean(existing),
      agreedAt: existing?.agreedAt ?? null,
      pledgeVersion: existing?.pledgeVersion ?? PLEDGE_VERSION,
    });
  } catch (error) {
    console.error("GET /api/ip/pledge failed:", error);
    return NextResponse.json(
      { error: "서약 확인 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function POST() {
  const auth = await requireRole("reader");
  if (!auth.ok) return auth.response;

  if (!auth.user) {
    return NextResponse.json({
      agreed: true,
      pledgeVersion: PLEDGE_VERSION,
    });
  }

  try {
    const db = getDb();
    const now = new Date();
    const approvedName = extractIdentityDisplayName(auth.user);
    const email = auth.user.email ?? null;

    const [saved] = await db
      .insert(readerPledges)
      .values({
        userId: auth.user.id,
        email,
        approvedName,
        pledgeVersion: PLEDGE_VERSION,
        agreedAt: now,
      })
      .onConflictDoUpdate({
        target: readerPledges.userId,
        set: {
          email,
          approvedName,
          pledgeVersion: PLEDGE_VERSION,
          agreedAt: now,
        },
      })
      .returning();

    return NextResponse.json({
      agreed: true,
      agreedAt: saved?.agreedAt ?? now,
      pledgeVersion: PLEDGE_VERSION,
    });
  } catch (error) {
    console.error("POST /api/ip/pledge failed:", error);
    return NextResponse.json(
      { error: "저작권 서약 저장에 실패했습니다." },
      { status: 500 }
    );
  }
}

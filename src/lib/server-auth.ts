import { getUser, type User } from "@netlify/identity";
import { NextResponse } from "next/server";

export type AppRole = "author" | "reader";

type AuthResult =
  | { ok: true; user: User | null; isAuthor: boolean }
  | { ok: false; response: NextResponse };

export async function requireRole(required: AppRole): Promise<AuthResult> {
  // Netlify Identity does not run in local Next.js dev outside Netlify deploy contexts.
  if (process.env.NODE_ENV === "development" && !process.env.NETLIFY) {
    return { ok: true, user: null, isAuthor: true };
  }

  const user = await getUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      ),
    };
  }

  const roles = user.roles ?? [];
  const isAuthor = roles.includes("author");
  const hasAccess =
    required === "author" ? isAuthor : isAuthor || roles.includes("reader");

  if (!hasAccess) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "접근 권한이 없습니다." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user, isAuthor };
}

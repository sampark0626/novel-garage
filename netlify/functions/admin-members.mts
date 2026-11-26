import type { Config } from "@netlify/functions";
import { admin, getUser, verifyRequestOrigin } from "@netlify/identity";

type MemberAction = "approve" | "revoke" | "delete";

function readMetaString(
  meta: Record<string, unknown> | undefined,
  key: string
): string | null {
  const val = meta?.[key];
  return typeof val === "string" && val.trim() ? val.trim() : null;
}

const adminMembersHandler = async (req: Request) => {
  const currentUser = await getUser();
  if (!currentUser) {
    return Response.json(
      { error: "로그인이 필요합니다." },
      { status: 401 }
    );
  }

  if (!(currentUser.roles ?? []).includes("author")) {
    return Response.json(
      { error: "작가 권한이 필요합니다." },
      { status: 403 }
    );
  }

  if (req.method === "GET") {
    const users = await admin.listUsers({ perPage: 100 });
    return Response.json({
      users: users.map((u) => ({
        id: u.id,
        email: u.email ?? null,
        name: u.name ?? readMetaString(u.userMetadata, "full_name"),
        realName: readMetaString(u.userMetadata, "real_name"),
        relation: readMetaString(u.userMetadata, "relation"),
        approvedName: readMetaString(u.appMetadata, "approved_name"),
        roles: u.roles ?? [],
        createdAt: u.createdAt ?? null,
        lastSignInAt: u.lastSignInAt ?? null,
      })),
    });
  }

  if (req.method === "POST") {
    verifyRequestOrigin(req);

    const body = (await req.json()) as {
      userId?: string;
      action?: MemberAction;
      approvedName?: string;
    };

    if (!body.userId || typeof body.userId !== "string") {
      return Response.json(
        { error: "유효한 userId가 필요합니다." },
        { status: 400 }
      );
    }

    if (body.userId === currentUser.id) {
      return Response.json(
        { error: "본인 계정의 권한은 변경하거나 삭제할 수 없습니다." },
        { status: 400 }
      );
    }

    if (body.action === "approve") {
      const confirmedName =
        typeof body.approvedName === "string" ? body.approvedName.trim() : "";
      if (confirmedName.length < 2) {
        return Response.json(
          { error: "승인할 친구의 실명(2자 이상)을 확인해 주세요." },
          { status: 400 }
        );
      }

      // Note: Role and approved_name changes take effect on the user's next login or token refresh, not immediately.
      await admin.updateUser(body.userId, {
        app_metadata: {
          roles: ["reader"],
          approved_name: confirmedName,
        },
      });
      return Response.json({ ok: true });
    }

    if (body.action === "revoke") {
      // Note: Role changes take effect on the user's next login or token refresh, not immediately.
      await admin.updateUser(body.userId, {
        app_metadata: {
          roles: ["pending"],
        },
      });
      return Response.json({ ok: true });
    }

    if (body.action === "delete") {
      await admin.deleteUser(body.userId);
      return Response.json({ ok: true });
    }

    return Response.json(
      { error: "지원하지 않는 action입니다." },
      { status: 400 }
    );
  }

  return new Response("Method not allowed", { status: 405 });
};

export default adminMembersHandler;

export const config: Config = {
  path: "/api/admin/members",
};

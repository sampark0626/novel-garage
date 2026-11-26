import type { Config } from "@netlify/functions";
import { admin, getUser } from "@netlify/identity";

function parseEmailList(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

function readMetaString(
  meta: Record<string, unknown> | undefined,
  key: string
): string | null {
  const val = meta?.[key];
  return typeof val === "string" && val.trim() ? val.trim() : null;
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
};

const authMeHandler = async () => {
  let user = await getUser();
  if (!user) {
    return Response.json(
      { authenticated: false, user: null },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  const email = user.email?.trim().toLowerCase() ?? "";
  const authors = parseEmailList(process.env.AUTHOR_EMAILS);
  const readers = parseEmailList(process.env.ALLOWED_READER_EMAILS);
  let roles = user.roles ?? [];

  if (email && authors.has(email) && !roles.includes("author")) {
    const fallbackName =
      readMetaString(user.appMetadata, "approved_name") ??
      readMetaString(user.userMetadata, "real_name") ??
      user.name ??
      readMetaString(user.userMetadata, "full_name") ??
      "작가";
    // Note: Role changes take effect on the user's next login or token refresh, not immediately for older JWTs.
    user = await admin.updateUser(user.id, {
      app_metadata: {
        ...(user.appMetadata ?? {}),
        roles: ["author"],
        approved_name: fallbackName,
      },
    });
    roles = user.roles ?? ["author"];
  } else if (
    email &&
    readers.has(email) &&
    !roles.includes("author") &&
    !roles.includes("reader")
  ) {
    // Note: Role changes take effect on the user's next login or token refresh, not immediately for older JWTs.
    user = await admin.updateUser(user.id, {
      app_metadata: {
        ...(user.appMetadata ?? {}),
        roles: ["reader"],
      },
    });
    roles = user.roles ?? ["reader"];
  }

  return Response.json(
    {
      authenticated: true,
      user: {
        id: user.id,
        email: user.email ?? null,
        fullName:
          user.name ?? readMetaString(user.userMetadata, "full_name"),
        realName: readMetaString(user.userMetadata, "real_name"),
        relation: readMetaString(user.userMetadata, "relation"),
        approvedName: readMetaString(user.appMetadata, "approved_name"),
        roles,
      },
    },
    { headers: NO_STORE_HEADERS }
  );
};

export default authMeHandler;

export const config: Config = {
  path: "/api/auth/me",
};

import type { Config } from "@netlify/functions";
import { getUser } from "@netlify/identity";

const authMeHandler = async () => {
  const user = await getUser();
  if (!user) {
    return Response.json({ authenticated: false, user: null }, { status: 200 });
  }

  return Response.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email ?? null,
      fullName:
        user.name ??
        (typeof user.userMetadata?.full_name === "string"
          ? user.userMetadata.full_name
          : null),
      roles: user.roles ?? [],
    },
  });
};

export default authMeHandler;

export const config: Config = {
  path: "/api/auth/me",
};

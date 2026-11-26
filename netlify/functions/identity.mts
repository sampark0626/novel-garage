import type {
  UserLoginEvent,
  UserSignupEvent,
  UserValidateEvent,
} from "@netlify/functions";

function parseEmailList(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

function getAllowlists() {
  const authors = parseEmailList(process.env.AUTHOR_EMAILS);
  const readers = parseEmailList(process.env.ALLOWED_READER_EMAILS);
  return { authors, readers };
}

const identityEvents = {
  userValidate(event: UserValidateEvent) {
    if (!event.user.email) {
      return event.deny();
    }
  },

  userSignup(event: UserSignupEvent) {
    const email = event.user.email?.trim().toLowerCase() ?? "";
    const { authors, readers } = getAllowlists();

    if (!email) {
      return event.deny();
    }

    const assignedRole = authors.has(email)
      ? "author"
      : readers.has(email)
        ? "reader"
        : "pending";

    // Note: Role changes take effect on the user's next login or token refresh, not immediately.
    return {
      user: {
        ...event.user,
        appMetadata: {
          ...event.user.appMetadata,
          roles: [assignedRole],
        },
      },
    };
  },

  userLogin(event: UserLoginEvent) {
    const email = event.user.email?.trim().toLowerCase() ?? "";
    if (!email) {
      return event.deny();
    }

    const { authors } = getAllowlists();
    const currentRoles = Array.isArray(event.user.appMetadata?.roles)
      ? (event.user.appMetadata.roles as string[])
      : (event.user.roles ?? []);

    if (authors.has(email) && !currentRoles.includes("author")) {
      // Note: Role changes take effect on the user's next login or token refresh, not immediately.
      return {
        user: {
          ...event.user,
          appMetadata: {
            ...event.user.appMetadata,
            roles: ["author"],
          },
        },
      };
    }
  },
};

export default identityEvents;

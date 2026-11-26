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

function isAllowedEmail(email: string | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const { authors, readers } = getAllowlists();
  return authors.has(normalized) || readers.has(normalized);
}

const identityEvents = {
  userValidate(event: UserValidateEvent) {
    if (!isAllowedEmail(event.user.email)) {
      return event.deny();
    }
  },

  userSignup(event: UserSignupEvent) {
    const email = event.user.email?.trim().toLowerCase() ?? "";
    const { authors, readers } = getAllowlists();

    if (!email || (!authors.has(email) && !readers.has(email))) {
      return event.deny();
    }

    const assignedRole = authors.has(email) ? "author" : "reader";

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
    if (!isAllowedEmail(event.user.email)) {
      return event.deny();
    }
  },
};

export default identityEvents;

"use client";

import {
  acceptInvite,
  getSettings,
  getUser,
  handleAuthCallback,
  logout as identityLogout,
  oauthLogin,
  onAuthChange,
  refreshSession,
  updateUser,
  type User,
} from "@netlify/identity";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface AuthUser {
  id: string;
  email: string | null;
  fullName: string | null;
  realName: string | null;
  relation: string | null;
  approvedName: string | null;
  roles: string[];
}

interface AuthContextValue {
  loading: boolean;
  isLocalDev: boolean;
  googleEnabled: boolean;
  identityConfigured: boolean;
  user: AuthUser | null;
  inviteToken: string | null;
  authError: string | null;
  loginWithGoogle: () => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  acceptInviteWithPassword: (password: string) => Promise<void>;
  updateRealNameProfile: (realName: string, relation: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStringField(
  obj: Record<string, unknown> | undefined,
  key: string
): string | null {
  const val = obj?.[key];
  return typeof val === "string" && val.trim() ? val.trim() : null;
}

function toAuthUser(user: User | null): AuthUser | null {
  if (!user) return null;
  const metaName = readStringField(user.userMetadata, "full_name");
  const realName = readStringField(user.userMetadata, "real_name");
  const relation = readStringField(user.userMetadata, "relation");
  const approvedName = readStringField(user.appMetadata, "approved_name");
  return {
    id: user.id,
    email: user.email ?? null,
    fullName: user.name ?? metaName,
    realName,
    relation,
    approvedName,
    roles: user.roles ?? [],
  };
}

async function fetchServerAuthUser(): Promise<AuthUser | null> {
  try {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: AuthUser | null;
    };
    if (data.authenticated && data.user) {
      return data.user;
    }
    return null;
  } catch {
    return null;
  }
}

function readOAuthErrorFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);
  const rawErr =
    hashParams.get("error_description") ??
    searchParams.get("error_description") ??
    hashParams.get("error") ??
    searchParams.get("error");
  if (!rawErr) return null;
  if (
    rawErr.toLowerCase().includes("access_denied") ||
    rawErr.toLowerCase().includes("401") ||
    rawErr.toLowerCase().includes("denied")
  ) {
    return "허용된 이메일 목록에 등록되지 않은 계정입니다. 작가에게 초대를 요청해 주세요.";
  }
  return `로그인을 완료하지 못했습니다: ${rawErr}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [isLocalDev, setIsLocalDev] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [identityConfigured, setIdentityConfigured] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    async function bootstrap() {
      await Promise.resolve();
      if (!active) return;

      const host = window.location.hostname;
      if (host === "localhost" || host === "127.0.0.1") {
        setIsLocalDev(true);
        setLoading(false);
        return;
      }

      const urlError = readOAuthErrorFromUrl();
      if (urlError) {
        setAuthError(urlError);
      }

      try {
        const callbackResult = await handleAuthCallback();
        if (!active) return;
        if (callbackResult?.type === "invite" && callbackResult.token) {
          setInviteToken(callbackResult.token);
        }
      } catch (err) {
        if (!active) return;
        const msg =
          err instanceof Error ? err.message : "인증 콜백 처리에 실패했습니다.";
        setAuthError(
          msg.toLowerCase().includes("denied") || msg.includes("401")
            ? "허용된 이메일 목록에 등록되지 않은 계정입니다. 작가에게 초대를 요청해 주세요."
            : msg
        );
      }

      try {
        const settings = await getSettings();
        if (!active) return;
        setIdentityConfigured(true);
        setGoogleEnabled(Boolean(settings.providers?.google));
      } catch {
        if (!active) return;
        setIdentityConfigured(false);
        setGoogleEnabled(false);
      }

      const current = await getUser();
      if (!active) return;

      if (current) {
        const liveUser = await fetchServerAuthUser();
        if (!active) return;
        setUser(liveUser ?? toAuthUser(current));
      } else {
        setUser(null);
      }
      setLoading(false);

      unsubscribe = onAuthChange((_event, nextUser) => {
        if (!active) return;
        if (!nextUser) {
          setUser(null);
          return;
        }
        void fetchServerAuthUser().then((liveUser) => {
          if (!active) return;
          setUser(liveUser ?? toAuthUser(nextUser));
        });
      });
    }

    void bootstrap();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const loginWithGoogle = useCallback(() => {
    setAuthError(null);
    oauthLogin("google");
  }, []);

  const logout = useCallback(async () => {
    await identityLogout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    await refreshSession();
    const liveUser = await fetchServerAuthUser();
    if (liveUser) {
      setUser(liveUser);
      return;
    }
    const updated = await getUser();
    setUser(toAuthUser(updated));
  }, []);

  const acceptInviteWithPassword = useCallback(
    async (password: string) => {
      if (!inviteToken) return;
      const accepted = await acceptInvite(inviteToken, password);
      setInviteToken(null);
      setUser(toAuthUser(accepted));
      setAuthError(null);
    },
    [inviteToken]
  );

  const updateRealNameProfile = useCallback(
    async (realName: string, relation: string) => {
      const trimmedName = realName.trim();
      const trimmedRelation = relation.trim();
      const updated = await updateUser({
        data: {
          real_name: trimmedName,
          relation: trimmedRelation,
          full_name: trimmedName,
        },
      });
      setUser(toAuthUser(updated));
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      isLocalDev,
      googleEnabled,
      identityConfigured,
      user,
      inviteToken,
      authError,
      loginWithGoogle,
      logout,
      refreshUser,
      acceptInviteWithPassword,
      updateRealNameProfile,
    }),
    [
      loading,
      isLocalDev,
      googleEnabled,
      identityConfigured,
      user,
      inviteToken,
      authError,
      loginWithGoogle,
      logout,
      refreshUser,
      acceptInviteWithPassword,
      updateRealNameProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

"use client";

import {
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface MemberRecord {
  id: string;
  email: string | null;
  name: string | null;
  roles: string[];
  createdAt: string | null;
  lastSignInAt: string | null;
}

const DEMO_MEMBERS: MemberRecord[] = [
  {
    id: "demo-pending-1",
    email: "minjun.friend@gmail.com",
    name: "김민준",
    roles: ["pending"],
    createdAt: "2026-11-26T12:10:00Z",
    lastSignInAt: "2026-11-26T12:10:00Z",
  },
  {
    id: "demo-reader-1",
    email: "seoyeon.book@gmail.com",
    name: "이서연",
    roles: ["reader"],
    createdAt: "2026-11-20T09:00:00Z",
    lastSignInAt: "2026-11-25T15:30:00Z",
  },
  {
    id: "demo-author-1",
    email: "teahyung58@gmail.com",
    name: "작가 / 보호자",
    roles: ["author"],
    createdAt: "2026-11-20T08:00:00Z",
    lastSignInAt: "2026-11-26T12:00:00Z",
  },
];

function formatDate(raw: string | null): string {
  if (!raw) return "-";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("ko-KR");
}

export function MembersManager() {
  const { isLocalDev } = useAuth();
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchMembersData = useCallback(async (): Promise<{
    users?: MemberRecord[];
    error?: string;
  }> => {
    if (isLocalDev) {
      return { users: DEMO_MEMBERS };
    }
    try {
      const res = await fetch("/api/admin/members");
      const data = (await res.json()) as {
        users?: MemberRecord[];
        error?: string;
      };
      if (!res.ok) {
        return { error: data.error ?? "회원 목록을 불러오지 못했습니다." };
      }
      return { users: data.users ?? [] };
    } catch {
      return { error: "회원 목록 조회 중 네트워크 오류가 발생했습니다." };
    }
  }, [isLocalDev]);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchMembersData();
    if (result.error) {
      setError(result.error);
    } else {
      setMembers(result.users ?? []);
    }
    setLoading(false);
  }, [fetchMembersData]);

  useEffect(() => {
    let active = true;
    fetchMembersData().then((result) => {
      if (!active) return;
      if (result.error) {
        setError(result.error);
      } else {
        setMembers(result.users ?? []);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchMembersData]);

  async function handleAction(
    userId: string,
    action: "approve" | "revoke" | "delete"
  ) {
    if (isLocalDev) {
      if (action === "delete") {
        setMembers((prev) => prev.filter((m) => m.id !== userId));
      } else {
        const nextRole = action === "approve" ? "reader" : "pending";
        setMembers((prev) =>
          prev.map((m) => (m.id === userId ? { ...m, roles: [nextRole] } : m))
        );
      }
      setFeedback("로컬 미리보기에서 상태가 반영되었습니다.");
      return;
    }

    setBusyId(userId);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "처리에 실패했습니다.");
        return;
      }
      setFeedback(
        action === "approve"
          ? "독자 승인이 완료되었습니다. 친구 화면에서 '승인 확인하기'를 누르거나 다시 로그인하면 바로 열람할 수 있습니다."
          : action === "revoke"
            ? "독자 승인이 취소되었습니다. 다음 로그인 또는 세션 갱신 시 반영됩니다."
            : "계정이 삭제되었습니다."
      );
      await loadMembers();
    } catch {
      setError("요청 처리 중 오류가 발생했습니다.");
    } finally {
      setBusyId(null);
    }
  }

  const authors = members.filter((m) => m.roles.includes("author"));
  const readers = members.filter(
    (m) => !m.roles.includes("author") && m.roles.includes("reader")
  );
  const pending = members.filter(
    (m) => !m.roles.includes("author") && !m.roles.includes("reader")
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
        <p className="leading-relaxed">
          친구가 Google 계정으로 처음 로그인하면 아래 <strong>승인 대기 목록</strong>
          에 나타납니다. <strong>독자 승인</strong>을 눌러 주시면 친구 화면에서
          ‘승인 확인하기’를 누르거나 재로그인한 뒤 바로 소설을 읽을 수 있습니다.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void loadMembers()}
          className="rounded-xl bg-white shrink-0 font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>목록 새로고침</span>
        </Button>
      </div>

      {isLocalDev && (
        <Badge variant="secondary" className="rounded-full">
          로컬 미리보기 데이터 (실제 목록은 Netlify 배포 후 연동됩니다)
        </Badge>
      )}

      {feedback && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <Card className="rounded-3xl border border-amber-200/80 bg-white ring-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
              <Clock className="h-4 w-4 text-amber-500" />
              <span>승인 대기 중인 친구</span>
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Google 로그인은 완료했지만 아직 소설 열람 승인이 되지 않은
              계정입니다.
            </CardDescription>
          </div>
          <Badge className="bg-amber-100 text-amber-800 rounded-full">
            {pending.length}명
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {loading ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              불러오는 중...
            </p>
          ) : pending.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              현재 승인 대기 중인 친구가 없습니다.
            </p>
          ) : (
            pending.map((member) => (
              <div
                key={member.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-100 bg-amber-50/40 px-4 py-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {member.name ?? "이름 없음"}
                  </p>
                  <p className="text-xs text-slate-600 truncate">
                    {member.email ?? member.id} · 가입일 {formatDate(member.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === member.id}
                    onClick={() => void handleAction(member.id, "approve")}
                    className="rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>독자 승인</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busyId === member.id}
                    onClick={() => void handleAction(member.id, "delete")}
                    className="rounded-xl text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>삭제</span>
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>승인된 친구 (독자)</span>
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              독자 서재(`/read/...`)에서 연재 소설을 읽을 수 있는 친구들입니다.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="rounded-full">
            {readers.length}명
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {readers.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              아직 승인된 친구가 없습니다.
            </p>
          ) : (
            readers.map((member) => (
              <div
                key={member.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {member.name ?? "친구"}
                  </p>
                  <p className="text-xs text-slate-600 truncate">
                    {member.email ?? member.id} · 최근 접속{" "}
                    {formatDate(member.lastSignInAt)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === member.id}
                  onClick={() => void handleAction(member.id, "revoke")}
                  className="rounded-xl bg-white text-slate-600 shrink-0"
                >
                  <UserX className="h-3.5 w-3.5" />
                  <span>승인 취소</span>
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl border border-indigo-100 bg-white ring-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <span>작가 계정</span>
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              작가 계정은 Netlify 환경 변수 `AUTHOR_EMAILS`에 쉼표(`,`)로
              구분하여 여러 명 등록할 수 있습니다.
            </CardDescription>
          </div>
          <Badge className="bg-indigo-100 text-indigo-700 rounded-full">
            {authors.length}명
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {authors.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50/40 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {member.name ?? "작가"}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {member.email ?? member.id}
                </p>
              </div>
              <Badge className="bg-indigo-600 text-white">author</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

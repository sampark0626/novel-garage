"use client";

import {
  AlertTriangle,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface MemberRecord {
  id: string;
  email: string | null;
  name: string | null;
  realName: string | null;
  relation: string | null;
  approvedName: string | null;
  roles: string[];
  createdAt: string | null;
  lastSignInAt: string | null;
}

const DEMO_MEMBERS: MemberRecord[] = [
  {
    id: "demo-pending-1",
    email: "minjun.friend@gmail.com",
    name: "Minjun",
    realName: "김민준",
    relation: "5학년 2반 친구",
    approvedName: null,
    roles: ["pending"],
    createdAt: "2026-11-26T12:10:00Z",
    lastSignInAt: "2026-11-26T12:10:00Z",
  },
  {
    id: "demo-pending-2",
    email: "unknown.nick@gmail.com",
    name: "DarkKnight99",
    realName: null,
    relation: null,
    approvedName: null,
    roles: ["pending"],
    createdAt: "2026-11-26T12:20:00Z",
    lastSignInAt: "2026-11-26T12:20:00Z",
  },
  {
    id: "demo-reader-1",
    email: "seoyeon.book@gmail.com",
    name: "Seoyeon",
    realName: "이서연",
    relation: "같은 반 친구",
    approvedName: "이서연",
    roles: ["reader"],
    createdAt: "2026-11-20T09:00:00Z",
    lastSignInAt: "2026-11-25T15:30:00Z",
  },
  {
    id: "demo-author-1",
    email: "teahyung58@gmail.com",
    name: "Soomin Park",
    realName: "박수민",
    relation: null,
    approvedName: "작가 / 보호자",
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
  const [confirmedNames, setConfirmedNames] = useState<Record<string, string>>(
    {}
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [pledges, setPledges] = useState<
    Array<{
      id: number;
      approvedName: string | null;
      email: string | null;
      pledgeVersion: string;
      agreedAt: string;
    }>
  >([]);
  const [recentReadLogs, setRecentReadLogs] = useState<
    Array<{
      id: number;
      novelTitle: string;
      episodeNumber: number | null;
      episodeTitle: string;
      readerName: string;
      viewedAt: string;
    }>
  >([]);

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

    if (!isLocalDev) {
      void fetch("/api/ip/read-log?limit=20", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { logs: [], pledges: [] }))
        .then(
          (ipData: {
            logs?: typeof recentReadLogs;
            pledges?: typeof pledges;
          }) => {
            if (!active) return;
            if (Array.isArray(ipData.pledges)) setPledges(ipData.pledges);
            if (Array.isArray(ipData.logs)) setRecentReadLogs(ipData.logs);
          }
        )
        .catch(() => {
          // Ignore IP log fetch failures
        });
    }

    return () => {
      active = false;
    };
  }, [fetchMembersData, isLocalDev]);

  function getConfirmedName(member: MemberRecord): string {
    return confirmedNames[member.id] ?? member.realName ?? "";
  }

  async function handleAction(
    member: MemberRecord,
    action: "approve" | "revoke" | "delete"
  ) {
    const approvedName = getConfirmedName(member).trim();
    if (action === "approve" && approvedName.length < 2) {
      setError("승인할 친구의 실명(2자 이상)을 먼저 입력·확인해 주세요.");
      return;
    }

    if (isLocalDev) {
      if (action === "delete") {
        setMembers((prev) => prev.filter((m) => m.id !== member.id));
      } else if (action === "approve") {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === member.id
              ? { ...m, roles: ["reader"], approvedName }
              : m
          )
        );
      } else {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === member.id ? { ...m, roles: ["pending"] } : m
          )
        );
      }
      setFeedback("로컬 미리보기에서 상태가 반영되었습니다.");
      return;
    }

    setBusyId(member.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: member.id,
          action,
          approvedName: action === "approve" ? approvedName : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "처리에 실패했습니다.");
        return;
      }
      setFeedback(
        action === "approve"
          ? `${approvedName} 님의 독자 승인이 완료되었습니다. 친구 화면에서 '승인 확인하기'를 누르거나 재로그인하면 확정된 실명으로만 댓글을 달 수 있습니다.`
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
          친구가 Google 로그인 후 <strong>본인 실명</strong>을 등록하면 아래
          목록에 표시됩니다. 작가가 실명을 확인(또는 수정)하고{" "}
          <strong>실명으로 승인</strong>하면 해당 이름으로만 댓글이
          고정됩니다.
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
              제출된 실명을 확인한 뒤 승인하세요. 실명이 미입력이면 승인이
              제한됩니다.
            </CardDescription>
          </div>
          <Badge className="bg-amber-100 text-amber-800 rounded-full">
            {pending.length}명
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              불러오는 중...
            </p>
          ) : pending.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              현재 승인 대기 중인 친구가 없습니다.
            </p>
          ) : (
            pending.map((member) => {
              const confirmedName = getConfirmedName(member);
              const canApprove = confirmedName.trim().length >= 2;

              return (
                <div
                  key={member.id}
                  className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {member.realName ?? "실명 미입력"}
                        </p>
                        {member.realName ? (
                          <Badge className="bg-emerald-100 text-emerald-700 text-[10px]">
                            실명 제출됨
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-100 text-rose-700 text-[10px] gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            <span>실명 미입력</span>
                          </Badge>
                        )}
                        {member.relation && (
                          <Badge variant="outline" className="text-[10px]">
                            {member.relation}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {member.email ?? member.id} · 구글 계정명:{" "}
                        {member.name ?? "-"} · 가입일{" "}
                        {formatDate(member.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end gap-2 pt-1">
                    <div className="flex-1 space-y-1">
                      <Label
                        htmlFor={`confirm-name-${member.id}`}
                        className="text-[11px] font-semibold text-slate-600"
                      >
                        승인 확정 실명 (승인 후 댓글 이름으로 고정됨)
                      </Label>
                      <Input
                        id={`confirm-name-${member.id}`}
                        type="text"
                        value={confirmedName}
                        onChange={(e) =>
                          setConfirmedNames((prev) => ({
                            ...prev,
                            [member.id]: e.target.value,
                          }))
                        }
                        placeholder="실명 2자 이상 입력 또는 확인"
                        className="h-10 rounded-xl bg-white text-base sm:text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === member.id || !canApprove}
                        onClick={() => void handleAction(member, "approve")}
                        className="flex-1 sm:flex-none min-h-10 h-10 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>실명으로 승인</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyId === member.id}
                        onClick={() => void handleAction(member, "delete")}
                        className="min-h-10 h-10 rounded-xl text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>삭제</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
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
              독자 서재(`/read/...`)에서 소설을 읽고 확정된 실명으로 응원 댓글을
              남길 수 있습니다.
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
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {member.approvedName ?? member.realName ?? member.name ?? "친구"}
                    </p>
                    <Badge className="bg-sky-100 text-sky-700 text-[10px]">
                      실명 확정
                    </Badge>
                    {member.relation && (
                      <Badge variant="outline" className="text-[10px]">
                        {member.relation}
                      </Badge>
                    )}
                  </div>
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
                  onClick={() => void handleAction(member, "revoke")}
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
                  {member.approvedName ?? member.realName ?? member.name ?? "작가"}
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

      <Card className="rounded-2xl border border-stone-200 bg-white ring-0">
        <CardHeader>
          <CardTitle className="font-serif text-base font-bold flex items-center gap-2 text-stone-900">
            <ShieldCheck className="h-4 w-4 text-[#1e3a5f]" />
            <span>저작권 보호 서약 · 최근 독자 열람 이력</span>
          </CardTitle>
          <CardDescription className="text-[13px]">
            무단 복제·캡처 금지 서약을 완료한 친구와 최근 열람 내역을 확인합니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <p className="text-[13px] font-semibold text-stone-700">
              저작권 서약 완료 독자 ({pledges.length}명)
            </p>
            {pledges.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-[13px] text-stone-500">
                아직 서약을 완료한 독자가 없습니다.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-stone-50/50">
                {pledges.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]"
                  >
                    <span className="font-semibold text-stone-900">
                      {p.approvedName ?? p.email ?? "독자"}{" "}
                      {p.email && (
                        <span className="font-normal text-stone-500">
                          ({p.email})
                        </span>
                      )}
                    </span>
                    <span className="text-stone-500 tabular-nums">
                      서약 완료 · {new Date(p.agreedAt).toLocaleString("ko-KR")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-semibold text-stone-700">
              최근 회차 열람 로그 ({recentReadLogs.length}건)
            </p>
            {recentReadLogs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-[13px] text-stone-500">
                아직 열람 로그가 없습니다.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-stone-50/50">
                {recentReadLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]"
                  >
                    <span className="text-stone-800">
                      <strong className="text-stone-900">{log.readerName}</strong>{" "}
                      · {log.novelTitle}{" "}
                      {log.episodeNumber ? `${log.episodeNumber}화` : ""} (
                      {log.episodeTitle})
                    </span>
                    <span className="text-stone-500 tabular-nums">
                      {new Date(log.viewedAt).toLocaleString("ko-KR")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

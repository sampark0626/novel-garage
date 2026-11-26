"use client";

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface AuthGateProps {
  requireRole: "author" | "reader";
  children: React.ReactNode;
}

export function AuthGate({ requireRole, children }: AuthGateProps) {
  const {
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
  } = useAuth();

  const [invitePassword, setInvitePassword] = useState("");
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [realNameDraft, setRealNameDraft] = useState<string | null>(null);
  const [relationDraft, setRelationDraft] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  if (isLocalDev) {
    return (
      <>
        <div className="border-b border-indigo-100 bg-indigo-50/70 px-4 py-1.5 text-center text-[11px] font-medium text-indigo-800">
          🔒 로컬 개발 모드 · Netlify 배포 후 Google 로그인 + 실명 승인 게이트가
          동작합니다
        </div>
        {children}
      </>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <Card className="w-full max-w-md rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
          <CardContent className="p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              로그인 상태를 확인하고 있어요...
            </p>
            <p className="text-xs text-slate-400">잠시만 기다려 주세요.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (inviteToken) {
    async function handleInviteSubmit(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();
      if (invitePassword.length < 8) {
        setInviteError("비밀번호를 8자 이상 입력해 주세요.");
        return;
      }
      setInviteSubmitting(true);
      setInviteError(null);
      try {
        await acceptInviteWithPassword(invitePassword);
      } catch (err) {
        setInviteError(
          err instanceof Error ? err.message : "초대 수락에 실패했습니다."
        );
      } finally {
        setInviteSubmitting(false);
      }
    }

    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <Card className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white ring-0 shadow-md">
          <CardHeader>
            <Badge className="w-fit bg-indigo-100 text-indigo-700">
              초대 수락
            </Badge>
            <CardTitle className="mt-2 text-xl font-bold text-slate-900">
              Novel Garage 초대 확인
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed text-slate-600">
              초대 링크로 접속하셨습니다. 사용할 비밀번호를 설정하면 바로
              입장할 수 있어요.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="invite-password">비밀번호 (8자 이상)</Label>
                <Input
                  id="invite-password"
                  type="password"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  placeholder="비밀번호를 입력하세요"
                  className="h-11 rounded-xl text-base sm:text-sm"
                />
              </div>
              {inviteError && (
                <p className="text-xs font-medium text-rose-600">
                  {inviteError}
                </p>
              )}
              <Button
                type="submit"
                disabled={inviteSubmitting}
                className="w-full h-10 rounded-xl font-semibold"
              >
                {inviteSubmitting ? "계정 생성 중..." : "초대 수락하고 입장하기"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    const isReader = requireRole === "reader";
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <Card className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white ring-0 shadow-md">
          <CardHeader className="space-y-2 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              {isReader ? (
                <BookOpen className="h-6 w-6" />
              ) : (
                <Lock className="h-6 w-6" />
              )}
            </span>
            <Badge
              variant="secondary"
              className="mx-auto rounded-full px-3 py-0.5 text-[11px]"
            >
              {isReader ? "친구 전용 독자 서재" : "작가 전용 창작 작업실"}
            </Badge>
            <CardTitle className="text-xl font-bold text-slate-900">
              {isReader
                ? "승인된 친구만 읽을 수 있어요"
                : "Novel Garage 작업실 로그인"}
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed text-slate-600">
              {isReader
                ? "Google 계정으로 로그인하고 본인 실명을 등록하면 작가가 승인한 뒤 연재 소설을 읽을 수 있습니다."
                : "작가(또는 보호자)용 Google 계정으로 로그인해 주세요."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {authError && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {googleEnabled ? (
              <Button
                type="button"
                size="lg"
                onClick={loginWithGoogle}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-sm shadow-indigo-200 hover:opacity-95"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Google 계정으로 로그인</span>
              </Button>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-900 space-y-1.5">
                <p className="font-bold">
                  {identityConfigured
                    ? "Google 로그인 설정이 아직 켜지지 않았습니다"
                    : "Netlify Identity가 아직 활성화되지 않았습니다"}
                </p>
                <p>
                  Netlify 대시보드 → <strong>Identity</strong> 탭에서{" "}
                  <strong>Enable Identity</strong>를 누른 뒤,{" "}
                  <strong>Registration → External providers → Google</strong>을
                  활성화해 주세요.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasAuthorRole = user.roles.includes("author");
  const hasReaderRole = hasAuthorRole || user.roles.includes("reader");

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setRefreshing(false);
    }
  }

  if (!hasReaderRole) {
    const realNameValue = realNameDraft ?? user.realName ?? "";
    const relationValue = relationDraft ?? user.relation ?? "";
    const hasSubmittedRealName = Boolean(user.realName);

    async function handleRealNameSubmit(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();
      const trimmed = realNameValue.trim();
      if (trimmed.length < 2 || trimmed.length > 20) {
        setProfileError("본인 성명(실명)을 2~20자로 정확히 입력해 주세요.");
        return;
      }
      setProfileSaving(true);
      setProfileError(null);
      setProfileSavedMsg(null);
      try {
        await updateRealNameProfile(trimmed, relationValue);
        setProfileSavedMsg(
          `성명(${trimmed})이 등록되었습니다. 작가의 승인을 기다려 주세요!`
        );
      } catch (err) {
        setProfileError(
          err instanceof Error ? err.message : "성명 등록에 실패했습니다."
        );
      } finally {
        setProfileSaving(false);
      }
    }

    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <Card className="w-full max-w-md rounded-3xl border border-amber-200/80 bg-white ring-0 shadow-md">
          <CardHeader className="text-center space-y-2">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock className="h-6 w-6" />
            </span>
            <Badge className="mx-auto bg-amber-100 text-amber-800 rounded-full px-3 py-0.5 text-[11px]">
              {hasSubmittedRealName ? "승인 대기 중" : "1단계 · 본인 실명 입력"}
            </Badge>
            <CardTitle className="text-xl font-bold text-slate-900">
              {hasSubmittedRealName
                ? "작가의 승인을 기다리고 있어요"
                : "입장 승인을 위해 실명을 입력해 주세요"}
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-900">{user.email ?? user.id}</strong>{" "}
              계정으로 로그인되었습니다. 악플 방지와 안전한 소설 공유를 위해
              본인 실명을 등록해야 작가가 승인할 수 있으며, 승인 후에는 등록된
              실명으로만 응원 댓글을 남길 수 있습니다.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <form
              onSubmit={handleRealNameSubmit}
              className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="real-name" className="text-xs font-semibold">
                  본인 성명 (실명) *
                </Label>
                <Input
                  id="real-name"
                  type="text"
                  required
                  maxLength={20}
                  value={realNameValue}
                  onChange={(e) => setRealNameDraft(e.target.value)}
                  placeholder="예: 홍길동"
                  className="h-11 rounded-xl bg-white text-base sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="relation" className="text-xs font-semibold">
                  소속 / 관계 (선택)
                </Label>
                <Input
                  id="relation"
                  type="text"
                  maxLength={30}
                  value={relationValue}
                  onChange={(e) => setRelationDraft(e.target.value)}
                  placeholder="예: 5학년 2반 친구, 사촌"
                  className="h-11 rounded-xl bg-white text-base sm:text-sm"
                />
              </div>

              {profileError && (
                <p className="text-xs font-medium text-rose-600">
                  {profileError}
                </p>
              )}

              {(profileSavedMsg || hasSubmittedRealName) && (
                <div className="flex items-start gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    {profileSavedMsg ??
                      `등록된 실명: ${user.realName}${user.relation ? ` (${user.relation})` : ""}`}
                  </span>
                </div>
              )}

              <Button
                type="submit"
                variant={hasSubmittedRealName ? "outline" : "default"}
                disabled={profileSaving}
                className="w-full h-10 rounded-xl font-semibold"
              >
                <UserCheck className="h-4 w-4" />
                <span>
                  {profileSaving
                    ? "저장 중..."
                    : hasSubmittedRealName
                      ? "실명 정보 수정하기"
                      : "실명 등록하고 승인 요청하기"}
                </span>
              </Button>
            </form>

            <div className="space-y-2 pt-1">
              <Button
                type="button"
                size="lg"
                disabled={refreshing || !hasSubmittedRealName}
                onClick={() => void handleRefresh()}
                className="w-full h-11 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
              >
                <RefreshCw
                  className={cn("h-4 w-4", refreshing && "animate-spin")}
                />
                <span>{refreshing ? "확인 중..." : "승인 확인하기"}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void logout()}
                className="w-full h-10 rounded-xl text-xs font-semibold text-slate-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>다른 계정으로 로그인 (로그아웃)</span>
              </Button>
              <p className="text-[11px] text-center text-slate-400">
                역할(승인) 변경은 다음 로그인 또는 승인 확인하기(세션
                새로고침) 후 반영됩니다.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (requireRole === "author" && !hasAuthorRole) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <Card className="w-full max-w-md rounded-3xl border border-slate-200 bg-white ring-0 shadow-md">
          <CardHeader className="text-center space-y-2">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Lock className="h-6 w-6" />
            </span>
            <CardTitle className="text-xl font-bold text-slate-900">
              이 공간은 작가 전용 창고입니다
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed text-slate-600">
              현재 로그인한 계정(
              <strong className="text-slate-900">
                {user.approvedName ?? user.email ?? user.id}
              </strong>
              )은 친구(독자) 권한으로 등록되어 있어 작업실에는 들어갈 수
              없습니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/read/sample-novel"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full h-11 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
              )}
            >
              <BookOpen className="h-4 w-4" />
              <span>독자 서재로 이동하기</span>
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={refreshing}
                onClick={() => void handleRefresh()}
                className="h-10 rounded-xl text-xs font-semibold"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
                />
                <span>세션 새로고침</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => void logout()}
                className="h-10 rounded-xl text-xs font-semibold text-slate-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>로그아웃</span>
              </Button>
            </div>
            <p className="text-[11px] text-center text-slate-400">
              역할(권한) 변경은 다음 로그인 또는 세션 새로고침 시 반영됩니다.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

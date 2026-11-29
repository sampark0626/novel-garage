"use client";

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface AuthGateProps {
  requireRole: "author" | "reader";
  children: React.ReactNode;
}

function SketchShowcase({ caption }: { caption: string }) {
  return (
    <figure className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/writing-room-sketch.png"
        alt="준선이의 소설 집필실 스케치"
        className="w-full aspect-[4/3] object-contain"
      />
      <figcaption className="mt-4 border-t border-stone-100 pt-3 font-serif text-[13px] text-stone-600 text-center">
        {caption}
      </figcaption>
    </figure>
  );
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
        <div className="border-b border-stone-200 bg-stone-100 px-4 py-1.5 text-center text-[13px] font-medium text-stone-700">
          로컬 개발 모드 · Netlify 배포 후 Google 로그인과 실명 승인 게이트가 동작합니다
        </div>
        {children}
      </>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-2">
          <p className="text-base font-semibold text-stone-800">
            로그인 상태를 확인하고 있습니다
          </p>
          <p className="text-sm text-stone-500">잠시만 기다려 주세요.</p>
        </div>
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
      <div className="min-h-[75vh] max-w-4xl mx-auto px-4 sm:px-6 py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-12 items-center">
          <SketchShowcase caption="준선이의 소설 집필실 · 초대 입장" />
          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-900">
                초대 확인
              </h1>
              <p className="text-[15px] leading-relaxed text-stone-600">
                초대 링크로 접속하셨습니다. 사용할 비밀번호를 설정하면 바로 입장할 수 있습니다.
              </p>
            </div>
            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="invite-password" className="text-sm font-semibold">
                  비밀번호 (8자 이상)
                </Label>
                <Input
                  id="invite-password"
                  type="password"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  placeholder="비밀번호를 입력하세요"
                  className="h-11 rounded-xl bg-white text-base sm:text-sm"
                />
              </div>
              {inviteError && (
                <p className="text-[13px] font-medium text-rose-600">
                  {inviteError}
                </p>
              )}
              <Button
                type="submit"
                disabled={inviteSubmitting}
                className="w-full h-11 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
              >
                {inviteSubmitting ? "계정 생성 중..." : "초대 수락하고 입장하기"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    const isReader = requireRole === "reader";
    return (
      <div className="min-h-[78vh] max-w-4xl mx-auto px-4 sm:px-6 py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-12 items-center">
          <SketchShowcase
            caption={
              isReader
                ? "준선이의 독자 서재 · 초대한 친구에게 열리는 책장"
                : "준선이의 소설 집필실 · 이야기가 태어나는 책상"
            }
          />

          <div className="space-y-6">
            <div className="space-y-3">
              <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
                {isReader ? "준선이의 독자 서재" : "준선이의 소설 집필실"}
              </h1>
              <p className="text-[15px] leading-relaxed text-stone-600">
                {isReader
                  ? "Google 계정으로 로그인하고 실명을 등록하면 작가 승인 후 연재 중인 소설을 읽을 수 있습니다."
                  : "장편 소설을 쓰고 아이디어·로케 사진·웹툰 연습·독후감을 한곳에 모으는 준선이만의 집필 공간입니다."}
              </p>
            </div>

            {authError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {googleEnabled ? (
              <div className="space-y-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={loginWithGoogle}
                  className="w-full h-12 rounded-xl bg-[#1e3a5f] text-white text-sm font-semibold hover:bg-[#162c49] transition-colors duration-200"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Google 계정으로 입장하기</span>
                </Button>
                <p className="text-[13px] text-stone-500">
                  {isReader
                    ? "처음 방문한 친구는 로그인 후 성명 입력 및 작가 승인이 필요합니다."
                    : "허용된 작가 또는 보호자 Google 계정으로 입장합니다."}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-[13px] leading-relaxed text-amber-950 space-y-1.5">
                <p className="font-semibold">
                  {identityConfigured
                    ? "Google 로그인 설정이 아직 켜지지 않았습니다"
                    : "Netlify Identity가 아직 활성화되지 않았습니다"}
                </p>
                <p>
                  Netlify 대시보드의 Identity 설정에서 Google 외부 로그인을 활성화해 주세요.
                </p>
              </div>
            )}
          </div>
        </div>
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
          `성명(${trimmed})이 등록되었습니다. 작가의 승인을 기다려 주세요.`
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
      <div className="min-h-[78vh] max-w-4xl mx-auto px-4 sm:px-6 py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-12 items-center">
          <SketchShowcase caption="준선이의 독자 서재 · 실명 확인 절차" />

          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                {hasSubmittedRealName
                  ? "작가의 승인을 기다리고 있습니다"
                  : "입장 승인을 위해 실명을 입력해 주세요"}
              </h1>
              <p className="text-sm leading-relaxed text-stone-600">
                <strong className="text-stone-900">{user.email ?? user.id}</strong>{" "}
                계정으로 로그인되었습니다. 본인 실명을 등록해야 작가가 승인할 수 있으며, 승인 후에는 등록된 실명으로 응원 댓글을 남길 수 있습니다.
              </p>
            </div>

            <form
              onSubmit={handleRealNameSubmit}
              className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5"
            >
              <div className="space-y-1.5">
                <Label htmlFor="real-name" className="text-[13px] font-semibold">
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
                  className="h-11 rounded-xl bg-stone-50 text-base sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="relation" className="text-[13px] font-semibold">
                  소속 / 관계 (선택)
                </Label>
                <Input
                  id="relation"
                  type="text"
                  maxLength={30}
                  value={relationValue}
                  onChange={(e) => setRelationDraft(e.target.value)}
                  placeholder="예: 5학년 2반 친구, 사촌"
                  className="h-11 rounded-xl bg-stone-50 text-base sm:text-sm"
                />
              </div>

              {profileError && (
                <p className="text-[13px] font-medium text-rose-600">
                  {profileError}
                </p>
              )}

              {(profileSavedMsg || hasSubmittedRealName) && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-900">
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
                className={cn(
                  "w-full h-11 rounded-xl font-semibold",
                  !hasSubmittedRealName &&
                    "bg-[#1e3a5f] text-white hover:bg-[#162c49]"
                )}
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

            <div className="space-y-2">
              <Button
                type="button"
                size="lg"
                disabled={refreshing || !hasSubmittedRealName}
                onClick={() => void handleRefresh()}
                className="w-full h-11 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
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
                className="w-full h-10 rounded-xl text-[13px] font-semibold text-stone-700 bg-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>다른 계정으로 로그인 (로그아웃)</span>
              </Button>
              <p className="text-[13px] text-center text-stone-500">
                승인 완료 후에는 승인 확인하기를 눌러 바로 입장하세요.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (requireRole === "author" && !hasAuthorRole) {
    return (
      <div className="min-h-[75vh] max-w-4xl mx-auto px-4 sm:px-6 py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-12 items-center">
          <SketchShowcase caption="준선이의 독자 서재로 안내해 드릴게요" />

          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                여기는 작가 전용 집필실입니다
              </h1>
              <p className="text-[15px] leading-relaxed text-stone-600">
                현재 로그인한 계정(
                <strong className="text-stone-900">
                  {user.approvedName ?? user.email ?? user.id}
                </strong>
                )은 독자 권한으로 연결되어 있습니다. 독자 서재에서 작품을 골라 감상해 주세요.
              </p>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/read"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "w-full h-11 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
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
                  className="h-10 rounded-xl bg-white text-[13px] font-semibold"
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
                  className="h-10 rounded-xl text-[13px] font-semibold text-stone-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>로그아웃</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

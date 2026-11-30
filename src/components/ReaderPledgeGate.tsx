"use client";

import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PLEDGE_ITEMS = [
  "작품의 본문과 표지 일러스트의 저작권은 모두 지은이에게 있습니다.",
  "본문 내용을 복사·캡처해 외부에 공유하거나 재배포하지 않겠습니다.",
  "작품 내용을 AI 모델 학습이나 무단 2차 창작에 사용하지 않겠습니다.",
  "열람 화면에는 유출 방지를 위해 내 실명 워터마크와 열람 기록이 남습니다.",
] as const;

export function ReaderPledgeGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLocalDev } = useAuth();
  const isAuthorOrLocal =
    isLocalDev || Boolean(user?.roles.includes("author"));

  const [checking, setChecking] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [checkedBox, setCheckedBox] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthorOrLocal || !user) return;
    let active = true;
    const storageKey = `novel-garage-pledge-v1-${user.id}`;

    async function verifyPledge() {
      await Promise.resolve();
      if (!active) return;

      try {
        if (window.sessionStorage.getItem(storageKey) === "1") {
          setAgreed(true);
          setChecking(false);
          return;
        }
      } catch {
        // Ignore sessionStorage errors
      }

      try {
        const res = await fetch("/api/ip/pledge", { cache: "no-store" });
        const data = (await res.json()) as { agreed?: boolean };
        if (!active) return;
        if (res.ok && data.agreed) {
          try {
            window.sessionStorage.setItem(storageKey, "1");
          } catch {
            // Ignore
          }
          setAgreed(true);
        }
      } catch {
        // On transient error keep gate visible so reader can submit or retry
      } finally {
        if (active) setChecking(false);
      }
    }

    void verifyPledge();
    return () => {
      active = false;
    };
  }, [isAuthorOrLocal, user]);

  if (isAuthorOrLocal || !user || agreed) {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
        독자 서재 입장 안내를 확인하고 있습니다...
      </div>
    );
  }

  const readerName =
    user.approvedName ?? user.realName ?? user.fullName ?? user.email ?? "독자";

  async function handleAccept() {
    if (!checkedBox || !user) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/ip/pledge", { method: "POST" });
      const data = (await res.json()) as { agreed?: boolean; error?: string };
      if (!res.ok || !data.agreed) {
        setError(data.error ?? "서약 저장에 실패했습니다. 다시 시도해 주세요.");
        return;
      }
      try {
        window.sessionStorage.setItem(`novel-garage-pledge-v1-${user.id}`, "1");
      } catch {
        // Ignore
      }
      setAgreed(true);
    } catch {
      setError("네트워크 오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="py-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 items-center">
        <figure className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/writing-room-sketch.png"
            alt="준선이의 소설 집필실 스케치"
            className="w-full aspect-[4/3] object-contain"
          />
          <figcaption className="mt-3 border-t border-stone-100 pt-3 font-serif text-[13px] text-stone-600 text-center">
            초대받은 친구와 함께 소중히 지키는 창작 공간
          </figcaption>
        </figure>

        <div className="space-y-5">
          <div className="space-y-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              저작권 보호 서약 안내
            </h1>
            <p className="text-sm leading-relaxed text-stone-600">
              <strong className="text-stone-900">{readerName}</strong> 님, 초대된
              서재에 오신 것을 환영합니다. 작가의 소중한 원고를 보호하기 위해
              처음 1회 아래 내용을 확인해 주세요.
            </p>
          </div>

          <ul className="space-y-2.5 rounded-2xl border border-stone-200 bg-white p-4 text-[13px] leading-relaxed text-stone-700">
            {PLEDGE_ITEMS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#1e3a5f] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <label className="flex items-start gap-2.5 cursor-pointer rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800">
            <input
              type="checkbox"
              checked={checkedBox}
              onChange={(e) => setCheckedBox(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1e3a5f]"
            />
            <span className="font-medium">
              위 내용을 모두 이해했으며 무단 복사·캡처 공유·재배포를 하지 않겠습니다.
            </span>
          </label>

          {error && (
            <p className="text-[13px] font-medium text-rose-600">{error}</p>
          )}

          <Button
            type="button"
            size="lg"
            disabled={!checkedBox || submitting}
            onClick={() => void handleAccept()}
            className={cn(
              "w-full h-11 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]",
              (!checkedBox || submitting) && "opacity-60"
            )}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {submitting ? "확인 저장 중..." : "동의하고 독자 서재 입장하기"}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { LogOut } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@/components/ui/button";

export function UserStatusBadge() {
  const { isLocalDev, user, logout } = useAuth();

  if (isLocalDev) {
    return (
      <span className="hidden sm:inline text-[13px] font-medium text-stone-500">
        로컬 미리보기
      </span>
    );
  }

  if (!user) return null;

  const isAuthor = user.roles.includes("author");
  const displayName =
    user.approvedName ?? user.realName ?? user.fullName ?? user.email;

  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] font-semibold text-[#1e3a5f]">
        {isAuthor ? "작가" : "독자"}
      </span>
      <span className="max-w-24 sm:max-w-32 truncate text-[13px] font-medium text-stone-700">
        {displayName}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => void logout()}
        title="로그아웃"
        aria-label="로그아웃"
        className="text-stone-500 hover:text-stone-900"
      >
        <LogOut className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

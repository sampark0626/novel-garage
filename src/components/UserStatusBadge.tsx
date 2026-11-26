"use client";

import { LogOut } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function UserStatusBadge() {
  const { isLocalDev, user, logout } = useAuth();

  if (isLocalDev) {
    return (
      <Badge variant="outline" className="rounded-full text-[10px] text-slate-500">
        로컬 미리보기
      </Badge>
    );
  }

  if (!user) return null;

  const isAuthor = user.roles.includes("author");
  const displayName =
    user.approvedName ?? user.realName ?? user.fullName ?? user.email;

  return (
    <div className="flex items-center gap-1.5">
      <Badge
        className={
          isAuthor
            ? "bg-indigo-100 text-indigo-700 text-[10px]"
            : "bg-sky-100 text-sky-700 text-[10px]"
        }
      >
        {isAuthor ? "작가" : "친구"}
      </Badge>
      <span className="max-w-20 sm:max-w-28 truncate text-[11px] font-medium text-slate-600">
        {displayName}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => void logout()}
        title="로그아웃"
        className="text-slate-400 hover:text-slate-700"
      >
        <LogOut className="h-3 w-3" />
      </Button>
    </div>
  );
}

"use client";

import { BookOpen, Sparkles } from "lucide-react";
import Link from "next/link";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthProvider";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background px-4 py-12">
      <AuthGate requireRole="reader">
        <div className="max-w-md mx-auto pt-12">
          <Card className="rounded-3xl border border-indigo-100 bg-white ring-0 shadow-md text-center">
            <CardHeader>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Sparkles className="h-6 w-6" />
              </span>
              <CardTitle className="mt-2 text-xl font-bold">
                로그인 완료!
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-slate-600">
                {user?.email ?? "로컬 모드"} 계정으로 확인되었습니다.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  href="/read/sample-novel"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "rounded-xl bg-indigo-600 text-white font-semibold"
                  )}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>독자 서재로 이동</span>
                </Link>
                <Link
                  href="/"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-xl"
                  )}
                >
                  작가 작업실로 이동
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </AuthGate>
    </div>
  );
}

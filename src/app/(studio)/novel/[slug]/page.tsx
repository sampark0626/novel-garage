import { Suspense } from "react";
import { NovelManageClient } from "@/components/NovelManageClient";
import { Card, CardContent } from "@/components/ui/card";

async function NovelManageContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <NovelManageClient slug={slug} />;
}

export default function NovelManagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
          <CardContent className="p-8 text-sm text-slate-500">
            작품 정보를 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <NovelManageContent params={params} />
    </Suspense>
  );
}

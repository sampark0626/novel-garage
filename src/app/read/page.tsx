import { Suspense } from "react";
import { ReadLibraryClient } from "@/components/ReadLibraryClient";

export default function ReadLibraryPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-sm text-stone-500">
          준선이의 독자 서재를 여는 중입니다...
        </div>
      }
    >
      <ReadLibraryClient />
    </Suspense>
  );
}

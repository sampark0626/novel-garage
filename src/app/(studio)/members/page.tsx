import { Users } from "lucide-react";
import { MembersManager } from "@/components/MembersManager";
import { Separator } from "@/components/ui/separator";

export default function MembersPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
          <Users className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">친구 승인 관리</h1>
          <p className="mt-1 text-sm text-slate-600">
            Google 로그인으로 입장 요청한 친구들을 웹앱에서 바로 승인하거나
            관리할 수 있습니다.
          </p>
        </div>
      </div>

      <Separator />

      <MembersManager />
    </div>
  );
}

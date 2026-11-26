"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyShareLinkButtonProps {
  path?: string;
  className?: string;
}

export function CopyShareLinkButton({
  path,
  className,
}: CopyShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      const targetUrl = path
        ? `${window.location.origin}${path}`
        : window.location.href;
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={handleCopy}
      className={cn(
        "rounded-xl bg-white border-slate-200 px-4 py-2.5 h-auto font-semibold text-slate-700 hover:bg-slate-50",
        copied && "border-emerald-300 bg-emerald-50 text-emerald-700",
        className
      )}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-600" />
          <span>링크 복사 완료!</span>
        </>
      ) : (
        <>
          <Link2 className="h-4 w-4 text-indigo-600" />
          <span>친구에게 공유 링크 복사</span>
        </>
      )}
    </Button>
  );
}

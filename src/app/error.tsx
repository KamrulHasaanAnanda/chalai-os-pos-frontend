"use client";
// Error boundaries must be Client Components. Shown when the API is unreachable or answers unexpectedly. With no
// internet it points to the offline till, which keeps working from this tablet's saved copy.

import Link from "next/link";
import { CloudOff, LoaderCircle, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { probe, useOutbox } from "@/lib/offline/outbox";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations("error");
  const tCommon = useTranslations("common");
  const { online } = useOutbox();
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (process.env.CHALAI_DEMO !== "1") void probe();
  }, []);
  const tryAgain = () => {
    setRetrying(true);
    Promise.resolve(retry()).finally(() => setRetrying(false));
  };
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center bg-gradient-to-b from-zinc-50 to-background px-4 py-16">
      <section
        role="alert"
        className="w-full max-w-md rounded-2xl border bg-card px-6 py-8 text-center shadow-sm"
      >
        <span
          aria-hidden
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-700"
        >
          <CloudOff className="size-7" />
        </span>
        <h1 className="mt-5 font-heading text-[20px] font-semibold tracking-tight">
          {online ? t("title") : tCommon("offlineTitle")}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          {online ? t("body") : t("offlineBody")}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {!online && (
            <Link href="/offline" className={buttonVariants({ variant: "default", size: "lg", className: "gap-2" })}>
              {tCommon("openTill")}
            </Link>
          )}
          <button
            type="button"
            disabled={retrying}
            onClick={tryAgain}
            className={buttonVariants({ variant: online ? "default" : "outline", size: "lg", className: "gap-2" })}
          >
            {retrying ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
            {tCommon("retry")}
          </button>
          <button
            type="button"
            disabled={retrying}
            onClick={() => window.location.reload()}
            className={buttonVariants({ variant: "outline", size: "lg", className: "gap-2" })}
          >
            <RefreshCw className="size-4" aria-hidden />
            {tCommon("reloadPage")}
          </button>
        </div>
      </section>
    </main>
  );
}

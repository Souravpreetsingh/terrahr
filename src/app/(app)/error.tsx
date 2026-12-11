"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-8 text-center soft-shadow">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-error-container/50 text-error">
          <Icon name="potted_plant" size={28} />
        </div>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-error">
          Something needs a little care
        </p>
        <h1 className="mt-2 font-headline text-2xl font-bold text-on-surface">
          We couldn&apos;t finish loading this page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          {error.message || "An unexpected error interrupted the request."}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-on-primary-fixed-variant"
          >
            <Icon name="refresh" className="!text-[18px]" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-outline-variant/60 bg-surface-container-lowest px-5 text-sm font-semibold text-primary hover:bg-surface-container-low"
          >
            <Icon name="home" className="!text-[18px]" />
            Go home
          </Link>
        </div>
        {error.digest ? (
          <p className="mt-4 text-[10px] text-on-surface-variant">
            Reference: {error.digest}
          </p>
        ) : null}
      </div>
    </div>
  );
}

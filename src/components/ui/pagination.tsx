import Link from "next/link";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";

export function Pagination({
  page,
  totalPages,
  basePath,
  params,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  const hrefFor = (target: number) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value) search.set(key, value);
    }
    search.set("page", String(target));
    return `${basePath}?${search.toString()}`;
  };

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
      <p className="text-xs text-on-surface-variant">
        Page <span className="font-bold text-on-surface">{page}</span> of{" "}
        {totalPages}
      </p>
      <div className="flex items-center gap-1">
        <Link
          aria-label="Previous page"
          href={hrefFor(Math.max(1, page - 1))}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container",
            page === 1 && "pointer-events-none opacity-40",
          )}
        >
          <Icon name="chevron_left" />
        </Link>
        {pages.map((p, index) => {
          const previous = pages[index - 1];
          return (
            <span key={p} className="flex items-center">
              {previous && p - previous > 1 ? (
                <span className="px-1 text-xs text-on-surface-variant">…</span>
              ) : null}
              <Link
                href={hrefFor(p)}
                className={cn(
                  "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold",
                  p === page
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:bg-surface-container",
                )}
              >
                {p}
              </Link>
            </span>
          );
        })}
        <Link
          aria-label="Next page"
          href={hrefFor(Math.min(totalPages, page + 1))}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container",
            page === totalPages && "pointer-events-none opacity-40",
          )}
        >
          <Icon name="chevron_right" />
        </Link>
      </div>
    </div>
  );
}

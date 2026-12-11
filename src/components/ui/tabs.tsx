import Link from "next/link";
import { cn } from "@/lib/utils";

export function Tabs({
  items,
  active,
  className,
}: {
  items: { label: string; href: string; value: string; count?: number }[];
  active: string;
  className?: string;
}) {
  return (
    <nav
      className={cn(
        "no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-outline-variant/30",
        className,
      )}
      aria-label="Section tabs"
    >
      {items.map((item) => {
        const isActive = item.value === active;
        return (
          <Link
            key={item.value}
            href={item.href}
            className={cn(
              "relative whitespace-nowrap px-4 py-2.5 text-sm font-semibold transition-colors",
              isActive
                ? "text-primary after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary"
                : "text-on-surface-variant hover:text-on-surface",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span
                className={cn(
                  "ml-2 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  isActive
                    ? "bg-primary-fixed/60 text-on-primary-fixed-variant"
                    : "bg-surface-container text-on-surface-variant",
                )}
              >
                {item.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

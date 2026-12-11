"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

export type ModuleTabItem = {
  label: string;
  href: string;
  icon: string;
  exact?: boolean;
};

export function ModuleTabs({
  items,
  className,
}: {
  items: ModuleTabItem[];
  className?: string;
}) {
  const pathname = usePathname();
  const active = items
    .filter(
      (item) =>
        pathname === item.href ||
        (!item.exact && pathname.startsWith(`${item.href}/`)),
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav
      aria-label="Module sections"
      className={cn(
        "no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-[14px] border border-outline-variant/20 bg-surface-container-lowest p-1.5 soft-shadow",
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-[10px] px-3.5 text-xs font-bold transition-colors",
              isActive
                ? "bg-primary-fixed/55 text-on-primary-fixed-variant"
                : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
            )}
          >
            <Icon
              name={item.icon}
              filled={isActive}
              className="!text-[17px]"
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

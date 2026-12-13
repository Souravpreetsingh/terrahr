"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn, avatarStyle, initials } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";
import { logoutAction } from "@/lib/actions/auth";
import {
  employeeNav,
  employeeQuickActions,
  hrNav,
  hrQuickActions,
  hrTopLinks,
  isActivePath,
} from "./nav";

export type ShellUser = {
  name: string;
  firstName: string;
  lastName: string;
  role: "hr_admin" | "employee";
  jobTitle: string;
  department: string | null;
  avatarColor: string;
  email: string;
};

export type ShellNotification = {
  id: number;
  message: string;
  time: string;
  icon: string;
  href: string;
};

export function AppShell({
  user,
  notifications,
  children,
}: {
  user: ShellUser;
  notifications: ShellNotification[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const quickRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const isHr = user.role === "hr_admin";
  const groups = isHr ? hrNav : employeeNav;
  const quickActions = isHr ? hrQuickActions : employeeQuickActions;

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as Node;
      if (quickRef.current && !quickRef.current.contains(target)) setQuickOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
      if (bellRef.current && !bellRef.current.contains(target)) setBellOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMobileOpen(false));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <div className="flex min-h-screen bg-background text-on-surface">
      {/* Mobile backdrop */}
      {mobileOpen ? (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-inverse-surface/30 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between overflow-y-auto rounded-r-xl bg-surface-container px-4 py-6 shadow-soft transition-transform duration-300 lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:w-64 lg:translate-x-0 lg:shadow-none",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
        id="sidebar"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <Link href={isHr ? "/dashboard" : "/me/dashboard"} className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary text-on-primary shadow-sm">
                <Icon name="eco" filled />
              </div>
              <div>
                <div className="font-headline text-xl font-bold leading-tight text-primary">
                  FreelancersBix
                </div>
                <div className="text-[11px] font-semibold text-on-surface-variant">
                  {isHr ? "People & Operations" : "Self Service"}
                </div>
              </div>
            </Link>
            <button
              className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container-high lg:hidden"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <Icon name="close" />
            </button>
          </div>

          <div className="relative" ref={quickRef}>
            <button
              type="button"
              onClick={() => setQuickOpen((open) => !open)}
              className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-primary py-2.5 px-4 text-sm font-semibold text-on-primary shadow-sm transition-all hover:bg-on-primary-fixed-variant active:scale-[0.98]"
            >
              <Icon name="add" />
              <span>Quick Action</span>
              <Icon name="expand_more" className="ml-auto !text-[18px]" />
            </button>
            {quickOpen ? (
              <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-[12px] border border-outline-variant/30 bg-surface-container-lowest py-1.5 float-shadow">
                {quickActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-on-surface hover:bg-surface-container-low"
                  >
                    <Icon name={action.icon} className="!text-[18px] text-primary" />
                    {action.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <nav aria-label="Sidebar navigation" className="space-y-4">
            {groups.map((group, index) => (
              <div key={group.label ?? index} className="space-y-1">
                {group.label ? (
                  <p className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-on-surface-variant/70">
                    {group.label}
                  </p>
                ) : null}
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm transition-all duration-200 active:scale-[0.98]",
                        active
                          ? "bg-surface-container-high font-bold text-primary"
                          : "font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface",
                      )}
                    >
                      <Icon name={item.icon} filled={active} className="!text-[20px]" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="space-y-1 pt-6">
          <Link
            href={isHr ? "/support" : "/me/support"}
            className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <Icon name="help" />
            Help Center
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            >
              <Icon name="logout" />
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 w-full border-b border-outline-variant/20 bg-surface-container-low/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container lg:hidden"
                aria-label="Open navigation"
              >
                <Icon name="menu" />
              </button>
              <span className="font-headline text-lg font-bold text-primary lg:hidden">
                FreelancersBix
              </span>
              {isHr ? (
                <form action="/employees" className="relative hidden max-w-sm flex-1 sm:block">
                  <Icon
                    name="search"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                  />
                  <input
                    type="search"
                    name="q"
                    placeholder="Search employees, departments, or records…"
                    className="h-10 w-full rounded-[12px] border border-outline-variant/40 bg-surface-container-lowest pl-10 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </form>
              ) : (
                <div className="hidden text-xs font-semibold text-on-surface-variant sm:block">
                  Your people workspace, {user.firstName}.
                </div>
              )}
            </div>

            {isHr ? (
              <nav aria-label="Top navigation" className="hidden items-center gap-5 xl:flex">
                {hrTopLinks.map((link) => {
                  const active =
                    link.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname === link.href ||
                        pathname.startsWith(`${link.href}/`);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "border-b-2 pb-1 text-sm transition-colors",
                        active
                          ? "border-primary font-bold text-primary"
                          : "border-transparent font-medium text-on-surface-variant hover:text-on-surface",
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
            ) : null}

            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="relative" ref={bellRef}>
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => setBellOpen((open) => !open)}
                  className="relative rounded-lg p-2 text-on-surface-variant transition-all hover:bg-surface-container hover:text-on-surface active:scale-95"
                >
                  <Icon name="notifications" />
                  {notifications.length ? (
                    <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-error ring-2 ring-surface-container-low" />
                  ) : null}
                </button>
                {bellOpen ? (
                  <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-[12px] border border-outline-variant/30 bg-surface-container-lowest float-shadow">
                    <div className="flex items-center justify-between border-b border-outline-variant/20 px-4 py-3">
                      <p className="font-headline text-sm font-bold">Recent activity</p>
                      <span className="rounded-full bg-primary-fixed/50 px-2 py-0.5 text-[10px] font-bold text-on-primary-fixed-variant">
                        {notifications.length} new
                      </span>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.href}
                          className="flex items-start gap-3 border-b border-outline-variant/10 px-4 py-3 text-sm hover:bg-surface-container-low"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-fixed/40 text-primary">
                            <Icon name={n.icon} className="!text-[18px]" />
                          </span>
                          <span>
                            <span className="block leading-snug text-on-surface">{n.message}</span>
                            <span className="mt-0.5 block text-[11px] text-on-surface-variant">
                              {n.time}
                            </span>
                          </span>
                        </Link>
                      ))}
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-on-surface-variant">
                          You&apos;re all caught up.
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>

              <Link
                href={isHr ? "/support" : "/me/support"}
                aria-label="Help"
                className="hidden rounded-lg p-2 text-on-surface-variant hover:bg-surface-container hover:text-on-surface sm:inline-flex"
              >
                <Icon name="help" />
              </Link>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((open) => !open)}
                  className="flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-2.5 transition-all hover:bg-surface-container"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ring-2 ring-primary/20"
                    style={avatarStyle(user.avatarColor)}
                  >
                    {initials(user.firstName, user.lastName)}
                  </span>
                  <span className="hidden text-left md:block">
                    <span className="block text-xs font-bold leading-tight text-on-surface">
                      {user.name}
                    </span>
                    <span className="block text-[11px] leading-tight text-on-surface-variant">
                      {isHr ? "HR Admin" : user.jobTitle}
                    </span>
                  </span>
                  <Icon name="expand_more" className="!text-[18px] text-on-surface-variant" />
                </button>
                {profileOpen ? (
                  <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-[12px] border border-outline-variant/30 bg-surface-container-lowest py-1.5 float-shadow">
                    <div className="border-b border-outline-variant/20 px-4 py-2.5">
                      <p className="text-sm font-bold text-on-surface">{user.name}</p>
                      <p className="text-xs text-on-surface-variant">{user.email}</p>
                    </div>
                    {isHr ? (
                      <Link
                        href="/employees"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface hover:bg-surface-container-low"
                      >
                        <Icon name="badge" className="!text-[18px]" />
                        Employee directory
                      </Link>
                    ) : (
                      <Link
                        href="/me/payroll"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface hover:bg-surface-container-low"
                      >
                        <Icon name="person" className="!text-[18px]" />
                        My payroll
                      </Link>
                    )}
                    <Link
                      href={isHr ? "/attendance/shifts" : "/me/attendance"}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface hover:bg-surface-container-low"
                    >
                      <Icon name="tune" className="!text-[18px]" />
                      {isHr ? "Shift management" : "My attendance"}
                    </Link>
                    <div className="my-1 border-t border-outline-variant/20" />
                    <form action={logoutAction}>
                      <button
                        type="submit"
                        className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-error hover:bg-error-container/30"
                      >
                        <Icon name="logout" className="!text-[18px]" />
                        Sign Out
                      </button>
                    </form>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioIllustration } from "@/components/brand/studio-illustration";
import { Icon } from "@/components/ui/icon";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to FreelancersBix — the people workspace for our remote delivery team.",
};

export default async function LoginPage(props: PageProps<"/login">) {
  const params = await props.searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  // Only a session that still matches the database skips the form.
  const user = await getCurrentUser();
  if (user) {
    redirect(user.mustChangePassword ? "/change-password" : homeForRole(user.role));
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-6 lg:p-10">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-xl border border-outline-variant/30 bg-surface-container-low soft-shadow lg:grid-cols-12">
        <section className="relative hidden overflow-hidden bg-surface-container p-8 sm:p-10 lg:col-span-5 lg:block">
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-primary-fixed/40 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-12 h-64 w-64 rounded-full bg-tertiary-fixed/40 blur-2xl" />

          <div className="relative z-10 flex h-full flex-col justify-between">
            <div>
              <div className="mb-8 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary text-on-primary shadow-sm">
                  <Icon name="eco" filled />
                </div>
                <span className="font-headline text-2xl font-bold tracking-tight text-primary">
                  FreelancersBix
                </span>
              </div>

              <div className="mb-7 space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1 text-[11px] font-bold tracking-wide text-on-secondary-container">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Working worldwide since 2020
                </span>
                <h1 className="font-headline text-2xl font-bold leading-snug text-on-surface sm:text-3xl">
                  One accountable team for every job
                </h1>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  Bookkeeping, research, data, writing and admin support for clients
                  worldwide — scoped, done and checked under one roof.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-4">
              <div className="overflow-hidden rounded-lg border border-outline-variant/30 bg-surface-container-lowest soft-shadow">
                <StudioIllustration className="h-44 w-full object-cover sm:h-52" />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-on-surface-variant">
                <span className="flex items-center gap-1.5">
                  <Icon name="verified_user" className="!text-[16px] text-primary" />
                  Checked twice
                </span>
                <span>v1.0 Workspace</span>
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-center bg-surface-container-lowest p-8 sm:p-10 lg:col-span-7 lg:p-12">
          <div className="mx-auto w-full max-w-md">
            <LoginForm next={next} />
          </div>
        </section>
      </div>
    </main>
  );
}

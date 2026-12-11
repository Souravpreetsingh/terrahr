import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { buttonClass } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

export default async function AppNotFound() {
  const user = await getCurrentUser();
  const supportHref =
    user?.role === "hr_admin"
      ? "/support/tickets/new"
      : "/me/support/tickets/new";
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-lg rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-10 text-center soft-shadow">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-fixed/50 text-primary">
          <Icon name="trail_length" size={30} />
        </div>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
          404 · Off the trail
        </p>
        <h1 className="mt-2 font-headline text-3xl font-bold text-on-surface">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          The record may have moved or the link might be incomplete. Use the
          navigation to keep going, or head back to your workspace.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/" className={buttonClass("primary", "lg")}>
            <Icon name="home" className="!text-[18px]" />
            Back to workspace
          </Link>
          <Link href={supportHref} className={buttonClass("secondary", "lg")}>
            <Icon name="support_agent" className="!text-[18px]" />
            Report a link
          </Link>
        </div>
      </div>
    </div>
  );
}

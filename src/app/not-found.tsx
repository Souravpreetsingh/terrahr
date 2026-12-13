import Link from "next/link";
import { Icon } from "@/components/ui/icon";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-8 text-center soft-shadow">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-fixed/50 text-primary">
          <Icon name="forest" size={28} />
        </div>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
          404 · Off the trail
        </p>
        <h1 className="mt-2 font-headline text-3xl font-bold text-on-surface">
          This path hasn&apos;t been planted yet
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          The page you&apos;re looking for may have moved, or the link might be
          incomplete. Let&apos;s get you back to solid ground.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-on-primary-fixed-variant"
          >
            <Icon name="home" className="!text-[18px]" />
            Back to FreelancersBix
          </Link>
          <Link
            href="/login"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] border border-outline-variant/60 bg-surface-container-lowest px-5 text-sm font-semibold text-primary hover:bg-surface-container-low"
          >
            <Icon name="login" className="!text-[18px]" />
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}

"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  changePasswordAction,
  logoutAction,
  type ChangePasswordState,
} from "@/lib/actions/auth";
import { Icon } from "@/components/ui/icon";

const inputClass =
  "w-full rounded-[12px] border border-outline-variant/60 bg-surface-container-low py-3 pl-11 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-primary px-5 py-3.5 text-sm font-semibold text-on-primary shadow-sm transition-all duration-200 hover:bg-on-primary-fixed-variant active:scale-[0.99] disabled:opacity-70"
    >
      <span>{pending ? "Saving…" : "Set my password"}</span>
      {pending ? (
        <Icon name="progress_activity" className="animate-spin !text-[18px]" />
      ) : (
        <Icon name="lock" className="!text-[18px]" />
      )}
    </button>
  );
}

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, formAction] = useActionState<ChangePasswordState, FormData>(
    changePasswordAction,
    {},
  );

  return (
    <div className="w-full max-w-md">
      <div className="mb-7">
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/40 px-3 py-1 text-[11px] font-bold tracking-wide text-on-primary-fixed-variant">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          First sign-in
        </span>
        <h2 className="font-headline text-3xl font-bold text-on-surface">
          Choose your password
        </h2>
        <p className="mt-1.5 text-sm text-on-surface-variant">
          You signed in as <span className="font-semibold text-on-surface">{email}</span>{" "}
          with a temporary password. Replace it before continuing.
        </p>
      </div>

      {state.error ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-[12px] border border-error/20 bg-error-container/50 px-4 py-3 text-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 !text-[18px]" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        <div>
          <label htmlFor="currentPassword" className="mb-1.5 block text-sm font-semibold text-on-surface">
            Temporary password
          </label>
          <div className="relative">
            <Icon
              name="key"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              placeholder="The password HR shared with you"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="newPassword" className="mb-1.5 block text-sm font-semibold text-on-surface">
            New password
          </label>
          <div className="relative">
            <Icon
              name="lock"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              placeholder="At least 12 characters"
              className={inputClass}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-on-surface-variant">
            Use at least 12 characters with letters and numbers.
          </p>
        </div>

        <div>
          <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-on-surface">
            Confirm new password
          </label>
          <div className="relative">
            <Icon
              name="verified_user"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              placeholder="Enter it again"
              className={inputClass}
            />
          </div>
        </div>

        <SubmitButton />
      </form>

      <div className="mt-5 flex items-center justify-between text-xs text-on-surface-variant">
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="font-semibold text-primary hover:underline">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

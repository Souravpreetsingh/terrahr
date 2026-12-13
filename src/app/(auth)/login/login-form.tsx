"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { loginAction, type LoginState } from "@/lib/actions/auth";
import { Icon } from "@/components/ui/icon";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-primary px-5 py-3.5 text-sm font-semibold text-on-primary shadow-sm transition-all duration-200 hover:bg-on-primary-fixed-variant active:scale-[0.99] disabled:opacity-70"
    >
      <span>{pending ? "Signing in…" : "Sign In"}</span>
      {pending ? (
        <Icon name="progress_activity" className="animate-spin !text-[18px]" />
      ) : (
        <Icon name="arrow_forward" className="!text-[18px]" />
      )}
    </button>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState<LoginState, FormData>(loginAction, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);

  return (
    <div className="w-full max-w-md">
      <div className="mb-6 flex items-center gap-3 lg:hidden">
        <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary text-on-primary shadow-sm">
          <Icon name="eco" filled />
        </div>
        <div>
          <div className="font-headline text-xl font-bold leading-tight text-primary">
            FreelancersBix
          </div>
          <div className="text-[11px] font-semibold text-on-surface-variant">
            People &amp; Operations
          </div>
        </div>
      </div>
      <div className="mb-7">
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/40 px-3 py-1 text-[11px] font-bold tracking-wide text-on-primary-fixed-variant">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Unified workspace
        </span>
        <h2 className="font-headline text-3xl font-bold text-on-surface">Welcome back</h2>
        <p className="mt-1.5 text-sm text-on-surface-variant">
          Sign in to your FreelancersBix account to continue.
        </p>
      </div>

      {state.error ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-[12px] border border-error/20 bg-error-container/50 px-4 py-3 text-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 !text-[18px]" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-on-surface">
            Work Email
          </label>
          <div className="relative">
            <Icon
              name="mail"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@freelancersbix.com"
              className="w-full rounded-[12px] border border-outline-variant/60 bg-surface-container-low py-3 pl-11 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-on-surface">
            Password
          </label>
          <div className="relative">
            <Icon
              name="lock"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              id="password"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-[12px] border border-outline-variant/60 bg-surface-container-low py-3 pl-11 pr-12 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible(!visible)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <Icon name={visible ? "visibility_off" : "visibility"} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="inline-flex cursor-pointer select-none items-center gap-2.5">
            <input
              type="checkbox"
              name="remember"
              defaultChecked
              className="h-4 w-4 cursor-pointer rounded border-outline-variant bg-surface-container-low text-primary focus:ring-primary/30"
            />
            <span className="text-sm text-on-surface-variant">Remember me</span>
          </label>
          <Link
            href="mailto:info@freelancersbix.com?subject=Password%20reset"
            className="text-sm font-semibold text-primary hover:text-on-primary-fixed-variant"
          >
            Forgot password?
          </Link>
        </div>

        <SubmitButton />
      </form>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-on-surface-variant">
        Access is managed by People &amp; Operations.{" "}
        <a
          href="mailto:info@freelancersbix.com"
          className="font-semibold text-primary hover:underline"
        >
          Contact us
        </a>
      </p>
    </div>
  );
}

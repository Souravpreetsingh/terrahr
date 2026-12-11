"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function SubmitButton({
  label,
  pendingLabel = "Saving…",
  icon = "check",
  size = "lg",
  className,
}: {
  label: string;
  pendingLabel?: string;
  icon?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", size, className)}>
      <Icon
        name={pending ? "progress_activity" : icon}
        className={pending ? "animate-spin !text-[18px]" : "!text-[18px]"}
      />
      {pending ? pendingLabel : label}
    </button>
  );
}

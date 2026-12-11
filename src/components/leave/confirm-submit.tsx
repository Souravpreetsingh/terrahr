"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function ConfirmSubmit({
  label = "Cancel request",
  confirmLabel = "Yes, cancel",
  className,
}: {
  label?: string;
  confirmLabel?: string;
  className?: string;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={buttonClass("ghost", "sm", className)}
      >
        <Icon name="close" className="!text-[16px]" />
        {label}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="submit"
        className={buttonClass("danger", "sm")}
      >
        {confirmLabel}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className={buttonClass("ghost", "sm")}
      >
        Keep
      </button>
    </span>
  );
}

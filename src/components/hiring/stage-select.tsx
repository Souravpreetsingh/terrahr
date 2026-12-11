"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  updateCandidateStageAction,
  type CandidateStage,
} from "@/lib/actions/hiring";
import { Select } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const stages: { value: CandidateStage; label: string }[] = [
  { value: "applied", label: "Applied" },
  { value: "screening", label: "Screening" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "hired", label: "Hired" },
  { value: "rejected", label: "Rejected" },
];

export function StageSelect({
  candidateId,
  stage,
  className,
}: {
  candidateId: number;
  stage: CandidateStage;
  className?: string;
}) {
  const [current, setCurrent] = useState<CandidateStage>(stage);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleChange(next: CandidateStage) {
    const previous = current;
    setCurrent(next);
    setError("");
    startTransition(async () => {
      try {
        await updateCandidateStageAction(candidateId, next);
        router.refresh();
      } catch {
        setCurrent(previous);
        setError("Could not update stage.");
      }
    });
  }

  return (
    <div className={cn("relative min-w-[132px]", className)}>
      <Select
        aria-label="Change candidate stage"
        value={current}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value as CandidateStage)}
        className="h-9 !py-0 pr-8 text-xs font-bold"
      >
        {stages.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <Icon
        name={pending ? "progress_activity" : "expand_more"}
        className={cn(
          "pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant !text-[18px]",
          pending && "animate-spin",
        )}
      />
      {error ? (
        <p className="absolute left-0 top-full mt-0.5 whitespace-nowrap text-[10px] font-semibold text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

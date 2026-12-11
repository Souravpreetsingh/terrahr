import { withdrawExpenseAction } from "@/lib/actions/expenses";
import { Icon } from "@/components/ui/icon";

export function WithdrawClaim({
  claimId,
  status,
}: {
  claimId: number;
  status: string;
}) {
  if (status !== "pending" && status !== "draft") return null;

  const isDraft = status === "draft";

  return (
    <details className="group relative inline-block text-left">
      <summary className="flex cursor-pointer list-none items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-on-surface-variant hover:bg-surface-container hover:text-error [&::-webkit-details-marker]:hidden">
        <Icon name={isDraft ? "delete" : "undo"} className="!text-[14px]" />
        {isDraft ? "Delete" : "Withdraw"}
      </summary>
      <div className="mt-1.5 w-56 rounded-[10px] border border-outline-variant/30 bg-surface-container-lowest p-3 shadow-lg">
        <p className="text-[11px] leading-relaxed text-on-surface-variant">
          {isDraft
            ? "This draft will be permanently deleted."
            : "Your pending claim will be withdrawn and marked rejected with the note “Withdrawn by employee”."}
        </p>
        <form action={withdrawExpenseAction} className="mt-2.5">
          <input type="hidden" name="claimId" value={claimId} />
          <input type="hidden" name="returnTo" value="/me/expenses/claims" />
          <button
            type="submit"
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-error px-2.5 text-[11px] font-bold text-on-error hover:bg-on-error-container"
          >
            <Icon name="check" className="!text-[14px]" />
            {isDraft ? "Delete draft" : "Confirm withdrawal"}
          </button>
        </form>
      </div>
    </details>
  );
}

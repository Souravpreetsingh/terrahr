import { Icon } from "@/components/ui/icon";

export function QuickDecision({
  action,
  redirectTo,
}: {
  action: (formData: FormData) => Promise<void>;
  redirectTo: string;
}) {
  return (
    <form action={action} className="flex items-center justify-end gap-1">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <button
        type="submit"
        name="decision"
        value="approved"
        title="Approve request"
        aria-label="Approve request"
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-fixed/50 text-primary transition-colors hover:bg-primary-fixed"
      >
        <Icon name="check" className="!text-[17px]" />
      </button>
      <button
        type="submit"
        name="decision"
        value="rejected"
        title="Reject request"
        aria-label="Reject request"
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-error-container/50 text-error transition-colors hover:bg-error-container"
      >
        <Icon name="close" className="!text-[17px]" />
      </button>
    </form>
  );
}

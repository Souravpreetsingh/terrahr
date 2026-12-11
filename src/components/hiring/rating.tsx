import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

export function Rating({
  value,
  className,
}: {
  value?: number | null;
  className?: string;
}) {
  if (!value) {
    return <span className="text-xs text-on-surface-variant">Not rated</span>;
  }
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-label={`${value} out of 5`}
      title={`${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name="star"
          filled={star <= value}
          className={cn(
            "!text-[15px]",
            star <= value ? "text-tertiary" : "text-outline-variant",
          )}
        />
      ))}
    </span>
  );
}

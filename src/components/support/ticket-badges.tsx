import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import {
  PRIORITY_META,
  supportCategoryMeta,
} from "@/components/support/support-constants";

export function PriorityBadge({ priority }: { priority: string }) {
  const meta = PRIORITY_META[priority] ?? {
    label: priority,
    tone: "neutral" as const,
    icon: "flag",
  };
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function SupportCategoryLabel({
  category,
  className,
}: {
  category: string;
  className?: string;
}) {
  const meta = supportCategoryMeta(category);
  return (
    <span className={className ?? "inline-flex items-center gap-1.5 text-xs text-on-surface-variant"}>
      <Icon name={meta.icon} className="!text-[15px] text-on-surface-variant" />
      {category}
    </span>
  );
}

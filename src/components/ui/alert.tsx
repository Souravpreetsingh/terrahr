import { cn } from "@/lib/utils";
import { Icon } from "./icon";

const tones = {
  success: "border-primary/25 bg-primary-fixed/30 text-on-primary-fixed-variant",
  warning:
    "border-tertiary/20 bg-tertiary-fixed/40 text-on-tertiary-fixed-variant",
  danger: "border-error/20 bg-error-container/50 text-on-error-container",
  info: "border-secondary/20 bg-secondary-container/70 text-on-secondary-container",
};

const icons = {
  success: "check_circle",
  warning: "info",
  danger: "error",
  info: "lightbulb",
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[12px] border px-4 py-3 text-sm",
        tones[tone],
        className,
      )}
    >
      <Icon name={icons[tone]} className="mt-0.5" />
      <div>
        {title ? <p className="font-bold">{title}</p> : null}
        {children ? <div className="text-sm opacity-90">{children}</div> : null}
      </div>
    </div>
  );
}

import { avatarStyle, cn, initials } from "@/lib/utils";

const sizes = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

export function Avatar({
  firstName,
  lastName,
  color,
  size = "md",
  className,
  ring,
}: {
  firstName?: string | null;
  lastName?: string | null;
  color?: string | null;
  size?: keyof typeof sizes;
  className?: string;
  ring?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-extrabold tracking-wide",
        sizes[size],
        ring && "ring-2 ring-primary/20 ring-offset-2 ring-offset-surface-container-lowest",
        className,
      )}
      style={avatarStyle(color)}
      aria-hidden="true"
    >
      {initials(firstName, lastName)}
    </span>
  );
}

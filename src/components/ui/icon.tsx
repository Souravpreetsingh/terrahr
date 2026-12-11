import { cn } from "@/lib/utils";

export function Icon({
  name,
  className,
  filled,
  size,
}: {
  name: string;
  className?: string;
  filled?: boolean;
  size?: number;
}) {
  return (
    <span
      aria-hidden="true"
      data-filled={filled ? "true" : undefined}
      className={cn("material-symbols-outlined", className)}
      style={size ? { fontSize: size } : undefined}
    >
      {name}
    </span>
  );
}

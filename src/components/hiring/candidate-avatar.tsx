import { Avatar } from "@/components/ui/avatar";

const candidateColors = [
  "#4a7c59",
  "#6b7f4e",
  "#8a6f47",
  "#8a5e4b",
  "#6d5a7a",
  "#2f5d46",
  "#5d6b3f",
  "#7a5c52",
];

export function candidateColor(id: number) {
  return candidateColors[Math.abs(id) % candidateColors.length];
}

export function CandidateAvatar({
  id,
  firstName,
  lastName,
  size = "sm",
}: {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}) {
  return (
    <Avatar
      firstName={firstName}
      lastName={lastName}
      color={candidateColor(id)}
      size={size}
    />
  );
}

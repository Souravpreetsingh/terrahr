export type ParsedOffer = {
  date: string;
  designation: string;
  salary: number;
  joiningDate: string;
  employmentType: string;
  notes: string;
};

export function parseOffer(notes: string | null | undefined): ParsedOffer | null {
  const line = (notes ?? "")
    .split("\n")
    .filter((entry) => entry.startsWith("[Offer "))
    .at(-1);
  if (!line) return null;

  const header = line.match(/^\[Offer ([^\]]+)\] (.*)$/);
  if (!header) return null;

  const values: Record<string, string> = {};
  for (const part of header[2].split(" · ")) {
    const separator = part.indexOf(": ");
    if (separator === -1) continue;
    values[part.slice(0, separator)] = part.slice(separator + 2);
  }

  const salary = Number(values.CTC);
  return {
    date: header[1],
    designation: values.Designation ?? "",
    salary: Number.isFinite(salary) ? salary : 0,
    joiningDate: values.Joining ?? "",
    employmentType: values.Type ?? "full_time",
    notes: values.Notes ?? "",
  };
}

export function roleBandMidpoint(min?: number | null, max?: number | null) {
  if (min && max) return Math.round((min + max) / 2);
  return min ?? max ?? null;
}

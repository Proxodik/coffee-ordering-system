export function normalizePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const number = value.trim().replace(/[ -]/g, "");
  return /^(?:0|\+380)[0-9]{9}$/.test(number) ? number : null;
}

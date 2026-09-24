export function normalizeFirstName(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/gu, " ");
  if (!trimmed) return null;
  return [...trimmed].slice(0, 40).join("");
}

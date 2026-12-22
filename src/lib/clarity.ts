/** Номерът на проекта в Microsoft Clarity – от самия номер, адреса на проекта или целия код за вграждане. */
export function clarityIdOf(input: string | undefined): string {
  const t = (input || "").trim();
  if (/^[a-z0-9]{6,20}$/i.test(t)) return t;
  const m =
    t.match(/clarity\.ms\/tag\/([a-z0-9]{6,20})/i) ??
    t.match(/projects\/view\/([a-z0-9]{6,20})/i) ??
    t.match(/["']script["']\s*,\s*["']([a-z0-9]{6,20})["']/i);
  return m?.[1] ?? "";
}

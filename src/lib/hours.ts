/** Работно време от Настройки: по един ред, напр. „Пн–Пт 09:00–20:00“ или „Сб, Нд 08:30–18:00“. */
const DAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "нд"];
const ISO = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const LONG: Record<string, string> = { по: "пн", че: "чт", пе: "пт", съ: "сб", не: "нд" };
const dayIndex = (s: string) => {
  const d = s.toLowerCase().slice(0, 2);
  return DAYS.indexOf(LONG[d] ?? d);
};

export function openingHoursJsonLd(text: string) {
  const out: Array<{ "@type": "OpeningHoursSpecification"; dayOfWeek: string[]; opens: string; closes: string }> = [];
  for (const line of (text || "").split(/\r?\n/)) {
    const m = line.trim().match(/^(.+?)\s*:?\s+(\d{1,2})[:.](\d{2})\s*[–—-]\s*(\d{1,2})[:.](\d{2})$/);
    if (!m) continue;
    const days = new Set<number>();
    for (const part of m[1].split(",")) {
      const [from, to] = part.split(/[–—-]/).map((d) => dayIndex(d.trim()));
      if (from < 0) continue;
      const end = to === undefined ? from : to;
      if (end < from) continue;
      for (let i = from; i <= end; i++) days.add(i);
    }
    if (days.size === 0) continue;
    out.push({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [...days].sort((a, b) => a - b).map((i) => ISO[i]),
      opens: `${m[2].padStart(2, "0")}:${m[3]}`,
      closes: `${m[4].padStart(2, "0")}:${m[5]}`,
    });
  }
  return out;
}

import { getPublishedPosts, getSettings, getUpcomingEvents, getVisibleActivities, getVisibleTeam, getBlocks } from "@/lib/data";
import { faqPairs } from "@/components/site/faq";
import { excerptOf } from "@/lib/markdown";
import { formatRange } from "@/lib/format";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

/**
 * /llms.txt – кратко, фактическо описание на сайта за AI асистенти и търсачки
 * (ChatGPT, Perplexity, Gemini, Claude), по конвенцията llmstxt.org. Генерира се от базата.
 */
export async function GET() {
  const [s, acts, team, events, posts, faq] = await Promise.all([
    getSettings(), getVisibleActivities(), getVisibleTeam(), getUpcomingEvents(), getPublishedPosts(10), getBlocks("Въпроси"),
  ]);
  const lines: string[] = [];
  lines.push(`# ${s.site_name}`, "", `> ${s.meta_description}`, "");
  lines.push(`Адрес: ${s.address}. Телефон: ${s.phone}. Имейл: ${s.email}. Език на сайта: български.`, "");
  if (s.opening_hours) lines.push(`Работно време: ${s.opening_hours.split(/\r?\n/).filter(Boolean).join("; ")}.`, "");
  if (s.maps_url) lines.push(`Google Maps: ${s.maps_url}`, "");
  lines.push("## Дейности (курсове)", "");
  for (const a of acts) {
    const meta = [a.ages && `възраст: ${a.ages}`, a.format === "both" ? "индивидуално и групово" : a.format === "group" ? "групово" : "индивидуално", `цена: ${a.priceInfo || "по запитване"}`].filter(Boolean).join("; ");
    lines.push(`- [${a.name}](${SITE_URL}/deynosti/${a.slug}): ${a.tagline || excerptOf(a.description, 200)}${meta ? ` (${meta})` : ""}`);
  }
  lines.push("", "## Екип", "");
  for (const m of team) lines.push(`- ${m.name} – ${m.roleTitle}`);
  if (events.length) {
    lines.push("", "## Предстоящи събития", "");
    for (const e of events) lines.push(`- [${e.title}](${SITE_URL}/sabitiya/${e.slug}): ${formatRange(e.startsOn, e.endsOn)}${e.location ? `, ${e.location}` : ""}. ${e.excerpt}`);
  }
  if (posts.length) {
    lines.push("", "## Новини", "");
    for (const p of posts) lines.push(`- [${p.title}](${SITE_URL}/novini/${p.slug}): ${p.excerpt}`);
  }
  const pairs = faqPairs(faq);
  if (pairs.length) {
    lines.push("", "## Често задавани въпроси", "");
    for (const p of pairs) lines.push(`- ${p.q} ${p.a}`);
  }
  lines.push("", "## Страници", "");
  lines.push(`- [За нас](${SITE_URL}/za-nas)`, `- [Дейности](${SITE_URL}/deynosti)`, `- [Програма](${SITE_URL}/programa)`, `- [Събития](${SITE_URL}/sabitiya)`, `- [Новини](${SITE_URL}/novini)`, `- [Контакти](${SITE_URL}/kontakti)`, `- [Записване](${SITE_URL}/zapisvane)`, `- [Карта на сайта](${SITE_URL}/sitemap.xml)`);
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

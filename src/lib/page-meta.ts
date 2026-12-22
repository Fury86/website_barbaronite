import "server-only";
import type { Metadata } from "next";
import { getBlocks, getSettings } from "@/lib/data";
import { SITE_URL, ogImage } from "@/lib/seo";

/** Google показва около 155 знака от описанието – режем на цяла дума. */
export function clampDescription(text: string, max = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[\s,;:–-]+$/, "") + "…";
}

/**
 * Пълен комплект мета данни за публична страница: заглавие, описание, canonical и Open Graph.
 * Next не слива openGraph на страницата с този на layout-а, затова всичко се задава тук.
 */
export async function pageMeta(p: {
  path: string;
  title?: string;
  description?: string;
  image?: string | null;
  article?: { publishedTime?: string; modifiedTime?: string };
}): Promise<Metadata> {
  const [s, home] = await Promise.all([getSettings(), getBlocks("Начало")]);
  const description = clampDescription(p.description || s.meta_description);
  const og = {
    title: p.title ? `${p.title} – ${s.site_name}` : s.meta_title,
    description,
    url: `${SITE_URL}${p.path === "/" ? "" : p.path}`,
    siteName: s.site_name,
    locale: "bg_BG",
    images: [{ url: ogImage(p.image || home["home.hero.image"]), width: 1200, height: 630, alt: p.title || s.site_name }],
  };
  return {
    title: p.title ? p.title : { absolute: s.meta_title },
    description,
    alternates: { canonical: p.path },
    openGraph: p.article ? { ...og, type: "article", ...p.article } : { ...og, type: "website" },
  };
}

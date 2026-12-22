import type { Metadata } from "next";
import { getBlocks, getSettings, getVisibleActivities } from "@/lib/data";
import { SiteFooter, SiteHeader } from "@/components/site/shell";
import { CookieConsent } from "@/components/site/consent";
import { clarityIdOf } from "@/lib/clarity";
import { JsonLd, SITE_URL, ogImage, organizationJsonLd, siteIcons } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const [s, home] = await Promise.all([getSettings(), getBlocks("Начало")]);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: s.meta_title, template: `%s – ${s.site_name}` },
    description: s.meta_description,
    icons: siteIcons(),
    openGraph: {
      siteName: s.site_name,
      locale: "bg_BG",
      type: "website",
      images: [{ url: ogImage(home["home.hero.image"]), width: 1200, height: 630, alt: s.site_name }],
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, blocks, activities] = await Promise.all([getSettings(), getBlocks("Общи"), getVisibleActivities()]);
  // Структурирани данни за Google и AI търсачки: организацията (адрес, телефон, социални мрежи от настройките) и сайтът.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      organizationJsonLd(s, activities),
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: s.site_name, inLanguage: "bg", publisher: { "@id": `${SITE_URL}/#organization` } },
    ],
  };
  const clarityId = clarityIdOf(s.clarity_id);
  return (
    <div className="site">
      <JsonLd data={jsonLd} />
      <SiteHeader siteName={s.site_name} phone={s.phone} />
      <main>{children}</main>
      <SiteFooter s={s} footerText={blocks["footer.text"] || s.tagline} cookies={Boolean(clarityId)} />
      {clarityId && <CookieConsent clarityId={clarityId} />}
    </div>
  );
}

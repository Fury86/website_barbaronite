import "server-only";
import type { Activity } from "@/db";
import { openingHoursJsonLd } from "@/lib/hours";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.barbaronite.eu";
export const LOGO_URL = "https://res.cloudinary.com/dk4bzhxfg/image/upload/v1760971859/barbaronite_logo_bhkpkt.png";

/** Cloudinary трансформация върху адрес на снимка (без да дублира вече зададена). */
export function cldT(url: string, transform: string): string {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace(/\/upload\/(?:[^/]*,[^/]*\/)?/, `/upload/${transform}/`);
}

/** Икони за браузъра от логото в Cloudinary (не е нужен файл в проекта). */
export function siteIcons() {
  return {
    icon: [
      { url: cldT(LOGO_URL, "c_pad,w_32,h_32,b_white,f_png"), sizes: "32x32", type: "image/png" },
      { url: cldT(LOGO_URL, "c_pad,w_192,h_192,b_white,f_png"), sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: cldT(LOGO_URL, "c_pad,w_180,h_180,b_white,f_png"), sizes: "180x180" }],
  };
}

/** 1200×630 изображение за споделяне в социалните мрежи от произволна снимка в Cloudinary. */
export function ogImage(url: string | undefined | null): string {
  const src = url || LOGO_URL;
  return cldT(src, "c_fill,g_auto,w_1200,h_630,f_jpg,q_auto");
}

export function organizationJsonLd(s: Record<string, string>, activities: Activity[] = []) {
  const hours = openingHoursJsonLd(s.opening_hours);
  return {
    "@type": ["LocalBusiness", "EducationalOrganization"],
    "@id": `${SITE_URL}/#organization`,
    name: s.site_name,
    // „барбароните“ е и име на анимация – изписванията на латиница помагат да не ни бъркат
    alternateName: ["Barbaronite", "BarbaroniTE"],
    description: s.meta_description,
    url: SITE_URL,
    logo: LOGO_URL,
    image: LOGO_URL,
    telephone: s.phone,
    email: s.email,
    address: { "@type": "PostalAddress", streetAddress: s.address, addressLocality: "София", postalCode: "1510", addressCountry: "BG" },
    hasMap: s.maps_url || undefined,
    areaServed: { "@type": "City", name: "София" },
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    ...(activities.length
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Дейности",
            itemListElement: activities.map((a) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: a.seoTitle || a.name, description: a.tagline || undefined, url: `${SITE_URL}/deynosti/${a.slug}` },
            })),
          },
        }
      : {}),
    sameAs: [s.facebook, s.instagram, s.youtube].filter(Boolean),
  };
}

/** Преподавател: същият @id се ползва и в курсовете, за да е ясно кой какво води. */
export function personJsonLd(m: { slug: string; name: string; roleTitle: string; photoUrl?: string | null; bioPhotoUrl?: string | null }) {
  return {
    "@type": "Person",
    "@id": `${SITE_URL}/za-nas#${m.slug}`,
    name: m.name,
    jobTitle: m.roleTitle || undefined,
    image: m.bioPhotoUrl || m.photoUrl || undefined,
    url: `${SITE_URL}/za-nas#${m.slug}`,
    worksFor: { "@id": `${SITE_URL}/#organization` },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE_URL}${it.path}` })),
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

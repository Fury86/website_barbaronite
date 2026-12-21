import "server-only";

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

export function organizationJsonLd(s: Record<string, string>) {
  return {
    "@type": ["LocalBusiness", "EducationalOrganization"],
    "@id": `${SITE_URL}/#organization`,
    name: s.site_name,
    description: s.meta_description,
    url: SITE_URL,
    logo: LOGO_URL,
    image: LOGO_URL,
    telephone: s.phone,
    email: s.email,
    address: { "@type": "PostalAddress", streetAddress: s.address, addressLocality: "София", addressCountry: "BG" },
    areaServed: { "@type": "City", name: "София" },
    sameAs: [s.facebook, s.instagram, s.youtube].filter(Boolean),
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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Втори адрес на същата карта: Search Console понякога „зацикля“ на вече подаден адрес
  // с „Couldn't fetch“ и помага да се подаде нов.
  async rewrites() {
    return [{ source: "/sitemap-pages.xml", destination: "/sitemap.xml" }];
  },
  // Старите адреси на статичния сайт водят към новите страници (важно за Google).
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/za-nas.html", destination: "/za-nas", permanent: true },
      { source: "/what-we-do.html", destination: "/deynosti", permanent: true },
      { source: "/program.html", destination: "/programa", permanent: true },
      { source: "/summer-academy.html", destination: "/sabitiya", permanent: true },
      { source: "/contacts.html", destination: "/kontakti", permanent: true },
    ];
  },
};

export default nextConfig;

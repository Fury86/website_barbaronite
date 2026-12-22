import { pageMeta } from "@/lib/page-meta";
import { getBlocks, getSettings } from "@/lib/data";
import { renderMarkdown } from "@/lib/markdown";
import { PageTitle, Section } from "@/components/site/shell";

export const revalidate = 3600;
export const generateMetadata = () =>
  pageMeta({ path: "/poveritelnost", title: "Поверителност и бисквитки", description: "Какви данни събира сайтът на БарбарониТЕ, защо, колко време се пазят, кои бисквитки се ползват и какви права имате." });

export default async function PrivacyPage() {
  const [t, s] = await Promise.all([getBlocks("Поверителност"), getSettings()]);
  return (
    <Section className="!pb-16">
      <PageTitle title={t["privacy.title"] || "Поверителност и бисквитки"} />
      <div className="max-w-[820px] mx-auto text-content prose">
        <h2>Кой отговаря за данните</h2>
        <p>
          {s.legal_name || s.site_name}<br />
          {s.address}<br />
          <a href={`mailto:${s.email}`}>{s.email}</a>, <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>
        </p>
        <div dangerouslySetInnerHTML={{ __html: renderMarkdown(t["privacy.text"] || "") }} />
      </div>
    </Section>
  );
}

import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import { getBlocks, getUpcomingEvents, getVisibleActivities } from "@/lib/data";
import { RegisterForm } from "@/components/site/forms";
import { PageTitle, Section } from "@/components/site/shell";
import { formatRange } from "@/lib/format";

export const revalidate = 3600;
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ za?: string }> }): Promise<Metadata> {
  const [{ za }, meta] = await Promise.all([
    searchParams,
    pageMeta({ path: "/zapisvane", title: "Записване за занимание или събитие", description: "Запишете се онлайн за урок, група или събитие в БарбарониТЕ, София. Първият урок е безплатен – ще ви потърсим, за да уточним ден и час." }),
  ]);
  // „/zapisvane?za=event:4“ е същата форма с избрано занимание – в Google да излиза само основният адрес
  return za ? { ...meta, alternates: undefined, robots: { index: false, follow: true } } : meta;
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ za?: string }> }) {
  const [{ za }, t, acts, events] = await Promise.all([searchParams, getBlocks("Записване"), getVisibleActivities(), getUpcomingEvents()]);
  const targets = [
    ...acts.filter((a) => a.allowRegistration).map((a) => ({ value: `activity:${a.id}`, label: a.name })),
    ...events.filter((e) => e.registrationOpen).map((e) => ({ value: `event:${e.id}`, label: `${e.title} (${formatRange(e.startsOn, e.endsOn)})` })),
  ];
  return (
    <Section className="!pb-16">
      <PageTitle title={t["register.title"] || "Записване"} intro={t["register.intro"]} />
      <div className="max-w-[760px] mx-auto bg-white rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.08)] p-6 md:p-10">
        <RegisterForm targets={targets} preselected={za} />
      </div>
    </Section>
  );
}

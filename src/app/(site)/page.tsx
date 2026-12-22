import { pageMeta } from "@/lib/page-meta";
import Link from "next/link";
import { getBlocks, getPublishedPosts, getUpcomingEvents, getVisibleActivities, getVisibleTeam } from "@/lib/data";
import { ActivityCard, CardRow, EventBlock, PostCard, TeamCard, chunkRows } from "@/components/site/cards";
import { Faq } from "@/components/site/faq";
import { Section, WaveDivider, WaveTitle } from "@/components/site/shell";
import { cld } from "@/lib/cloudinary";

export const revalidate = 3600;
export const generateMetadata = () => pageMeta({ path: "/" });

export default async function HomePage() {
  const [t, faq, acts, team, events, posts] = await Promise.all([
    getBlocks("Начало"), getBlocks("Въпроси"), getVisibleActivities(), getVisibleTeam(), getUpcomingEvents(2), getPublishedPosts(3),
  ]);

  return (
    <>
      {/* Начало: единственият H1 на страницата е главното заглавие */}
      <section className="bb-hero">
        <div className="pic">
          {t["home.hero.image"] && (
            <img src={cld(t["home.hero.image"], 1100)} alt="Екипът на БарбарониТЕ" width={560} height={344} fetchPriority="high" />
          )}
        </div>
        <div className="col">
          {t["home.hero.title"] && <p className="bb-eyebrow">{t["home.hero.title"]}</p>}
          <WaveTitle as="h1">{t["home.h1"] || "Творчески център за деца и възрастни в София"}</WaveTitle>
          {t["home.hero.lead"] && <p className="lead mt-2 font-bold">{t["home.hero.lead"]}</p>}
          <p className="lead mt-2">{t["home.hero.text"]}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/zapisvane" className="bb-button">Запиши се</Link>
            <Link href="/za-nas" className="bb-more self-center">За нас</Link>
          </div>
        </div>
      </section>
      <WaveDivider />

      {/* Дейности */}
      <Section sky>
        <WaveTitle>{t["home.activities.title"]}</WaveTitle>
        <div className="grid gap-[30px] mt-6">
          {chunkRows(acts).map((row, i) => (
            <CardRow key={i} count={row.length}>{row.map((a) => <ActivityCard key={a.id} a={a} />)}</CardRow>
          ))}
        </div>
      </Section>

      {/* Екип */}
      <Section>
        <WaveTitle>{t["home.team.title"]}</WaveTitle>
        <div className="grid gap-[30px] mt-6">
          {chunkRows(team).map((row, i) => (
            <CardRow key={i} count={row.length}>{row.map((m) => <TeamCard key={m.id} m={m} />)}</CardRow>
          ))}
        </div>
      </Section>

      {/* Предстоящи събития */}
      {events.length > 0 && (
        <>
          <WaveDivider />
          <Section>
            <WaveTitle>{t["home.events.title"]}</WaveTitle>
            <div className="grid gap-16 mt-8">{events.map((e) => <EventBlock key={e.id} e={e} />)}</div>
            <div className="text-center mt-10"><Link href="/sabitiya" className="bb-button wide">Всички събития</Link></div>
          </Section>
        </>
      )}

      {/* Новини */}
      {posts.length > 0 && (
        <Section sky>
          <WaveTitle>{t["home.news.title"]}</WaveTitle>
          <CardRow count={posts.length}>{posts.map((p) => <PostCard key={p.id} p={p} />)}</CardRow>
        </Section>
      )}

      {/* Често задавани въпроси */}
      <Faq t={faq} />

      {/* Призив за записване */}
      <div className="bb-cta">
        <h2>{t["home.cta.title"] || "Елате на безплатен пробен урок"}</h2>
        {t["home.cta.text"] && <p className="mx-auto mb-6 text-white/90">{t["home.cta.text"]}</p>}
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/zapisvane" className="bb-button">Запиши се</Link>
          <Link href="/kontakti" className="bb-button">Контакти</Link>
        </div>
      </div>
    </>
  );
}

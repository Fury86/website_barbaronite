import "server-only";
import { after } from "next/server";
import { eq } from "drizzle-orm";
import { db, settings } from "@/db";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/seo";

/**
 * IndexNow: при публикуване сайтът сам съобщава новия адрес на Bing (оттам и на Copilot).
 * Google не участва – за него остават картата на сайта и „Request indexing“.
 * Ключът е публичен по замисъл и стои и във файла public/<ключ>.txt.
 */
const KEY = "4ed1031967bd8dc6ac64df6ba35c04a7";
const SEEDED = "indexnow_seeded";

async function submit(urls: string[]): Promise<boolean> {
  const res = await fetch(process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE_URL).host, key: KEY, keyLocation: `${SITE_URL}/${KEY}.txt`, urlList: urls }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) console.warn(`[indexnow] ${res.status}`);
  return res.ok;
}

/** Извиква се след запис. Работи след отговора и никога не спира записа, ако услугата не отговори. */
export function announce(paths: string[]): void {
  if (process.env.VERCEL_ENV !== "production" && !process.env.INDEXNOW_ENDPOINT) return;
  after(async () => {
    try {
      const [seeded] = await db.select().from(settings).where(eq(settings.key, SEEDED)).limit(1);
      if (seeded) {
        await submit(paths.map((p) => `${SITE_URL}${p}`));
        return;
      }
      // първото съобщаване праща всички страници наведнъж
      const all = (await sitemap()).map((e) => e.url);
      if (await submit(all)) await db.insert(settings).values({ key: SEEDED, value: new Date().toISOString() }).onConflictDoNothing();
    } catch (e) {
      console.warn("[indexnow]", e);
    }
  });
}

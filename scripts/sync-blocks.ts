/**
 * Добавя в базата текстовите блокове от src/content/seed.ts, които още липсват
 * (напр. след като в кода се появи нова секция). Съществуващите текстове НЕ се пипат –
 * редактираното от панела остава. Сменя се само текст, който още е дословно старият начален,
 * и се попълват празните полета „В Google“ на дейностите. Изпълнява се при всеки build, след миграциите.
 */
import { Pool } from "pg";
import { DRAFT_POSTS } from "../src/content/draft-posts";
import { ACTIVITY_SEO, BLOCK_PARTS, MAPS_URL, META_DESCRIPTION, MOVED_IMAGES, OLD_ACTIVITY_SEO, OLD_BLOCK_DEFAULTS, OLD_MAPS_URLS, OLD_META_DESCRIPTIONS, PAGE_BLOCKS, SETTINGS_ONCE, TAGLINE_UPDATES } from "../src/content/seed";
import { pgUrl } from "../src/db/url";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[sync-blocks] DATABASE_URL не е зададен – пропускам.");
  process.exit(0);
}

const pool = new Pool({ connectionString: pgUrl(url), max: 1, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });

async function main() {
  const [{ rows }] = await Promise.all([pool.query("select count(*)::int as n from page_blocks")]);
  if (rows[0].n === 0) {
    console.log("[sync-blocks] таблицата е празна – блоковете ще се заредят при първоначалната настройка (/admin/setup).");
    return;
  }
  let added = 0;
  for (const b of PAGE_BLOCKS) {
    const r = await pool.query(
      `insert into page_blocks (key, page, label, multiline, content, sort_order)
       values ($1, $2, $3, $4, $5, $6) on conflict (key) do nothing`,
      [b.key, b.page, b.label, b.multiline, b.content, b.sortOrder],
    );
    added += r.rowCount ?? 0;
    // етикетите и подредбата следват кода, съдържанието – панела
    await pool.query("update page_blocks set label = $2, page = $3, sort_order = $4 where key = $1", [b.key, b.label, b.page, b.sortOrder]);
  }
  let updated = 0;
  for (const [key, old] of Object.entries(OLD_BLOCK_DEFAULTS)) {
    const next = PAGE_BLOCKS.find((b) => b.key === key)?.content;
    if (!next) continue;
    const r = await pool.query("update page_blocks set content = $2 where key = $1 and btrim(content) = any($3::text[])", [key, next, old]);
    updated += r.rowCount ?? 0;
  }
  for (const { key, old, next } of BLOCK_PARTS) {
    // формата в панела записва новите редове като \\r\\n
    const r = await pool.query(
      "update page_blocks set content = replace(replace(content, E'\\r\\n', E'\\n'), $2, $3) where key = $1 and position($2 in replace(content, E'\\r\\n', E'\\n')) > 0",
      [key, old, next],
    );
    updated += r.rowCount ?? 0;
  }
  const meta = await pool.query("update settings set value = $1 where key = 'meta_description' and btrim(value) = any($2::text[])", [META_DESCRIPTION, OLD_META_DESCRIPTIONS]);
  updated += meta.rowCount ?? 0;
  const maps = await pool.query("update settings set value = $1 where key = 'maps_url' and btrim(value) = any($2::text[])", [MAPS_URL, OLD_MAPS_URLS]);
  updated += maps.rowCount ?? 0;

  let seo = 0;
  for (const [slug, v] of Object.entries(ACTIVITY_SEO)) {
    const old = OLD_ACTIVITY_SEO[slug];
    const r = await pool.query(
      `update activities set
         seo_title = case when seo_title = any($4::text[]) then $2 else seo_title end,
         seo_description = case when seo_description = any($5::text[]) then $3 else seo_description end
       where slug = $1 and (seo_title = any($4::text[]) or seo_description = any($5::text[]))`,
      [slug, v.seoTitle, v.seoDescription, ["", ...(old?.seoTitle ?? [])], ["", ...(old?.seoDescription ?? [])]],
    );
    seo += r.rowCount ?? 0;
  }
  for (const [slug, v] of Object.entries(TAGLINE_UPDATES)) {
    const r = await pool.query("update activities set tagline = $2, updated_at = now() where slug = $1 and btrim(tagline) = $3", [slug, v.next, v.old]);
    updated += r.rowCount ?? 0;
  }

  for (const { old, next } of MOVED_IMAGES) {
    const r = await pool.query(
      "update events set gallery = replace(gallery, $1, $2), cover_url = replace(cover_url, $1, $2), updated_at = now() where position($1 in gallery) > 0 or position($1 in cover_url) > 0",
      [old, next],
    );
    if (r.rowCount) console.log(`[sync-blocks] сменен адрес на снимка в ${r.rowCount} събитие(я)`);
  }

  const onceSeen = new Set(((await pool.query("select value from settings where key = 'seeded_settings'")).rows[0]?.value ?? "").split(",").filter(Boolean));
  for (const [key, value] of Object.entries(SETTINGS_ONCE)) {
    if (onceSeen.has(key)) continue;
    const r = await pool.query("insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value where btrim(settings.value) = ''", [key, value]);
    updated += r.rowCount ?? 0;
    onceSeen.add(key);
  }
  await pool.query("insert into settings (key, value) values ('seeded_settings', $1) on conflict (key) do update set value = excluded.value", [[...onceSeen].join(",")]);

  // Чернови на статии: всяка се добавя веднъж. Списъкът на вече добавените стои в settings,
  // за да не се връща изтрита от екипа чернова.
  const DRAFTS_KEY = "seeded_drafts";
  const seen = new Set(((await pool.query("select value from settings where key = $1", [DRAFTS_KEY])).rows[0]?.value ?? "").split(",").filter(Boolean));
  let drafts = 0;
  for (const p of DRAFT_POSTS) {
    if (seen.has(p.slug)) continue;
    const r = await pool.query("insert into posts (slug, title, excerpt, content) values ($1, $2, $3, $4) on conflict (slug) do nothing", [p.slug, p.title, p.excerpt, p.content]);
    drafts += r.rowCount ?? 0;
    seen.add(p.slug);
  }
  await pool.query("insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value", [DRAFTS_KEY, [...seen].join(",")]);

  console.log(`[sync-blocks] нови блокове: ${added}, обновени начални текстове: ${updated}, дейности с обновени полета за Google: ${seo}, нови чернови: ${drafts}`);
}

main()
  .catch((e) => { console.error("[sync-blocks] грешка:", e); process.exit(1); })
  .finally(() => pool.end());

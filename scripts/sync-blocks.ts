/**
 * Добавя в базата текстовите блокове от src/content/seed.ts, които още липсват
 * (напр. след като в кода се появи нова секция). Съществуващите текстове НЕ се пипат –
 * редактираното от панела остава. Сменя се само текст, който още е дословно старият начален,
 * и се попълват празните полета „В Google“ на дейностите. Изпълнява се при всеки build, след миграциите.
 */
import { Pool } from "pg";
import { ACTIVITY_SEO, META_DESCRIPTION, OLD_BLOCK_DEFAULTS, OLD_META_DESCRIPTIONS, PAGE_BLOCKS } from "../src/content/seed";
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
  const meta = await pool.query("update settings set value = $1 where key = 'meta_description' and btrim(value) = any($2::text[])", [META_DESCRIPTION, OLD_META_DESCRIPTIONS]);
  updated += meta.rowCount ?? 0;

  let seo = 0;
  for (const [slug, v] of Object.entries(ACTIVITY_SEO)) {
    const r = await pool.query(
      `update activities set
         seo_title = case when seo_title = '' then $2 else seo_title end,
         seo_description = case when seo_description = '' then $3 else seo_description end
       where slug = $1 and (seo_title = '' or seo_description = '')`,
      [slug, v.seoTitle, v.seoDescription],
    );
    seo += r.rowCount ?? 0;
  }
  console.log(`[sync-blocks] нови блокове: ${added}, обновени начални текстове: ${updated}, дейности с попълнени полета за Google: ${seo}`);
}

main()
  .catch((e) => { console.error("[sync-blocks] грешка:", e); process.exit(1); })
  .finally(() => pool.end());

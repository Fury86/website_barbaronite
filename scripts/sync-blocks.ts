/**
 * Добавя в базата текстовите блокове от src/content/seed.ts, които още липсват
 * (напр. след като в кода се появи нова секция). Съществуващите текстове НЕ се пипат –
 * редактираното от панела остава. Изпълнява се при всеки build, след миграциите.
 */
import { Pool } from "pg";
import { PAGE_BLOCKS } from "../src/content/seed";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[sync-blocks] DATABASE_URL не е зададен – пропускам.");
  process.exit(0);
}

const pool = new Pool({ connectionString: url, max: 1, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } });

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
  console.log(`[sync-blocks] добавени нови блокове: ${added}`);
}

main()
  .catch((e) => { console.error("[sync-blocks] грешка:", e); process.exit(1); })
  .finally(() => pool.end());

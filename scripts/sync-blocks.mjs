// Обвивка: пуска sync-blocks.ts през tsx само когато има база данни.
import { spawnSync } from "node:child_process";
if (!process.env.DATABASE_URL) {
  console.log("[sync-blocks] DATABASE_URL не е зададен – пропускам.");
  process.exit(0);
}
const r = spawnSync("npx", ["tsx", "scripts/sync-blocks.ts"], { stdio: "inherit", shell: process.platform === "win32" });
process.exit(r.status ?? 1);

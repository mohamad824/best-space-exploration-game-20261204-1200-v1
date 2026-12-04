import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const entryDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

try {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(entryDir, "game"), join(outputDir, "game"), { recursive: true });
  cpSync(join(entryDir, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

  const dossier = buildDossier(entryDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`Wrote dossier.json (${dossier.byteLength} bytes) to ${outputDir}`);
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

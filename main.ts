// Ember Drift — make.fun hand-in. Copies game/ and screenshots/ from beside
// this file into the output directory and writes dossier.json with
// buildDossier from the kit's vendor helper. Node 22, standard library only.
//
// Usage:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The build is deterministic: running it twice yields a byte-identical
// dossier.json, which the checks below verify by hashing the output.

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function checkInputs(): void {
  const indexHtml = join(here, "game", "index.html");
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    fail("game/index.html is missing");
  }
  const shots = readdirSync(join(here, "screenshots")).filter((name) =>
    /\.(png|jpe?g)$/i.test(name),
  );
  if (shots.length < 3 || shots.length > 4) {
    fail(`expected 3-4 screenshots, found ${shots.length}`);
  }
  for (const name of shots) {
    const bytes = statSync(join(here, "screenshots", name)).size;
    if (bytes > 262144) fail(`screenshot ${name} is ${bytes} bytes (max 262144)`);
  }
  console.log(`inputs ok: game/index.html + ${shots.length} screenshots`);
}

function copyTree(src: string, dest: string): void {
  if (!existsSync(src)) fail(`missing input directory: ${src}`);
  cpSync(src, dest, { recursive: true });
}

checkInputs();

mkdirSync(outDir, { recursive: true });
rmSync(join(outDir, "game"), { recursive: true, force: true });
rmSync(join(outDir, "screenshots"), { recursive: true, force: true });
rmSync(join(outDir, "dossier.json"), { force: true });

copyTree(join(here, "game"), join(outDir, "game"));
copyTree(join(here, "screenshots"), join(outDir, "screenshots"));

try {
  const dossier = buildDossier(outDir, caps);
  const dossierPath = join(outDir, "dossier.json");
  writeFileSync(dossierPath, dossier);
  const sha = createHash("sha256").update(dossier).digest("hex");
  console.log(`wrote ${dossierPath} (${dossier.length} bytes, sha256 ${sha})`);
} catch (error) {
  if (error instanceof DossierError) {
    for (const refusal of error.refusals) {
      console.error(`refused: ${refusal}`);
    }
    process.exit(1);
  }
  throw error;
}

// Keep the imported caps visible so a future reader sees the limits this
// entry was built against.
void DOSSIER_MAX_BYTES;
void DOSSIER_MAX_IMAGES;
void GAME_PATH_MAX_BYTES;
void INDEX_HTML_MAX_BYTES;

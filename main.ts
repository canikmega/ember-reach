// Ember Reach — the hand-in program: copies the game and its screenshots
// from this repository into the output directory and writes the dossier
// the judge reads, using the kit's vendored library. Node builtins only.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function copyTree(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true, dereference: false });
}

function handIn() {
  const gameDir = join(REPO_ROOT, "game");
  const shotsDir = join(REPO_ROOT, "screenshots");
  if (!existsSync(gameDir)) {
    throw new Error("game/ is missing from the repository");
  }
  if (!existsSync(shotsDir)) {
    throw new Error("screenshots/ is missing from the repository");
  }
  // The grader mounts /output itself: never remove, rename, recreate or
  // chmod /output — only clear the entries inside it, then copy in.
  mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUTPUT_DIR)) {
    rmSync(join(OUTPUT_DIR, entry), { recursive: true, force: true });
  }
  copyTree(gameDir, join(OUTPUT_DIR, "game"));
  copyTree(shotsDir, join(OUTPUT_DIR, "screenshots"));
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUTPUT_DIR, "dossier.json"), dossier);
}

handIn();

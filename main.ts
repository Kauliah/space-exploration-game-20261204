// Starward Survey — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory and writes dossier.json there with the vendored make.fun
// library, so the grader can check the game and the judge can read it.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader, MAKEFUN_OUTPUT_DIR is unset and /output is used.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so a local run fails exactly where the gate
// would: at most 4 screenshots of 256 KiB, at most 993 game entries and
// 48 MiB of game files, no game path over 1,000 bytes, and the dossier
// text held to 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true });
}

// Count every file and directory under a tree, the way the grader does,
// so the program can refuse an entry that would bust the output cap
// before the dossier library even runs.
function countEntries(dir: string): number {
  let n = 0;
  for (const name of readdirSync(dir)) {
    n += 1;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) n += countEntries(full);
  }
  return n;
}

mkdirSync(out, { recursive: true });
copyTree(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
}

const gameEntries = countEntries(join(out, 'game'));
const shotEntries = existsSync(join(out, 'screenshots'))
  ? readdirSync(join(out, 'screenshots')).length
  : 0;
if (gameEntries + shotEntries + 1 > 1000) {
  console.error(
    `refusing: /output would hold ${gameEntries + shotEntries + 1} entries, over the 1,000 cap`,
  );
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(
      `handed in: game/ (${gameEntries} entries) + ${shotEntries} screenshots + dossier.json`,
    );
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused (${err.limit ?? 'input'}): ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}

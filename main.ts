// Tidebound Relics hand-in program (Node 22, standard library only).
// The game is this repository's game/ folder: plain static files a desktop
// browser loads offline. This program copies game/ and screenshots/ to
// /output and writes /output/dossier.json with the kit's vendored library,
// exactly as the grader will rebuild it. Locally, MAKEFUN_OUTPUT_DIR stands
// in for /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it with:    node serve.ts   then open the printed local address.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the competition rules: a small static game, 3-4 screenshots,
// and a dossier the judge can read whole.
const caps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

// Copy only real screenshots: a stray dotfile (e.g. .gitkeep) in the output
// would fail the grader's run, so filter by image extension.
const shotsOut = join(out, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
const shotsIn = join(here, 'screenshots');
if (existsSync(shotsIn)) {
  for (const name of readdirSync(shotsIn)) {
    if (/\.(png|jpe?g)$/i.test(name)) cpSync(join(shotsIn, name), join(shotsOut, name));
  }
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Tidebound Relics handed in: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  console.error('dossier refused:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
}

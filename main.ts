// Hand the Saltwind Courier entry in: copy game/ and screenshots/ to the
// output directory and write the dossier with the kit's own library.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(from: string, to: string): void {
  if (!existsSync(from)) throw new Error(`missing ${from}`);
  cpSync(from, to, { recursive: true, force: true });
}

function main(): void {
  mkdirSync(output, { recursive: true });
  for (const name of readdirSync(output)) {
    rmSync(join(output, name), { recursive: true, force: true });
  }
  copyTree(join(here, 'game'), join(output, 'game'));
  copyTree(join(here, 'screenshots'), join(output, 'screenshots'));
  const dossier = buildDossier(output, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(output, 'dossier.json'), dossier);
  const shots = readdirSync(join(output, 'screenshots')).sort();
  console.log(`Saltwind Courier handed in: game/, ${shots.length} screenshots, dossier ${dossier.length} bytes.`);
}

main();

// GEYSERLOCK submission entrypoint (Node 22 stdlib only).
// Writes fresh files with writeFileSync (mode 0o644) and emits deterministic dossier.json.

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const FILE_MODE = 0o644;

function writeFreshTree(srcRoot: string, dstRoot: string): number {
  mkdirSync(dstRoot, { recursive: true });
  let count = 0;
  const walk = (rel: string): void => {
    const srcDir = rel ? join(srcRoot, rel) : srcRoot;
    const dstDir = rel ? join(dstRoot, rel) : dstRoot;
    mkdirSync(dstDir, { recursive: true });
    const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      const srcPath = join(srcRoot, nextRel);
      const dstPath = join(dstRoot, nextRel);
      const st = lstatSync(srcPath);
      if (st.isDirectory()) {
        walk(nextRel);
      } else if (st.isFile()) {
        mkdirSync(dirname(dstPath), { recursive: true });
        const bytes = readFileSync(srcPath);
        writeFileSync(dstPath, bytes, { mode: FILE_MODE });
        count++;
      }
    }
  };
  walk('');
  return count;
}

mkdirSync(OUT_DIR, { recursive: true });
writeFreshTree(join(ROOT_DIR, 'game'), join(OUT_DIR, 'game'));
const shotsSrc = join(ROOT_DIR, 'screenshots');
if (existsSync(shotsSrc)) {
  writeFreshTree(shotsSrc, join(OUT_DIR, 'screenshots'));
} else {
  mkdirSync(join(OUT_DIR, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossierBytes = buildDossier(OUT_DIR, caps);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossierBytes, { mode: FILE_MODE });
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`GEYSERLOCK main.ts dossier error: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

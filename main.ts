import fs from 'node:fs';
import path from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output'; // the grader mounts /output; local runs override it

fs.mkdirSync(outputDir, { recursive: true });

const gameDir = path.join(outputDir, 'game');
const screenshotsDir = path.join(outputDir, 'screenshots');

fs.mkdirSync(gameDir, { recursive: true });
fs.mkdirSync(screenshotsDir, { recursive: true });

const srcGameDir = path.resolve('game');
if (fs.existsSync(srcGameDir)) {
  const copyRecursive = (src, dest) => {
    const stats = fs.statSync(src);
    if (stats.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true });
      for (const child of fs.readdirSync(src)) {
        copyRecursive(path.join(src, child), path.join(dest, child));
      }
    } else {
      fs.copyFileSync(src, dest);
    }
  };
  copyRecursive(srcGameDir, gameDir);
}

const srcShotsDir = path.resolve('screenshots');
if (fs.existsSync(srcShotsDir)) {
  const copyRecursive = (src, dest) => {
    const stats = fs.statSync(src);
    if (stats.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true });
      for (const child of fs.readdirSync(src)) {
        copyRecursive(path.join(src, child), path.join(dest, child));
      }
    } else {
      fs.copyFileSync(src, dest);
    }
  };
  copyRecursive(srcShotsDir, screenshotsDir);
}

fs.writeFileSync(path.join(outputDir, 'dossier.json'), buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
}));

#!/usr/bin/env node
// Builds store-ready zips for each portal game.
//   node tools/build-portals.mjs            -> every game, every store
//   node tools/build-portals.mjs solitaire  -> one game
// Output: dist/portals/<game>-<store>.zip, with index.html at the zip root.

import { readdirSync, mkdirSync, rmSync, cpSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const portalDir = join(root, 'portal');
const out = join(root, 'dist', 'portals');

const STORES = {
  web: { sdk: '' },
  playgama: {
    sdk: '<script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"></script>',
    // Playgama checks for this file next to index.html. Make it once in the
    // config editor (https://playgama.github.io/bridge-config-editor/) and save
    // it as portal/<game>/playgama-bridge-config.json.
    needs: 'playgama-bridge-config.json',
  },
  crazygames: { sdk: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>' },
};
const SKIP = new Set(['test', 'playgama-bridge-config.json']);
const MAX_MB = 8; // Poki's first-download limit, the strictest we target

const only = process.argv[2];
const games = readdirSync(portalDir).filter(g => statSync(join(portalDir, g)).isDirectory() && (!only || g === only));
if (!games.length) { console.error('No portal games found' + (only ? ` named ${only}` : '')); process.exit(1); }

mkdirSync(out, { recursive: true });
let problems = 0;

for (const game of games) {
  const src = join(portalDir, game);
  for (const [store, cfg] of Object.entries(STORES)) {
    const stage = join(out, '.stage', `${game}-${store}`);
    rmSync(stage, { recursive: true, force: true });
    mkdirSync(stage, { recursive: true });
    for (const f of readdirSync(src)) if (!SKIP.has(f)) cpSync(join(src, f), join(stage, f), { recursive: true });
    if (cfg.needs) {
      if (existsSync(join(src, cfg.needs))) cpSync(join(src, cfg.needs), join(stage, cfg.needs));
      else { console.warn(`! ${game}-${store}: missing ${cfg.needs}; the store's check will fail until it's added`); problems++; }
    }
    const html = join(stage, 'index.html');
    writeFileSync(html, readFileSync(html, 'utf8').replace('<!--PLATFORM_SDK-->', cfg.sdk));
    const zip = join(out, `${game}-${store}.zip`);
    rmSync(zip, { force: true });
    execFileSync('zip', ['-qr9', zip, '.'], { cwd: stage });
    const mb = statSync(zip).size / 1048576;
    if (mb > MAX_MB) { console.warn(`! ${game}-${store}: ${mb.toFixed(2)} MB is over ${MAX_MB} MB`); problems++; }
    console.log(`  ${game}-${store}.zip  ${(mb * 1024).toFixed(0)} KB`);
  }
}
rmSync(join(out, '.stage'), { recursive: true, force: true });
console.log(problems ? `Built with ${problems} warning(s).` : 'All builds ready.');

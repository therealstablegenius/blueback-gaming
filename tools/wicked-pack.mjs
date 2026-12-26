// Howard's hell pack (assets/packs/blueback_hell_dc_pack.json) as a module the page can load. Edit the JSON, then: node tools/wicked-pack.mjs
import {readFileSync, writeFileSync} from 'node:fs';
const {validateHellPack} = await import('data:text/javascript;base64,' + readFileSync(new URL('../axiom0-casino/floor/validate-hell-pack.js', import.meta.url)).toString('base64'));
const p = JSON.parse(readFileSync(new URL('../assets/packs/blueback_hell_dc_pack.json', import.meta.url), 'utf8')), check = validateHellPack(p); if (!check.valid) { console.error(check.errors.join('\n')); process.exit(1); }
writeFileSync(new URL('../axiom0-casino/floor/wicked-pack.js', import.meta.url), `// Made by tools/wicked-pack.mjs from assets/packs/blueback_hell_dc_pack.json. Edit that, not this.\nexport const PACK = Object.freeze(${JSON.stringify(p)});\n`);

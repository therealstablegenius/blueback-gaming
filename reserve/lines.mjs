// Every line the reserve episodes say, for recording: { game folder: { episode number: { file name: { text, voice, ... } } } }.
//   node reserve/lines.mjs > plan.json && python3 reserve/voice.py plan.json <folder with the Kokoro models>
import {readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export async function plan() {
  const {name, aloud, castOf} = await import('../deploy/narrate-lines.mjs'), out = {}; out['show-me-the-dark'] = await (await import('./show-me-the-dark/load.mjs')).lines();
  out['truth-ave'] = {}; for (const f of readdirSync(new URL('truth-ave/', import.meta.url)).filter((x) => /^episode-\d+.*\.js$/.test(x))) { const E = await import(new URL('truth-ave/' + f, import.meta.url)); out['truth-ave'][E.EPISODE.episode] = Object.fromEntries(E.LINES.map((t) => [name(t), {text: aloud(t), ...castOf('')}])); }
  out.werewolf = await (await import('./werewolf/load.mjs')).lines();
  out['infinite-queen'] = await (await import('./infinite-queen/load.mjs')).lines();
  out['black-salt'] = await (await import('./black-salt/load.mjs')).lines();
  out.heavell = await (await import('./heavell/load.mjs')).lines();
  out['badly-broken'] = await (await import('./badly-broken/load.mjs')).lines();
  out['ales-circle'] = await (await import('./ales-circle/load.mjs')).lines();
  out['in-the-margin'] = await (await import('./in-the-margin/load.mjs')).lines();
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(1, JSON.stringify(await plan(), null, 1));

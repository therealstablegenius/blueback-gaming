// Carry legacy, publicly served static media across a Cloudflare asset replacement.
// This only runs in deploy:casino. Source files always win. No scripts or redirects.
import {existsSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const origin = 'https://bluebackgaming.com/casino-floor/';
const maxBytes = 24 * 1024 * 1024;
const files = [
  "narration/flight-school/fs-welcome.mp3",
  "narration/flight-school/fs-choose.mp3",
  "narration/flight-school/fs-meet-kcmo.mp3",
  "narration/flight-school/fs-meet-stl.mp3",
  "narration/flight-school/fs-meet-chicago.mp3",
  "narration/flight-school/fs-meet-okc.mp3",
  "narration/flight-school/fs-teach-prop.mp3",
  "narration/flight-school/fs-teach-prop-short.mp3",
  "narration/flight-school/fs-teach-cowl.mp3",
  "narration/flight-school/fs-teach-cowl-short.mp3",
  "narration/flight-school/fs-teach-wing-l.mp3",
  "narration/flight-school/fs-teach-wing-l-short.mp3",
  "narration/flight-school/fs-teach-tire.mp3",
  "narration/flight-school/fs-teach-tire-short.mp3",
  "narration/flight-school/fs-teach-sump.mp3",
  "narration/flight-school/fs-teach-sump-short.mp3",
  "narration/flight-school/fs-teach-tail.mp3",
  "narration/flight-school/fs-teach-tail-short.mp3",
  "narration/flight-school/fs-teach-runup-mags.mp3",
  "narration/flight-school/fs-teach-runup-mags-short.mp3",
  "narration/flight-school/fs-teach-controls-free.mp3",
  "narration/flight-school/fs-teach-controls-free-short.mp3",
  "narration/flight-school/fs-takeoff.mp3",
  "narration/flight-school/fs-landing.mp3",
  "narration/flight-school/fs-signoff.mp3",
  "narration/flight-school/fs-send.mp3",
  "kc3d/precinct/facades/curtain.glb",
  "kc3d/precinct/facades/stone.glb",
  "kc3d/precinct/facades/entrance.glb",
  "kc3d/precinct/facades/rainscreen.glb",
  "kc3d/precinct/facades/louver.glb",
  "kc3d/precinct/models/helipad-8m.glb",
  "kc3d/precinct/models/precinct-sign.glb",
  "kc3d/precinct/models/parking-stall.glb",
  "kc3d/precinct/models/security-bollard.glb",
  "kc3d/precinct/models/patrol-cruiser.glb",
  "kc3d/precinct/lod/helipad-8m-lod1.glb",
  "kc3d/precinct/lod/security-bollard-lod1.glb",
  "kc3d/precinct/lod/patrol-cruiser-lod1.glb",
  "kc3d/precinct/textures/concrete-basecolor.png",
  "kc3d/precinct/textures/concrete-normal.png",
  "kc3d/precinct/textures/concrete-orm.png",
  "kc3d/precinct/textures/asphalt-basecolor.png",
  "kc3d/precinct/textures/asphalt-normal.png",
  "kc3d/precinct/textures/asphalt-orm.png"
];

function valid(file, bytes) {
  if (bytes.length < 32) return false;
  if (file.endsWith('.png')) return bytes.toString('hex',0,8) === '89504e470d0a1a0a';
  if (file.endsWith('.glb')) return bytes.toString('ascii',0,4) === 'glTF' &&
    bytes.readUInt32LE(4) === 2 && bytes.readUInt32LE(8) === bytes.length;
  return file.endsWith('.mp3') && (bytes.toString('ascii',0,3) === 'ID3' ||
    (bytes[0] === 255 && (bytes[1] & 224) === 224));
}

export async function retainMedia(root, get=fetch) {
  const results={inBuild:0, retained:0, absent:0, unverified:0};
  const pending=files.values();
  async function worker() {
    for (const file of pending) {
      const dest=join(root,file);
      if (existsSync(dest)) { results.inBuild++; continue; }
      let bytes;
      try {
        const response=await get(origin+file,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(8500)});
        if (response.status!==200) {
          await response.body?.cancel();
          if ([404,410].includes(response.status)) { results.absent++; continue; }
          throw Error('Status '+response.status);
        }
        const parts=[];
        let size=0;
        for await (const chunk of response.body) {
          size+=chunk.length;
          if (size>maxBytes) throw Error('Over size limit');
          parts.push(chunk);
        }
        bytes=Buffer.concat(parts,size);
        if (!valid(file,bytes)) throw Error('Unexpected file format');
      } catch {
        results.unverified++;
        console.warn('Legacy media unavailable',file);
        continue;
      }
      await mkdir(dirname(dest),{recursive:true});
      await writeFile(dest,bytes,{flag:'wx'});
      results.retained++;
    }
  }
  await Promise.all(Array.from({length:4},worker));
  return results;
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const root=fileURLToPath(new URL('../dist-casino/casino-floor/',import.meta.url));
  console.log('Blueback legacy media', JSON.stringify(await retainMedia(root)));
}

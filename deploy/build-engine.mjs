// AXIOM pipeline (engine/axiom) -> dist-casino/casino-floor. Additive: no page loads any of this until a
// game imports it. Needs only the root install. See docs/engine-pipeline.md.
import {buildSync} from 'esbuild';
import {cpSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import {removeDynamicCode} from './basis-csp.mjs';

/** Same source KTX2Loader would put in a blob: URL, written as a file so the CSP can allow it. */
export function ktx2WorkerSource(transcoderJs){
  const fn=KTX2Loader.BasisWorker.toString();
  return [
    '/* Built from three.js KTX2Loader (MIT) and Basis Universal basis_transcoder.js (Apache-2.0). */',
    ...['EngineFormat','EngineType','TranscoderFormat','BasisFormat'].map(k=>'let _'+k+' = '+JSON.stringify(KTX2Loader[k])+';'),
    removeDynamicCode(transcoderJs),
    fn.substring(fn.indexOf('{')+1,fn.lastIndexOf('}')),
  ].join('\n');
}

export function buildEngine(repo,target){
  const entry=join(repo,'engine/axiom/src/casino.js'),basis=join(repo,'node_modules/three/examples/jsm/libs/basis');
  cpSync(join(repo,'node_modules/three/build/three.webgpu.min.js'),join(target,'three.webgpu.js'));
  for(const [out,three] of [['axiom.webgl.js','./three.module.js'],['axiom.webgpu.js','./three.webgpu.js']]){
    // buildSync (buildCasino is synchronous) takes no plugins, so bare "three" stays external and is rewritten.
    // createRenderer() in the WebGL bundle throws by design: three.module.js has no WebGPURenderer.
    const code=buildSync({entryPoints:[entry],bundle:true,minify:true,format:'esm',target:'es2022',write:false,legalComments:'none',
      // alias: addons come from the root install and get bundled; only three itself stays external.
      external:['three'],alias:{'three/addons':join(repo,'node_modules/three/examples/jsm')},logOverride:{'import-is-undefined':'silent'}}).outputFiles[0].text;
    writeFileSync(join(target,out),code.replace(/(\bfrom\s*|\bimport\s*)"three"/g,`$1"${three}"`));
  }
  writeFileSync(join(target,'axiom.webgpu.js'),readFileSync(join(target,'axiom.webgpu.js'),'utf8')+'export * as THREE from"./three.webgpu.js";\n');
  cpSync(join(repo,'engine/axiom/src/quality.js'),join(target,'axiom-quality.js')); // the governor alone (no three import), for pages that need nothing else
  for(const f of ['basis_transcoder.js','basis_transcoder.wasm'])cpSync(join(basis,f),join(target,f));
  cpSync(join(basis,'README.md'),join(target,'BASIS-LICENSE.txt'));
  writeFileSync(join(target,'axiom-ktx2-worker.js'),ktx2WorkerSource(readFileSync(join(basis,'basis_transcoder.js'),'utf8')));
}

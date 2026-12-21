// AXIOM Hyper-Engine shared modules -> dist-casino/casino-floor. Additive: nothing here is loaded
// by a page until a game imports it. See docs/engine-pipeline.md.
import {buildSync} from 'esbuild';
import {cpSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import {removeDynamicCode} from './basis-csp.mjs';

const modules=['axiom-quality.js','axiom-renderer.js','axiom-streaming.js','axiom-audio-space.js'];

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
  const floor=join(repo,'axiom0-casino','floor'),jsm=join(repo,'node_modules/three/examples/jsm');
  for(const name of modules)cpSync(join(floor,name),join(target,name));
  cpSync(join(repo,'node_modules/three/build/three.webgpu.min.js'),join(target,'three.webgpu.js'));
  for(const [entry,out] of [['axiom-loader-src.js','axiom-loader.js'],['axiom-ik-src.js','axiom-ik.js']]){
    const file=join(target,out);
    buildSync({entryPoints:[join(floor,entry)],bundle:true,minify:true,format:'esm',target:'es2022',outfile:file,external:['three']});
    const code=readFileSync(file,'utf8').replace(/from\s*"three"/g,'from"./three.module.js"');
    if(/from\s*"three"/.test(code)||!code.includes('./three.module.js'))throw Error(out+' must import the shared three.module.js');
    writeFileSync(file,code);
  }
  const basis=join(jsm,'libs/basis');
  for(const f of ['basis_transcoder.js','basis_transcoder.wasm'])cpSync(join(basis,f),join(target,f));
  cpSync(join(basis,'README.md'),join(target,'BASIS-LICENSE.txt'));
  writeFileSync(join(target,'axiom-ktx2-worker.js'),ktx2WorkerSource(readFileSync(join(basis,'basis_transcoder.js'),'utf8')));
}

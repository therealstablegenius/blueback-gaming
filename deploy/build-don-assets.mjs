// Bundle the repository's pinned Three.js addons against the exact same renderer.
import {buildSync} from 'esbuild';
import {cpSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
export function buildDonAssets(repo,out){
 const target=join(out,'the-don','asset-loaders'),libs=join(repo,'node_modules/three/examples/jsm/libs');
 mkdirSync(target,{recursive:true});
 const file=join(target,'loaders.js');
 buildSync({entryPoints:[join(repo,'deploy/don-loaders-src.js')],bundle:true,minify:true,format:'esm',target:'es2022',outfile:file,external:['three']});
 const code=readFileSync(file,'utf8').replace(/from\s*"three"/g,'from"../../casino-floor/three.module.js"');
 if(/from\s*["']three["']/.test(code)||!code.includes('../../casino-floor/three.module.js'))throw Error('THE DON loaders must use shared Three.js');
 writeFileSync(file,code);
 for(const [from,dir,names] of [
  ['draco/gltf','draco',['draco_decoder.js','draco_decoder.wasm','draco_wasm_wrapper.js']],
  ['basis','basis',['basis_transcoder.js','basis_transcoder.wasm']]
 ]){mkdirSync(join(target,dir),{recursive:true});for(const n of names)cpSync(join(libs,from,n),join(target,dir,n))}
 cpSync(join(libs,'draco','README.md'),join(target,'draco','README.md'));
 cpSync(join(libs,'basis','README.md'),join(target,'basis','README.md'));
}

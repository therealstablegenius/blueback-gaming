import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const here=new URL('.',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('fixture-manifest.json',here)));
const root=resolve(process.argv[2]||'bench-pair');
if(existsSync(root))throw Error('Choose a fresh output directory');
const parent=manifest.parent;
const put=(p,data)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,data)};
const gitShow=path=>execFileSync('git',['show',parent+':'+path],{maxBuffer:16*1024*1024});
const check=(data,sha,path)=>{const h=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');if(h!==sha)throw Error('Parent blob mismatch: '+path)};
for(const f of manifest.files){
 const b=gitShow(f.path);check(b,f.sha,f.path);
 for(const scope of ['baseline','candidate']){
  const path=f.local||f.path;const changed=scope==='candidate'&&path==='axiom0-casino/floor/she-devil-street-kit.js';
  put(resolve(root,scope,path),changed?readFileSync(path):b);
 }
}
const three=gitShow(manifest.three.path);check(three,manifest.three.sha,manifest.three.path);
for(const scope of ['baseline','candidate']){
 const floor=resolve(root,scope,'axiom0-casino/floor');
 put(resolve(floor,'three.module.js'),three);
 put(resolve(root,scope,'package.json'),'{"type":"module"}');
 // Fixture-only ESM loader. Install root's pinned Three 0.170.0 if absent.
 // Browser diagnostic disables the skinned-human fetch; no game asset is replaced.
 const pkg=JSON.parse(readFileSync('node_modules/three/package.json'));
 if(pkg.version!=='0.170.0')throw Error('Three 0.170.0 expected');
 const loader=readFileSync('node_modules/three/examples/jsm/loaders/GLTFLoader.js','utf8')
  .replace("from 'three'","from './three.module.js'").replace('../utils/BufferGeometryUtils.js','./BufferGeometryUtils.js');
 const utils=readFileSync('node_modules/three/examples/jsm/utils/BufferGeometryUtils.js','utf8').replace("from 'three'","from './three.module.js'");
 put(resolve(floor,'gltf.js'),loader);put(resolve(floor,'BufferGeometryUtils.js'),utils);
}
for(const f of ['bench.test.mjs','export-geometry.mjs','geometry-preview.py','browser.py'])put(resolve(root,f),readFileSync(new URL(f,here)));
mkdirSync(resolve(root,'evidence'),{recursive:true});
console.log('Prepared '+manifest.files.length+' exact parent blobs per revision and pinned Three.');

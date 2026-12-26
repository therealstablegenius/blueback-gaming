// From repository root: node docs/.../prepare-fixture.mjs /tmp/paseo-pair
// Requires the pinned parent commit and Three 0.170.0 already installed.
// Writes only the two offline static source fixtures to a new directory.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const out=resolve(process.argv[2]||'paseo-pair');
if(existsSync(out))throw Error('Fixture output already exists; choose a new directory.');
const manifest=JSON.parse(readFileSync(new URL('./fixture-manifest.json',import.meta.url)));
const three=readFileSync(process.env.THREE_MODULE||'node_modules/three/build/three.module.js');
const hash=(data)=>createHash('sha256').update(data).digest('hex');
if(hash(three)!=='ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb')throw Error('Three 0.170.0 source checksum mismatch');
function put(path,data){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,data);}
function gitBlob(data){return createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');}
const change=new Set(['paseo.js','paseo-render.js']);
for(const f of [...manifest.floor,...manifest.shared]){
 const b=execFileSync('git',['show',manifest.parent+':'+f.path],{maxBuffer:16*1024*1024});
 if(gitBlob(b)!==f.sha)throw Error('Parent source mismatch '+f.path);
 if(manifest.floor.includes(f)){put(resolve(out,'before',f.serve),b);put(resolve(out,'floor',f.serve),change.has(f.serve)?readFileSync(f.path):b);}
 else put(resolve(out,f.serve),b);
}
for(const scope of ['before','floor'])put(resolve(out,scope,'three.module.js'),three);
put(resolve(out,'package.json'),JSON.stringify({type:'module'}));
console.log('Verified',manifest.floor.length+manifest.shared.length,'parent blobs and pinned Three; staged exact candidate runtime from working tree.');

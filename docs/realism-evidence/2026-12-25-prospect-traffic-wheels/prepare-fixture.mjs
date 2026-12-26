import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const manifest=JSON.parse(readFileSync(new URL('./fixture-manifest.json',import.meta.url)));
const root=resolve(process.argv[2]||'prospect-wheel-pair');
if(existsSync(root))throw Error('Choose a fresh output directory');
const three=readFileSync(process.env.THREE_MODULE||'node_modules/three/build/three.module.js');
const hex=(name,data)=>createHash(name).update(data).digest('hex');
if(hex('sha256',three)!==manifest.threeSHA256)throw Error('Incorrect Three module');
const put=(p,data)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,data)};
for(const f of manifest.files){
 const b=execFileSync('git',['show',manifest.parent+':'+f.path],{maxBuffer:16*1024*1024});
 if(hex('sha1',Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]))!==f.sha)throw Error('Parent blob mismatch: '+f.path);
 put(resolve(root,'baseline',f.path),b);
 put(resolve(root,'candidate',f.path),f.path==='axiom0-casino/floor/prospect-outside.js'?readFileSync(f.path):b);
}
for(const scope of ['baseline','candidate']){
 put(resolve(root,scope,'package.json'),JSON.stringify({type:'module'}));
 put(resolve(root,scope,'axiom0-casino/floor/three.module.js'),three);
}
console.log('Prepared '+manifest.files.length+' exact source blobs per revision with pinned Three; candidate outside module from working tree.');

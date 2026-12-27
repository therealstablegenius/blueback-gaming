// Narrow offline QA bundle for the dump truck action room. No deployment and no
// restricted assessment data; every imported runtime asset is hash recorded.
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve,basename,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {parse} from 'acorn';
const output=process.env.QA_OUTPUT_DIR||'evidence/2026-12-27-dump';
const root=resolve('axiom0-casino/floor'),out=resolve(output,'offline-assets/casino-floor');
mkdirSync(out,{recursive:true});const manifest={entry:'practice3d.html?lab=dump',assets:{},scope:'Isolated local QA only, not a production package'};
function stage(name){
 if(Object.hasOwn(manifest.assets,name))return;
 if(basename(name)!==name||!/^[-\w.]+\.(?:html|css|js)$/.test(name)||/^simkit-(?:human|technical)-tracks/.test(name))throw Error('Disallowed dependency '+name);
 const from=name==='three.module.js'?resolve('node_modules/three/build/three.module.js'):join(root,name);
 if(!existsSync(from))throw Error('Missing dependency '+name);const body=readFileSync(from);
 manifest.assets[name]={bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')};
 copyFileSync(from,join(out,name));
 if(name.endsWith('.html'))for(const m of body.toString().matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g))stage(m[1]);
 else if(name.endsWith('.js'))for(const n of parse(body.toString(),{ecmaVersion:'latest',sourceType:'module'}).body)
  if(n.source?.value){if(!n.source.value.startsWith('./'))throw Error('Nonlocal import '+n.source.value);stage(n.source.value.slice(2));}
}
stage('practice3d.html');
writeFileSync(resolve(output,'offline-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(Object.keys(manifest.assets).length+' assets staged, '+Object.values(manifest.assets).reduce((s,a)=>s+a.bytes,0)+' bytes; all local direct imports resolved.');

// Isolated simulator browser-test artifact. This is not a production build.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { parse } from 'acorn';
const source=resolve('axiom0-casino/floor');
const out=resolve('dist-school-preview/casino-floor');
const restricted=new Set(['simkit-human-tracks.js','simkit-technical-tracks.js']);
const seen=new Set();
rmSync(out,{recursive:true,force:true});
function copy(name){
 if(seen.has(name))return;
 if(restricted.has(name)||name.startsWith('../')||name.startsWith('/'))throw Error('Forbidden or escaped source: '+name);
 seen.add(name);
 const from=name==='three.module.js'?resolve('node_modules/three/build/three.module.js'):join(source,name);
 if(!existsSync(from))throw Error('Missing school preview dependency: '+name);
 const to=join(out,name);mkdirSync(dirname(to),{recursive:true});copyFileSync(from,to);
 const content=readFileSync(from,'utf8');
 const deps=[];
 if(name.endsWith('.html')){
  for(const m of content.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g))if(!m[1].startsWith('/')&&!m[1].includes(':'))deps.push(m[1]);
 }else if(name.endsWith('.js')){
  for(const n of parse(content,{ecmaVersion:'latest',sourceType:'module'}).body)if(n.source?.value?.startsWith('.'))deps.push(n.source.value);
 }
 for(const p of deps)copy(relative(out,resolve(dirname(to),p)));
}
for(const n of ['cdl','flight','dump','law','swim','broker','barber','blockchain','specialty'])copy(n+'-school.html');
for(const n of ['vehicle-practice','practice3d','dump-practice','engine-study','preflight-study','simkit-atc-replay'])copy(n+'.html');
console.log('School-only preview:',seen.size,'files, no restricted track assets.');

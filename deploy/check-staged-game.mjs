// node deploy/check-staged-game.mjs <known-good-build> <unpacked-staging-copy>
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,statSync,realpathSync} from 'node:fs';
import {join,relative} from 'node:path';
const [base,stage]=process.argv.slice(2).map(p=>realpathSync(p));
if(!stage || base===stage) throw Error('Supply distinct build and staging directories');
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const errors=[];
let count=0;
function check(dir){
 for(const item of readdirSync(dir,{withFileTypes:true})){
  const file=join(dir,item.name),name=relative(base,file);
  if(item.isDirectory()){check(file);continue}
  if(!/\.(?:[cm]?js|html?|css|wasm|json|glsl|wgsl|glb|gltf)$/i.test(name))continue;
  count++;
  try{
   if(hash(file)!==hash(join(stage,name))) errors.push('Changed: '+name);
  }catch{errors.push('Missing or unreadable: '+name)}
 }
}
if(!statSync(join(base,'casino-floor','index.html')).size)throw Error('Missing game entry');
check(base);
if(count<2)throw Error('Incomplete reference build');
console.log(count+' game files compared, '+errors.length+' problems');
if(errors.length){console.error(errors.slice(0,50).join('\n'));process.exitCode=1}

import {writeFileSync} from 'node:fs';
for(const variant of ['baseline','candidate']){
 const m=await import('./'+variant+'/axiom0-casino/floor/she-devil-street-kit.js');
 for(const [tier,plain] of [['near',false],['far',true]]){
  const s=new m.Shape(plain);m.PROPS.bench(s);
  writeFileSync('evidence/'+variant+'-'+tier+'.json',JSON.stringify(s));
 }
}

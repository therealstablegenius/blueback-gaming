import {readFileSync,writeFileSync} from 'node:fs';
const engine=readFileSync(new URL('../src/casino-engine.js',import.meta.url),'utf8');
const ez=readFileSync(new URL('../src/ezmerelda.js',import.meta.url),'utf8');
const rtp=readFileSync(new URL('../src/rtp.generated.js',import.meta.url),'utf8');
const tpl=readFileSync(new URL('../src/index.template.html',import.meta.url),'utf8');
for(const [ph,code] of [['/*__ENGINE__*/',engine],['/*__EZMERELDA__*/',ez],['/*__RTP__*/',rtp]]){
  if(!tpl.includes(ph))throw new Error('missing '+ph);
  if(code.includes('</script>'))throw new Error('script close in source');
}
writeFileSync(new URL('../index.html',import.meta.url),
  tpl.replace('/*__ENGINE__*/',()=>engine)
     .replace('/*__EZMERELDA__*/',()=>ez)
     .replace('/*__RTP__*/',()=>rtp));
console.log('built index.html');

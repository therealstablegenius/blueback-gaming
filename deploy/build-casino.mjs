import {buildSync} from 'esbuild';
import {cpSync,existsSync,mkdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const floorFiles=['index.html','floor.css','crypto-lite.js','engine.js','floor.js','tv.js','rack.js','dealer-portrait.js','dominoes.js','rooms.js','opening.js','walk.js'];
export function buildCasino(out=join(repo,'dist-casino')) {
  out=resolve(out);
  // Never erase source files or an arbitrary output directory.
  if(out!==join(repo,'dist-casino'))throw Error('Build output must be dist-casino');
  const rootPublic=join(repo,'public'),floor=join(repo,'axiom0-casino','floor');
  for(const artifact of ['media/rooms.webp','media/blueback-opening.mp4','media/opening-poster.webp','index.html','room.html','room.js','club-api.js','admin.html','admin.js','sw.js']) {
    const file=join(rootPublic,artifact);
    if(!existsSync(file)||!statSync(file).size)throw Error('Missing required asset: '+artifact);
  }
  for(const name of floorFiles)if(!existsSync(join(floor,name)))throw Error('Missing floor asset: '+name);
  const priorVideo=join(floor,'hrm-opening.mp4'),priorPoster=join(floor,'hrm-seal-poster.jpg');
  const preservedOpening=existsSync(priorVideo)&&existsSync(priorPoster)&&statSync(priorVideo).size>100000&&statSync(priorPoster).size>10000;
  let floorHtml=readFileSync(join(floor,'index.html'),'utf8');
  // If the newer floor cut is absent in Git, use the existing checked-in
  // lobby opening rather than leave missing files. Retain the real root video.
  if(!preservedOpening)floorHtml=floorHtml.replace('poster="hrm-seal-poster.jpg"','poster="/media/opening-poster.webp"').replace('src="hrm-opening.mp4"','src="/media/blueback-opening.mp4"');
  rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
  cpSync(rootPublic,out,{recursive:true});
  buildSync({entryPoints:[join(repo,'graphics/table.js')],bundle:true,minify:true,format:'iife',target:'es2022',outfile:join(out,'blueback3d.js')});
  cpSync(join(repo,'graphics/THREE-LICENSE.txt'),join(out,'THREE-LICENSE.txt'));
  const target=join(out,'casino-floor');mkdirSync(target);
  cpSync(join(repo,'node_modules/three/build/three.module.js'),join(target,'three.module.js'));
  for(const name of floorFiles)cpSync(join(floor,name),join(target,name));
  writeFileSync(join(target,'index.html'),floorHtml);
  if(preservedOpening){cpSync(priorVideo,join(target,'hrm-opening.mp4'));cpSync(priorPoster,join(target,'hrm-seal-poster.jpg'));}
  const standalone=readFileSync(join(repo,'blueback-casino','index.html'),'utf8')
    .replace('<summary>Ezmerelda\'s brain — Ollama connector</summary>',"<summary>Ezmerelda — local narration</summary><p>Managed SaaS: Ollama is disabled pending verification audit.</p>")
    .replace(/<p class="fine">Ezmerelda hosts from her local brain by default[\s\S]*?<\/p>/,'<p class="fine">Ezmerelda uses local deterministic narration on the managed service.</p>')
    .replace('id="ollamaTest"','id="ollamaTest" disabled')
    .replace('id="ollamaEndpoint"','id="ollamaEndpoint" disabled')
    .replace('id="ollamaModel"','id="ollamaModel" disabled')
    .replace('Not tested. Local brain hosting.','Local brain hosting. Managed Ollama connection disabled.');
  writeFileSync(join(out,'slots.html'),standalone);
  cpSync(join(repo,'orbital-slots','index.html'),join(out,'orbital.html'));
  return {out,preservedOpening};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const r=buildCasino();
  console.log('Built full casino:',r.out);
  console.log(r.preservedOpening?'Original floor opening preserved.':'Floor uses existing checked-in Blueback opening; separate HRM cut not in source.');
}

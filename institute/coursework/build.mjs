import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {directory,tracks} from './catalog.mjs';
import {publicPractice} from './public-practice.mjs';

// Only public course descriptions reach the static site. Private work, full
// tests and all grade decisions stay inside the Azure request handler.
export function buildCampus(out,host=process.env.AZURE_HOST){
  const web=name=>new URL('./web/'+name,import.meta.url);
  const origin=/^blueback-[a-z0-9-]+\.[a-z0-9-]+\.cloudapp\.azure\.com$/.test(host||'')?'https://'+host:'';
  const data=JSON.stringify({tracks,directory,publicPractice,origin});
  writeFileSync(join(out,'bu-campus.js'),'const catalog = '+data+';\n'+readFileSync(web('campus.js'),'utf8'));
  copyFileSync(web('campus.css'),join(out,'bu-campus.css'));
  copyFileSync(web('campus.html'),join(out,'university-directory.html'));
  const entry=join(out,'casino-floor','institute.html');
  const html=readFileSync(entry,'utf8');
  const link='<a class="button" href="/university-directory.html">Course directory &amp; campus</a>';
  if(!html.includes('/university-directory.html')){
    if(!html.includes('<p class="actions">')) throw Error('Check the Institute entry point');
    writeFileSync(entry,html.replace('<p class="actions">',x=>x+link+' '));
  }
  const updated=readFileSync(entry,'utf8');
  if(!updated.includes('/university-directory.html#practice')){
    writeFileSync(entry,updated.replace('<p class="actions">',x=>x+'<a class="button" href="/university-directory.html#practice">Practice all 67 courses</a> '));
  }
  const practice=join(out,'casino-floor','practice.html');
  const old=readFileSync(practice,'utf8');
  if(!old.includes('/university-directory.html#practice')){
    writeFileSync(practice,old.replace('</h1>', '</h1><p><a href="/university-directory.html#practice">Open the expanded Blueback University practice center · 67 courses</a></p>'));
  }
}

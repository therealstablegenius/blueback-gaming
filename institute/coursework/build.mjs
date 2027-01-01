import {existsSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {directory,tracks} from './catalog.mjs';
import {publicPractice} from './public-practice.mjs';
import {bridgeCampusBundle} from './bridge-campus-build.mjs';

// Only public course descriptions reach the static site. Private work, full
// tests and all grade decisions stay inside the Azure request handler.
export function buildCampus(out,host=process.env.AZURE_HOST){
  const web=name=>new URL('./web/'+name,import.meta.url);
  const origin=/^blueback-[a-z0-9-]+\.[a-z0-9-]+\.cloudapp\.azure\.com$/.test(host||'')?'https://'+host:'';
  const data=JSON.stringify({tracks,directory,publicPractice,origin});
  // Append only the public formative module to the existing allowlisted campus asset.
  // Keep its source independently testable; no new root asset or server route.
  writeFileSync(join(out,'bu-campus.js'),'const catalog = '+data+';\n'+readFileSync(web('metacognitive-algebra.mjs'),'utf8')+'\n'+readFileSync(web('career-spreadsheet.mjs'),'utf8')+'\n'+readFileSync(web('study-smart.mjs'),'utf8')+'\n'+readFileSync(web('study-smart-view.js'),'utf8')+'\n'+bridgeCampusBundle()+'\n'+readFileSync(web('bridge-campus-view.js'),'utf8')+'\n'+readFileSync(web('campus.js'),'utf8'));
  copyFileSync(web('campus.css'),join(out,'bu-campus.css'));
  copyFileSync(web('campus.html'),join(out,'university-directory.html'));
  // Both pages use the same public course IDs. Keep the main page light:
  // practice questions and the campus application load only on the campus.
  copyFileSync(web('study-view.js'),join(out,'bu-study-view.js'));
  copyFileSync(web('study-pass.mjs'),join(out,'bu-study-pass.js'));
  const listing=directory.map(({id,title,track,topics,order,project})=>({id,title,track,topics,order,project}));
  writeFileSync(join(out,'bu-course-list.js'),
    'export const classes = '+JSON.stringify(listing)+';\nexport const tracks = '+JSON.stringify(tracks)+';\n');
  // Keep the entry page functional even on hosts that omit the root list asset.
  const entry=join(out,'casino-floor','institute.js');
  if(existsSync(entry)){
    const code=readFileSync(entry,'utf8');
    const start='// BEGIN generated public listing', end='// END generated public listing';
    const pattern=/^import \{ classes, tracks \} from ['"]\.\.\/bu-course-list\.js['"];|^\/\/ BEGIN generated public listing[\s\S]*?^\/\/ END generated public listing/m;
    if(!pattern.test(code)) throw Error('University course list import changed');
    writeFileSync(entry,code.replace(pattern,()=>[start,
      'const classes = '+JSON.stringify(listing)+';',
      'const tracks = '+JSON.stringify(tracks)+';',end].join('\n')));
  }
  const practice=join(out,'casino-floor','practice.html');
  const old=readFileSync(practice,'utf8');
  if(!old.includes('/university-directory.html#practice')){
    writeFileSync(practice,old.replace('</h1>', '</h1><p><a href="/university-directory.html#practice">Open the expanded Blueback University practice center · 67 courses</a></p>'));
  }
}

// Read-only course crosswalk verifier. Run from the repository root with Node.
// No network, dependency install, app evaluation, learner records or writes.
// Source hash comparisons use Git blob framing; fail closed for changed inputs.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

function derive(s) {
  const fail = m => { throw Error(m); };
  const assert = (b,m) => { if(!b) fail(m); };
  const safeId = id => typeof id === 'string' && /^[A-Z]{3,4}-\d{3}$/.test(id);
  const map = () => new Map();
  const add=(m,k,v)=>{assert(safeId(k)&&!m.has(k),'invalid or duplicate course: '+k);m.set(k,v)};
  const read = p => { assert(typeof s[p]==='string'&&s[p].length>0,'source missing: '+p);return s[p].replace(/\r\n/g,'\n'); };
  const tracks=['broker','captain','cdl','core','extra','medicine','pilot','youth'];
  const plans=map(), registrar=map(), legacy=map(), publicRows=map();
  for(const track of tracks){
    const path=`institute/coursework/subjects/${track}.md`, lines=read(path).split('\n');
    let hs=[];for(let i=0;i<lines.length;i++)if(lines[i].startsWith('## '))hs.push(i);
    assert(hs.length>0,'no plan headings:'+path);
    for(let j=0;j<hs.length;j++){
      const i=hs[j], m=lines[i].match(/^## ([A-Z]{3,4}-\d{3}) · (.+)$/);
      assert(m&&m[2].trim()===m[2],'malformed plan heading:'+path+':'+(i+1));
      const block=lines.slice(i+1,hs[j+1]??lines.length);
      const label=block.find(l=>l.startsWith('**'));
      let declared=label?.startsWith('**Existing course · proposed semester**')?'existing-proposed-semester':label?.startsWith('**Proposed course**')?'proposed-course':null;
      assert(declared,'unknown plan status:'+m[1]);
      const rows=block.filter(l=>/^\| \d+ \|/.test(l)).map(l=>l.split('|').slice(1,-1).map(x=>x.trim()));
      assert(rows.length===19,'unexpected row count:'+m[1]);
      rows.forEach((r,n)=>assert(r.length===(n>=9&&n<14?6:3)&&r.every(Boolean)&&Number(r[0])===1+(n<9?n:(n-9)%5),'bad table row:'+m[1]+':'+n));
      for(let k=0;k<5;k++){assert(new Set(rows[9+k].slice(2)).size===4,'duplicate choices:'+m[1]);assert(/^[ABCD]$/.test(rows[14+k][1]),'bad key:'+m[1]);}
      add(plans,m[1],{track,title:m[2],path,headingLine:i+1,declaredStatus:declared,assignments:9,casePracticeItems:5,rationaleRows:5,sequence:j+1});
    }
  }
  const catPath='institute/src/catalog.mjs', cat=read(catPath), mirror=read('axiom0-casino/floor/institute-catalog.js');
  assert(cat===mirror,'registrar and floor catalog mismatch');
  const lines=cat.split('\n'), lo=lines.findIndex(l=>l==='export const COURSES = ['), hi=lines.findIndex((l,i)=>i>lo&&l==='];');
  assert(lo>=0&&hi>lo,'catalog declaration missing');
  const decode=x=>x.replace(/\\u([0-9a-fA-F]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\'/g,"'").replace(/\\\\/g,'\\');
  for(let i=lo+1;i<hi;i++){let l=lines[i];if(!l.trim())continue;const m=l.match(/^\s*\{ id: '([^']+)', track: '([^']+)', level: (\d+), title: '((?:\\.|[^'])*)', units: (\d+), free: (true|false),/);
    assert(m,'bad catalog row:'+i);assert(tracks.includes(m[2])&&m[2]!=='extra','unknown registrar track:'+m[1]);
    add(registrar,m[1],{title:decode(m[4]),track:m[2],line:i+1,units:Number(m[5]),level:Number(m[3]),legacyFreeFlag:m[6]==='true'});
  }
  const prLo=lines.findIndex(l=>l==='export const PROGRAMS = ['),prHi=lines.findIndex((l,i)=>i>prLo&&l==='];');
  assert(prLo>=0&&prHi>prLo,'program declaration missing');
  const programs=[], seen=new Set();
  for(let i=prLo+1;i<prHi;i++){const l=lines[i];if(!l.trim())continue;const m=l.match(/^\s*\{ id: '([A-Z-]+)', title: '((?:\\.|[^'])*)', courses: \[([^\]]+)\],/);
    assert(m&&!seen.has(m[1]),'invalid or duplicate program:'+i);seen.add(m[1]);const ids=m[3].split(',').map(x=>x.trim().match(/^'([^']+)'$/)?.[1]);
    assert(ids.length&&new Set(ids).size===ids.length&&ids.every(id=>registrar.has(id)),'dangling/duplicate program course:'+m[1]);
    programs.push({id:m[1],title:decode(m[2]),line:i+1,courseIds:ids,withoutNineWeekPlan:ids.filter(id=>!plans.has(id))});
  }
  const legacyLines=read('axiom0-casino/floor/institute-tests.js').split('\n');
  let current=null;
  for(let i=0;i<legacyLines.length;i++){const l=legacyLines[i];const m=l.match(/^\s*'([^']+)': \[$/);
    if(m){assert(current===null&&registrar.has(m[1]),'invalid legacy bank:'+m[1]);current=m[1];add(legacy,current,{line:i+1,items:0});}
    else if(/^\s*Q\(/.test(l)){assert(current,'unmapped legacy item');legacy.get(current).items++;}
    else if(/^\s*\],$/.test(l)&&current!==null){assert(legacy.get(current).items>0,'empty legacy bank:'+current);current=null;}
  }
  assert(current===null&&legacy.size===registrar.size,'legacy bank coverage incomplete');
  for(const [i,l] of read('institute/coursework/public-practice.txt').split('\n').entries()){
    if(!l.trim()||l.startsWith('#'))continue;
    const f=l.split('|');assert(f.length===7&&f.every(Boolean)&&plans.has(f[0]),'bad public bank row:'+i);
    assert(new Set(f.slice(2,6)).size===4,'duplicate public choices:'+i);
    publicRows.set(f[0],(publicRows.get(f[0])??0)+1);
  }
  assert(publicRows.size===plans.size&&[...publicRows.values()].every(n=>n===2),'public bank exact two per plan required');
  const pp=read('institute/coursework/public-practice.mjs');
  assert(pp.includes('Object.fromEntries(directory.map(c=>[c.id,[]]))'),'public practice mapping changed');
  const generated=pp.match(/for\(const \[i,c\] of directory\.entries\(\)\)\{([\s\S]*?)\n\}/);
  assert(generated&&generated[1].includes('b.push(')&&generated[1].match(/\bitem\(/g)?.length===3,'generated practice count changed');
  const rows=[...new Set([...plans.keys(),...registrar.keys()])].sort().map(id=>{
    const p=plans.get(id)??null,r=registrar.get(id)??null,l=legacy.get(id)??null;
    if(p&&r)assert(p.track===r.track&&p.title===r.title&&p.declaredStatus==='existing-proposed-semester','title/track/status conflict:'+id);
    if(p&&!r)assert(p.declaredStatus==='proposed-course','unmatched existing claim:'+id);
    return {id,title:p?.title??r.title,track:p?.track??r.track,relationship:p&&r?'plan-and-registrar':p?'plan-only':'registrar-only',plan:p,registrar:r,legacyPractice:l,publicPracticeAuthored:publicRows.get(id)??0,publicPracticeGenerated:p?3:0,generatedSelfStudyDirectory:!!p,academicReadiness:'unverified',action:id==='MED-201'||id==='MED-210'?'reconcile legacy formative material with a clinical-expert-reviewed adult plan; no automatic credential/child-catalog promotion':p&&!r?'keep existing plan-derived free self-study; no registrar promotion':'review full instruction, outcomes, media, assessment and QA before readiness claim'};
  });
  const count=(r)=>rows.filter(x=>x.relationship===r).length;
  const summary={uniqueIds:rows.length,plans:plans.size,registrar:registrar.size,matched:count('plan-and-registrar'),planOnly:count('plan-only'),registrarOnly:count('registrar-only'),assignments:rows.reduce((n,x)=>n+(x.plan?.assignments??0),0),casePractice:rows.reduce((n,x)=>n+(x.plan?.casePracticeItems??0),0),rationales:rows.reduce((n,x)=>n+(x.plan?.rationaleRows??0),0),authoredPublicPractice:rows.reduce((n,x)=>n+x.publicPracticeAuthored,0),generatedPublicPractice:rows.reduce((n,x)=>n+x.publicPracticeGenerated,0),legacyPractice:rows.reduce((n,x)=>n+(x.legacyPractice?.items??0),0),programs:programs.length,programCourseReferences:programs.reduce((n,p)=>n+p.courseIds.length,0)};
  const trackCounts=tracks.map(track=>({track,plans:rows.filter(x=>x.track===track&&x.plan).length,registrar:rows.filter(x=>x.track===track&&x.registrar).length,matched:rows.filter(x=>x.track===track&&x.relationship==='plan-and-registrar').length,planOnly:rows.filter(x=>x.track===track&&x.relationship==='plan-only').length,registrarOnly:rows.filter(x=>x.track===track&&x.relationship==='registrar-only').length}));
  return {summary,trackCounts,rows,programs};
}

function runFixtures(derive,src) {
 const base=derive(src), cases=[];
 function reject(label,mutate){const s={...src};mutate(s);let failed=false;try{derive(s)}catch(e){failed=true}if(!failed)throw Error('negative fixture accepted: '+label);cases.push(label);}
 const p="institute/coursework/subjects/medicine.md", c="institute/src/catalog.mjs", m="axiom0-casino/floor/institute-catalog.js", legacy="axiom0-casino/floor/institute-tests.js", pp="institute/coursework/public-practice.txt", gen="institute/coursework/public-practice.mjs";
 const both=(s,fn)=>{s[c]=fn(s[c]);s[m]=fn(s[m])};
 reject("duplicate plan ID",s=>s[p]=s[p].replace("## MED-110","## MED-101"));
 reject("lowercase plan ID",s=>s[p]=s[p].replace("## MED-110","## med-110"));
 reject("malformed plan heading",s=>s[p]=s[p].replace("## MED-110 ·","## MED-110 /"));
 reject("matched title drift",s=>s[p]=s[p].replace("## MED-110 · The Human Body: Anatomy in 3D","## MED-110 · Anatomy model"));
 reject("missing plan source",s=>delete s[p]);
 reject("bad assignment number",s=>s[p]=s[p].replace("| 1 | Morphology","| 8 | Morphology"));
 reject("unrecognized completion label",s=>s[p]=s[p].replace("**Existing course · proposed semester**","**Complete course**"));
 reject("registrar/floor disagreement",s=>s[c]=s[c].replace("Nurse Aide","Nursing Aide"));
 reject("duplicate registrar ID",s=>both(s,x=>x.replace("id: 'MED-210', track:","id: 'MED-201', track:")));
 reject("unknown registrar track",s=>both(s,x=>x.replace("id: 'MED-201', track: 'medicine'","id: 'MED-201', track: 'invalid'")));
 reject("dangling certificate reference",s=>both(s,x=>x.replace("'MED-120', 'MED-210']","'MED-120', 'MED-999']")));
 reject("duplicate certificate reference",s=>both(s,x=>x.replace("'MED-120', 'MED-210']","'MED-120', 'MED-120']")));
 reject("duplicate certificate",s=>both(s,x=>x.replace("id: 'EMT-PATH', title:","id: 'EKG-PATH', title:")));
 reject("missing legacy bank",s=>s[legacy]=s[legacy].replace(/  'MED-210': \[\n[\s\S]*?\n  \],\n/,""));
 reject("unknown legacy course",s=>s[legacy]=s[legacy].replace("  'MED-210': [","  'MED-999': ["));
 reject("duplicate legacy bank",s=>s[legacy]=s[legacy].replace("  'MED-210': [","  'MED-201': ["));
 reject("unknown public practice course",s=>s[pp]=s[pp].replace(/^DISC-100\|/,"ZZZ-001|"));
 reject("missing public practice row",s=>s[pp]=s[pp].replace(/^.*\n/,""));
 reject("malformed public practice row",s=>s[pp]=s[pp].replace(/^DISC-100\|/,"DISC-100#"));
 reject("public practice mapping drift",s=>s[gen]=s[gen].replace("Object.fromEntries(directory.map(c=>[c.id,[]]))","{}"));
 reject("generated practice count drift",s=>s[gen]=s[gen].replace("item('Which reflection","unrecognized('Which reflection"));
 const positive=[
  ["69 unique union IDs",base.rows.length===69&&new Set(base.rows.map(r=>r.id)).size===69],
  ["67 plan directory IDs",base.rows.filter(r=>r.generatedSelfStudyDirectory).length===67],
  ["37 registrar IDs",base.rows.filter(r=>r.registrar).length===37],
  ["35 exact matches",base.rows.filter(r=>r.relationship==="plan-and-registrar").length===35],
  ["32 free self-study plan-only",base.rows.filter(r=>r.relationship==="plan-only"&&r.generatedSelfStudyDirectory&&!r.registrar).length===32],
  ["2 registrar-only, specific IDs",base.rows.filter(r=>r.relationship==="registrar-only").map(r=>r.id).join(",")==="MED-201,MED-210"],
  ["CNA 3 existing legacy items",base.rows.find(r=>r.id==="MED-201")?.legacyPractice.items===3],
  ["EMT 4 existing legacy items",base.rows.find(r=>r.id==="MED-210")?.legacyPractice.items===4],
  ["all plans have 9 assignments, 5 case items, 5 keys",base.rows.filter(r=>r.plan).every(r=>r.plan.assignments===9&&r.plan.casePracticeItems===5&&r.plan.rationaleRows===5)],
  ["all plan public banks 2+3, no registrar-only public banks",base.rows.every(r=>r.plan?r.publicPracticeAuthored===2&&r.publicPracticeGenerated===3:r.publicPracticeAuthored===0&&r.publicPracticeGenerated===0)],
  ["12 programs, 40 references",base.programs.length===12&&base.programs.reduce((n,p)=>n+p.courseIds.length,0)===40],
  ["only EMT-PATH contains missing plan",base.programs.filter(p=>p.withoutNineWeekPlan.length).map(p=>p.id+":"+p.withoutNineWeekPlan.join(",")).join(";")==="EMT-PATH:MED-210"],
  ["no ready course inferred",base.rows.every(r=>r.academicReadiness==="unverified")],
  ["deterministic rerun",JSON.stringify(base)===JSON.stringify(derive(src))]
 ];
 for(const [label,ok] of positive)if(!ok)throw Error('positive fixture failed: '+label);
 return {positive:positive.map(x=>x[0]),negative:cases};
}

const manifest=JSON.parse(readFileSync('institute/coursework/academic-catalog-crosswalk-20261229.json','utf8'));
assert.equal(manifest.id, 'BBU-CATALOG-20261229-02');
assert.equal(manifest.status, 'held-source-structural-reconciliation');
const src={};
for(const pin of manifest.source.files){
  assert.match(pin.blob,/^[a-f0-9]{40}$/);
  assert.ok(!Object.hasOwn(src,pin.path),'Duplicate pin: '+pin.path);
  assert.match(pin.path,/^(?:institute\/|axiom0-casino\/floor\/)[a-zA-Z0-9/._-]+$/);
  assert.ok(!pin.path.split('/').includes('..'),'Path traversal');
  const bytes=readFileSync(pin.path);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(hash,pin.blob,'Source changed: '+pin.path);
  src[pin.path]=bytes.toString('utf8');
}
assert.deepEqual(derive(src),manifest.inventory);
const tests=runFixtures(derive,src);
assert.deepEqual(tests.positive,manifest.tests.positive);
assert.deepEqual(tests.negative,manifest.tests.negativeRejected);
assert.equal(manifest.privacy.piiCollected,false);
assert.equal(manifest.release.state,'held');
assert.equal(manifest.privateSite.learnerActivity,null);
assert.equal(manifest.privateSite.aggregateMastery,null);
console.log(JSON.stringify({sourcePins:manifest.source.files.length,positive:tests.positive.length,negativeRejected:tests.negative.length,summary:manifest.inventory.summary},null,2));

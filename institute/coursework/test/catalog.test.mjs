import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,cpSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {courses,directory,tracks,grade,threshold} from '../catalog.mjs';
import {buildCampus} from '../build.mjs';
import {publicPractice,scorePractice} from '../public-practice.mjs';
import {COURSES} from '../../src/catalog.mjs';

const floor=new URL('../../../axiom0-casino/floor/',import.meta.url);
const source=file=>readFileSync(new URL(file,floor),'utf8');
test('nine courses per track plus four extras and no catalog changes',()=>{
  assert.equal(courses.length,67);
  assert.equal(tracks.length,8);
  for(const t of tracks)assert.equal(courses.filter(c=>c.track===t.id).length,t.id==='extra'?4:9);
  assert.equal(directory.filter(c=>c.existing).length,35);
  assert.deepEqual(COURSES.filter(c=>!directory.some(x=>x.id===c.id)).map(c=>c.id),['MED-201','MED-210']);
  assert.equal(source('institute-catalog.js'),readFileSync(new URL('../../src/catalog.mjs',import.meta.url),'utf8'));
  assert.equal(new Set(directory.map(c=>c.title)).size,67);
  assert.ok(directory.every(c=>!c.preview.includes('proposed semester**')));
});
test('603 weekly tasks, 335 distinct practice questions, correct keys, traceable sources',async()=>{
  const {TESTS}=await import('data:text/javascript;base64,'+Buffer.from(source('institute-tests.js')).toString('base64'));
  const seen=new Set(Object.values(TESTS).flat().map(x=>x.q));
  let count=0;
  for(const c of courses){
    assert.equal(c.weeks.length,9);assert.equal(c.questions.length,5);
    for(const w of c.weeks)assert.ok(w.task.length>12&&w.seminar.length>40);
    for(const q of c.questions){
      assert.equal(seen.has(q.q),false,q.q);seen.add(q.q);count++;
      assert.ok(q.why&&q.src&&q.choices[q.a]);assert.equal(new Set(q.choices).size,4);
    }
  }
  assert.equal(count,335);
});
test('threshold is exact and malformed submissions do not score',()=>{
  const q=courses[0].questions,a=q.map(x=>x.a);
  assert.equal(threshold,80);
  assert.equal(grade(q,a).score,100);
  a[0]=(a[0]+1)%4;assert.equal(grade(q,a).pass,true);
  a[1]=(a[1]+1)%4;assert.equal(grade(q,a).pass,false);
  assert.equal(grade(q,[-1,0,1,2,3]),null);assert.equal(grade(q,[]),null);
  assert.equal(grade(Array(100).fill({a:1}),[...Array(79).fill(1),...Array(21).fill(0)]).pass,false);
});
test('only public course information ships and the entry is additive and idempotent',t=>{
  const out=mkdtempSync(join(tmpdir(),'bu-static-'));t.after(()=>rmSync(out,{recursive:true,force:true}));
  mkdirSync(join(out,'casino-floor'));const entry=join(out,'casino-floor/institute.html');
  cpSync(new URL('institute.html',floor),entry);
  cpSync(new URL('practice.html',floor),join(out,'casino-floor','practice.html'));
  buildCampus(out);buildCampus(out);
  const html=readFileSync(entry,'utf8');
  assert.equal(html.split('href="/university-directory.html"').length,2);
  assert.equal(html.split('href="/university-directory.html#practice"').length,2);
  assert.equal(readFileSync(join(out,'casino-floor','practice.html'),'utf8').split('/university-directory.html#practice').length,2);
  assert.ok(html.includes('institute.js'));
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length);
  assert.doesNotMatch(html,/Online enrollment opens soon|mailto:/i);
  for(const id of ['catalog','enroll']){
    assert.ok(html.includes('aria-controls="'+id+'"'));
    assert.ok(html.includes('id="'+id+'" role="tabpanel"'));
  }
  const listing=readFileSync(join(out,'bu-course-list.js'),'utf8');
  const cards=JSON.parse(listing.split('export const classes = ')[1].split(';\n')[0]);
  assert.deepEqual(cards.map(c=>c.id),directory.map(c=>c.id));
  assert.ok(cards.every(c=>c.topics.length===9&&!c.questions&&!c.weeks&&!c.answers));
  for(const f of ['bu-study-pass.js','bu-study-view.js']){
    assert.doesNotMatch(readFileSync(join(out,f),'utf8'),/fetch\(|sendBeacon|XMLHttpRequest/);
  }
  const bundle=readFileSync(join(out,'bu-campus.js'),'utf8');
  for(const c of courses)for(const q of c.questions)assert.ok(!bundle.includes(JSON.stringify(q.q).slice(1,-1)),q.q);
  for(const qs of Object.values(publicPractice))for(const q of qs)assert.ok(bundle.includes(JSON.stringify(q.q).slice(1,-1)),q.q);
  assert.doesNotMatch(bundle,/REGISTRAR_TOKEN|@gmail.com|code_digest/);
  assert.doesNotMatch(readFileSync(join(out,'university-directory.html'),'utf8'),/<script(?![^>]*src=)/);
});

test('67 public practice tests, separate from private assessments, and local scoring',()=>{
  assert.equal(Object.keys(publicPractice).length,67);
  const privateQuestions=new Set(courses.flatMap(c=>c.questions.map(q=>q.q)));
  for(const c of courses){
    const questions=publicPractice[c.id];
    assert.equal(questions.length,5);
    for(const q of questions){
      assert.ok(!privateQuestions.has(q.q),q.q);
      assert.equal(new Set(q.choices).size,4);
      assert.ok(q.choices[q.a]&&q.why);
    }
    const answers=questions.map(x=>x.a);
    assert.equal(scorePractice(c.id,answers).score,100);
    assert.equal(scorePractice(c.id,answers.map(x=>(x+1)%4)).score,0);
    assert.equal(scorePractice(c.id,[]),null);
  }
  assert.equal(scorePractice('not-a-course',[]),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {openCampus} from '../campus.mjs';
import {azureSender} from '../mail.mjs';
import {openRegistrarDb} from '../../src/sqlite-d1.mjs';
import worker,{sha256} from '../../src/worker.mjs';
import {byID} from '../catalog.mjs';
import {mountInstitute} from '../../../azure/institute.mjs';

const origin='https://bu.example.test', email='tester@example.test', key=randomBytes(32).toString('hex');
const headers={origin,'content-type':'application/json','x-bu-request':'1'};
const cookie=r=>r.headers.get('set-cookie').split(';')[0];
async function fixture(t,{minor=false}={}){
  const dataDir=mkdtempSync(join(tmpdir(),'bu-test-'));
  const DB=openRegistrarDb(join(dataDir,'institute.sqlite'));
  const instKey=randomBytes(32).toString('hex'),advisorKey=randomBytes(32).toString('hex');
  const env={DB,BU_RECORDS_READY:'true',BU_STAFF_JSON:JSON.stringify([{login:'teacher',role:'admin',digest:await sha256(key)},{login:'instructor',role:'instructor',digest:await sha256(instKey)},{login:'advisor',role:'advisor',digest:await sha256(advisorKey)}]),BU_INBOX:'owner@example.test',REGISTRAR_TOKEN_SHA256:await sha256(key)};
  const reg=async(path,body)=>(await worker.fetch(new Request(origin+'/api/'+path,{method:'POST',headers:{...headers,authorization:'Bearer '+key},body:JSON.stringify(body)}),env)).json();
  const application=await reg('apply',{email,name:'Demo Learner',courseId:'DISC-100',ageBand:minor?'13-17':'18+',guardianName:'Parent',guardianEmail:'guardian@example.test',guardianConsent:minor});
  const student=await reg('registrar/admit',{applicationId:application.id});
  assert.ok(student.studentId);
  let seconds=Math.floor(Date.now()/1000);
  const sent=[];
  const campus=openCampus({dataDir,registrar:DB,env,clock:()=>seconds,send:async(...args)=>{sent.push(args);return 'accepted'}});
  t.after(()=>{campus.close();DB.close();rmSync(dataDir,{recursive:true,force:true})});
  const call=async (route,b,session='',extra={})=>{
    const req=new Request(origin+'/api/campus/'+route,{method:b?'POST':'GET',headers:{...headers,cookie:session,...extra},body:b?JSON.stringify(b):undefined});
    const res=await campus.handle(req);
    return {status:res.status,headers:res.headers,data:await res.json()};
  };
  const admin=cookie(await call('admin-login',{login:'teacher',key}));
  const ask=async()=>{
    await call('request',{email,consent:true});
    return sent.at(-1)[2].match(/code is (\w+)/)[1];
  };
  const login=async()=>cookie(await call('verify',{email,code:await ask(),consent:true}));
  return {admin,call,ask,login,sent,DB,student,instKey,advisorKey,dataDir,advance:delta=>seconds+=delta};
}
test('Azure mount handles the new API and the existing registrar independently',async t=>{
  const dataDir=mkdtempSync(join(tmpdir(),'bu-http-'));
  const mount=mountInstitute({dataDir,origin,env:{}});
  const server=createServer(mount.handle);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.close();mount.close();rmSync(dataDir,{recursive:true,force:true})});
  const route='http://127.0.0.1:'+server.address().port+'/api/institute/';
  assert.equal((await (await fetch(route+'campus/info')).json()).mailReady,false);
  assert.equal((await fetch(route+'campus/request',{method:'POST',headers,body:'{}'})).status,503);
  assert.equal((await fetch(route+'campus/admin-login',{method:'POST',headers,body:JSON.stringify({login:"teacher",key})})).status,401);
  assert.ok((await (await fetch(route+'catalog')).json()).courses.length>=37);
});
test('code expires, is single-use, and only address and time go to the school inbox',async t=>{
  const {call,login,sent,ask,advance}=await fixture(t);
  assert.equal((await call('request',{email})).status,400);
  assert.equal((await call('request',{email,consent:true},'',{origin:'https://other.example'})).status,403);
  const expired=await ask();advance(601);
  assert.equal((await call('verify',{email,code:expired,consent:true})).status,401);
  const sid=await login();
  const code=sent.at(-2)[2].match(/code is (\w+)/)[1];
  assert.equal(sent.at(-1)[0],'owner@example.test');
  assert.ok(sent.at(-1)[2].includes(email)&&!sent.at(-1)[2].includes(code));
  assert.equal((await call('verify',{email,code,consent:true})).status,401);
  assert.equal((await call('admin/desk',null,sid)).status,403);
  assert.equal((await call('me',null,sid)).status,200);
  await call('logout',{},sid);
  assert.equal((await call('me',null,sid)).status,401);
});
test('all nine reviews and a passing test are mandatory including direct requests',async t=>{
  const {call,admin,login,DB,advance}=await fixture(t),sid=await login();
  const id='DISC-100', course='CORE-100', body='An instructor can review this fictional entry and its supporting evidence for the assignment.';
  const answers=byID.get(id).questions.map(q=>q.a);
  assert.equal((await call('test?course='+course,null,sid)).status,403);
  assert.equal((await call('grade',{course,answers,score:100},sid)).status,403);
  assert.equal((await call('test?course='+id,null,sid)).status,403);
  assert.equal((await call('submit',{course:id,week:9,body},sid)).status,409);
  assert.equal((await call('submit',{course:id,week:1,body},admin)).status,403);
  for(const week of [1,1,2,3,4,5,6,7,8,9].entries()){
    advance(65);const [index,w]=week;
    if(index===1){
      assert.equal((await call('submit',{course:id,week:1,body},sid)).status,409);
      await call('remediate',{course:id,week:1,body},sid);
    }
    const lesson=await call('course?course='+id,null,sid);
    assert.equal(lesson.data.weeks.length,w);
    assert.equal((await call('submit',{course:id,week:w,body},sid)).status,200);
    assert.equal((await call('submit',{course:id,week:w,body},sid)).status,409);
    const queue=(await call('admin/desk',null,admin)).data.queue;
    const marks=index===0?[3,3,3,3,3]:[4,3,3,3,3];
    const review={id:queue[0].id,marks,feedback:'See the evidence notes.'};
    assert.equal((await call('admin/review',review,sid)).status,403);
    assert.equal((await call('admin/review',review,admin)).data.pass,index!==0);
    assert.equal((await call('admin/review',review,admin)).status,409);
  }
  assert.ok((await call('test?course='+id,null,sid)).data.questions.every(q=>!('a' in q)&&!('why' in q)));
  const answer=n=>answers.map((a,i)=>i<n?(a+1)%4:a);
  const attempt=n=>call('grade',{course:id,answers:answer(n),score:100},sid);
  assert.equal((await attempt(2)).data.score,60);
  assert.equal((await call('course?course='+course,null,sid)).status,403);
  assert.equal((await attempt(1)).status,409);
  await call('remediate',{course:id,week:10,body},sid);
  assert.equal((await attempt(1)).data.score,80);
  await attempt(3);
  assert.equal((await call('course?course='+course,null,sid)).status,200);
  assert.equal((await call('me',null,sid)).data.grades[0].best,80);
  assert.equal((await DB.prepare('SELECT count(*) n FROM mastery').first()).n,0);
});
test('admin preview works on every course without student grades, beta closure preserves work',async t=>{
  const {call,admin,login}=await fixture(t),sid=await login();
  for(const c of byID.values()){
    assert.equal((await call('test?course='+c.id,null,admin)).status,200);
    const g=await call('grade',{course:c.id,answers:c.questions.map(x=>x.a)},admin);
    assert.equal(g.data.score,100);assert.equal(g.data.preview,true);
  }
  assert.equal((await call('me',null,sid)).data.grades.length,0);
  await call('submit',{course:'XCR-101',week:1,body:'A sample review of a fictional algebra exercise with a worked method and evidence.'},sid);
  await call('admin/beta',{open:false},admin);
  assert.equal((await call('me',null,sid)).status,401);
  assert.equal((await call('request',{email,consent:true})).status,409);
  assert.equal((await call('admin/desk',null,admin)).data.queue.length,1);
  assert.equal((await call('test?course=MED-401',null,admin)).status,200);
});
test('group moderation, support, suspension and meetup RSVP',async t=>{
  const {call,admin,login,student}=await fixture(t),sid=await login();
  const body={room:'extra',kind:'chat',body:'Where do we compare methods?'};
  assert.equal((await call('posts',{...body,body:email},sid)).status,400);
  await call('posts',body,sid);
  const feed=()=>call('posts?room=extra&kind=chat',null,sid);
  const rows=(await feed()).data;
  assert.equal(rows.length,1);assert.ok(!JSON.stringify(rows).includes(email));
  await call('report',{id:rows[0].id},sid);assert.equal((await feed()).data.length,0);
  await call('admin/hide',{id:rows[0].id},admin);
  await call('admin/event',{room:'core',title:'Office hours',location:'Public hall',starts:new Date(Date.now()+86400000).toISOString()},admin);
  const event=(await call('events',null,sid)).data[0];
  for(let i=0;i<2;i++)await call('rsvp',{id:event.id,join:true},sid);
  assert.equal((await call('events',null,sid)).data[0].going,1);
  await call('admin/cancel',{id:event.id},admin);
  assert.equal((await call('events',null,sid)).data.length,0);
  await call('support',{topic:'Advising',body:'Which path fits my project?'},sid);
  const ticket=(await call('support',null,admin)).data[0];
  await call('admin/respond',{id:ticket.id,response:'Review Discovery.'},admin);
  assert.equal((await call('support',null,sid)).data[0].response,'Review Discovery.');
  await call('admin/active',{student:student.studentId,active:false},admin);
  assert.equal((await call('me',null,sid)).status,401);
});
test('youth restrictions also apply at the API',async t=>{
  const {call,login}=await fixture(t,{minor:true}),sid=await login();
  assert.equal((await call('course?course=MED-101',null,sid)).status,403);
  assert.equal((await call('course?course=YTH-101',null,sid)).status,200);
  assert.equal((await call('posts?room=youth&kind=discussion',null,sid)).status,403);
  assert.equal((await call('events',null,sid)).status,403);
});
test('Azure mail client requests managed identity and accepts only provider acknowledgments',async()=>{
  const env={BU_EMAIL_ENDPOINT:'https://demo.communication.azure.com',BU_EMAIL_FROM:'from@example.test'};
  const requests=[];
  const sender=azureSender(env,async(url,options)=>{
    requests.push([url,options]);
    if(options.headers.Metadata)return Response.json({access_token:'test-token'});
    return new Response('',{status:202,headers:{'operation-location':env.BU_EMAIL_ENDPOINT+'/emails/operations/test'}});
  });
  await sender(email,'Test','Synthetic message');
  assert.equal(requests[1][1].headers.Authorization,'Bearer test-token');
  assert.equal(JSON.parse(requests[1][1].body).recipients.to[0].address,email);
  assert.equal(azureSender({}),null);
  await assert.rejects(azureSender(env,async()=>new Response('',{status:403}))(email,'Test','Test'));
});

const sample='A worked case compares two design alternatives. I used the assigned source data, held time constant and checked my conclusion by reversing the calculation. The second option is more robust under the changed assumption.';
const yes=[4,3,3,3,3],no=[3,3,3,3,3];
test('draft, deadline, extension, three misses, review, appeal and staff permissions',async t=>{
  const {call,admin,login,student,advance,instKey,advisorKey}=await fixture(t),sid=await login();
  const prof=cookie(await call('admin-login',{login:'instructor',key:instKey}));
  const advisor=cookie(await call('admin-login',{login:'advisor',key:advisorKey}));
  assert.equal((await call('admin/beta',{open:false},prof)).status,403);
  assert.equal((await call('admin/sandbox',{marks:yes},advisor)).status,403);
  assert.equal((await call('admin/sandbox',{marks:yes},prof)).data.score,80);
  const course='DISC-100',draft={course,week:1,body:'partial'}, body={...draft,body:sample};
  const progress=async()=>(await call('course?course='+course,null,sid)).data;
  assert.equal((await call('save',draft,sid)).status,200);
  assert.equal((await progress()).checks[0].draft.body,'partial');
  assert.equal((await progress()).checks[0].state,'incomplete');
  const policy={student:student.studentId,course,week:1,reason:'Documented accommodation',due:new Date(Date.now()+60000).toISOString()};
  await call('admin/extension',policy,prof);advance(61);
  assert.equal((await call('submit',body,sid)).status,409);
  assert.equal((await progress()).checks[0].late,true);
  await call('admin/extension',{...policy,due:new Date(Date.now()+86400000).toISOString()},admin);
  assert.equal((await call('admin/assign',{...policy,grader:'instructor'},admin)).status,200);
  for(let i=0;i<3;i++){
    assert.equal((await call('submit',body,sid)).status,200);
    const queue=(await call('admin/desk',null,prof)).data.queue;
    const review={id:queue[0].id,marks:no,feedback:'Compare sources.'};
    assert.equal((await call('admin/review',review,admin)).status,403);
    assert.equal((await call('admin/review',review,prof)).data.score,75);
    if(i<2)await call('remediate',body,sid);
  }
  assert.equal((await progress()).checks[0].left,0);
  assert.equal((await call('submit',body,sid)).status,409);
  assert.ok((await call('admin/desk',null,advisor)).data.flags.length);
  assert.equal((await call('admin/reset',policy,prof)).status,200);
  await call('remediate',body,sid);await call('submit',body,sid);
  const row=(await progress()).rows.at(-1);
  assert.equal(row.attempt,4);assert.match(row.version,/BU1-/);
  await call('admin/review',{id:row.id,marks:no,feedback:'Review the work.'},prof);
  await call('admin/regrade',{id:row.id,marks:yes,feedback:'New evidence supplied.'},prof);
  assert.equal((await progress()).week,2);
  assert.equal((await call('admin/moderate',{id:row.id,note:'I verified the evidence.'},prof)).status,403);
  assert.equal((await call('admin/moderate',{id:row.id,note:'I verified the evidence.'},admin)).status,200);
});
test('placement cannot replace the final or capstone. Full portfolio earns a record only after final review',async t=>{
  const {call,admin,login,advance}=await fixture(t),sid=await login();
  const project='PROJECT-core',view=async()=>(await call('me',null,sid)).data;
  const pol=(await view()).policy;
  assert.equal((await call('course?course='+project,null,sid)).status,403);
  pol.requires['DISC-100']=['CORE-100'];
  assert.equal((await call('admin/policy',{policy:pol},admin)).status,400);
  pol.requires['DISC-100']=[];pol.goals[0].paths.push(['DISC-100','CORE-100']);
  pol.placement={enabled:true,minimum:80,maxWeeks:8};
  assert.equal((await call('admin/policy',{policy:pol},admin)).status,200);
  const review=async(course,week)=>{
    const fixture={course,week,body:sample,authorship:true,format:'Written analysis',sources:'Two annotated case records',contributions:'Independent work with a peer critique'};
    assert.equal((await call('submit',fixture,sid)).status,200);
    const queue=(await call('admin/desk',null,admin)).data.queue;
    const b={id:queue[0].id,marks:yes,feedback:'Methods verified.'};
    if(course===project)assert.equal((await call('admin/review',b,admin)).status,400);
    b.notes=yes.map(()=> 'Evidence accepted.');
    assert.equal((await call('admin/review',b,admin)).data.score,80);
  };
  for(const course of pol.goals[0].paths[1]){
    advance(120);
    const answers=byID.get(course).questions.map(q=>q.a);
    const b={course,upto:8,answers,evidence:sample};
    assert.equal((await call('diagnostic',b,sid)).data.submitted,true);
    assert.equal((await call('test?course='+course,null,sid)).status,403);
    const request=(await call('admin/desk',null,admin)).data.placements[0];
    assert.equal((await call('admin/placement',{id:request.id,marks:no,approve:true,reason:'Insufficient evidence.'},admin)).status,409);
    assert.equal((await call('admin/placement',{id:request.id,marks:yes,approve:true,reason:'Prior portfolio reviewed.'},admin)).status,200);
    assert.equal((await call('test?course='+course,null,sid)).status,403);
    await review(course,9);
    const some=[answers[0],null,null,null,null];
    assert.equal((await call('save',{course,week:10,answers:some},sid)).data.partial,true);
    assert.deepEqual((await call('test?course='+course,null,sid)).data.draft,some);
    assert.equal((await call('grade',{course,answers:some},sid)).status,400);
    assert.equal((await call('course?course='+project,null,sid)).status,403);
    assert.equal((await call('grade',{course,answers},sid)).data.pass,true);
  }
  assert.ok((await view()).unlocked.includes(project));
  assert.equal((await call('submit',{course:project,week:1,body:sample},sid)).status,400);
  for(let step=1;step<=3;step++){
    assert.ok(!(await view()).awards.some(a=>a.code===project));
    await review(project,step);
  }
  const profile=await view();assert.ok(profile.awards.some(a=>a.code===project));
  assert.equal(profile.projectsSubmitted.length,5);
});
test('restore to a new folder keeps submissions and closes beta without altering the source',async t=>{
  const {restore}=await import('../ops.mjs'),{DatabaseSync}=await import('node:sqlite');
  const {call,login,dataDir}=await fixture(t),sid=await login();
  const where=join(dataDir,'restored');
  await call('submit',{course:'DISC-100',week:1,body:sample},sid);
  await restore(dataDir,where);
  const check=new DatabaseSync(join(where,'coursework.sqlite'),{readOnly:true});
  assert.equal(check.prepare('SELECT body FROM work').get().body,sample);
  assert.equal(check.prepare("SELECT value FROM settings WHERE name='beta'").get().value,'closed');
  assert.equal(check.prepare('SELECT count(*) n FROM sessions').get().n,0);
  check.close();
  assert.equal((await call('me',null,sid)).status,200);
  await assert.rejects(restore(dataDir,where),/EEXIST/);
});

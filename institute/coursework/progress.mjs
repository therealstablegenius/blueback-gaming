import {courses,byID,directory,tracks,rubric,grade,threshold} from './catalog.mjs';
import {createHash,randomUUID} from 'node:crypto';

export const types=['Written analysis','Code or repository reference','Presentation transcript','Portfolio reference','Observed demonstration'];
const stages=['Project proposal','Formative checkpoint','Final submission and defense'];
const tasks=[
  'Identify a problem, stakeholder and measurable outcome. Cite two completed courses and propose an evidence plan, alternatives and dates.',
  'Submit a working draft or prototype, one repeatable test, a result and a change log addressing your proposal feedback.',
  'Deliver the finished project, reproducible method, evidence table, alternative explanation, limitations and a short defense. Address every earlier comment.'
];
const problems=[
  'Design and evaluate a tutoring workshop that improves reasoning on a new task.',
  'Compare two fictional delivery networks under a delay and reconcile their cargo records.',
  'Build a river service timetable and defend a fair allocation under reduced capacity.',
  'Validate a simulator study with independent measurements, uncertainty and a reproducible test.',
  'Design a community supply network with a demand shock, a cost comparison and an audit trail.',
  'Build and evaluate a nonclinical model-based teaching exhibit. Separate simulated observations from physiological claims.',
  'Design an accessible youth STEM program with a supervised showcase and an evaluation using fictional data.'
];
export const projects=tracks.filter(t=>t.id!=='extra').map((t,i)=>({
  id:'PROJECT-'+t.id, title:t.name+' capstone',track:t.id,brief:problems[i],
  weeks:stages.map((focus,j)=>({week:j+1,focus,task:tasks[j],seminar:'Use a written analysis, code excerpt, presentation transcript, portfolio reference or instructor-observed demonstration. Include text evidence and a reflection.'}))
}));
const all=new Map([...byID,...projects.map(p=>[p.id,p])]);
export const outcomes=[
  'Define a measurable problem, integrate two prerequisite skills and defend an accurate conclusion.',
  'Cite and evaluate two sources or records. Separate observations from assumptions.',
  'Produce a usable artifact. Supply a method and a check another person can repeat.',
  'Compare two feasible approaches and test how a changed assumption affects the result.',
  'Document feedback, own contributions, revisions and accessible communication.'
];
const defaults={
  expectations:outcomes,
  requires:Object.fromEntries(directory.map(c=>[c.id,c.prerequisite?[c.prerequisite]:[]])),
  goals:projects.map(p=>({id:p.id,title:p.title,paths:[courses.filter(c=>c.track===p.track).map(c=>c.id)],electives:['XCR-101','XCR-401']})),
  placement:{enabled:false,minimum:80,maxWeeks:4}
};
const version=c=>'BU1-'+createHash('sha256').update(JSON.stringify([c,rubric])).digest('hex').slice(0,16);
const revisions=new Map(Array.from(all,([k,c])=>[k,version(c)]));
const label=(c,w)=>c.weeks[w-1]?.focus||'Final assessment';


export function academic({get,list,run,clock,settings,set,need,text,journal,eligible,db,accounts}){
  const policy=()=>JSON.parse(settings('policy')||JSON.stringify(defaults));
  function validate(p){
    const codes=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(id=>byID.has(id));
    const valid=p&&Array.isArray(p.expectations)&&p.expectations.length===rubric.length&&p.expectations.every(x=>typeof x==='string'&&x.length>=12&&x.length<=500)&&p.placement&&typeof p.placement.enabled==='boolean'&&
      Number.isInteger(p.placement.minimum)&&p.placement.minimum>=80&&p.placement.minimum<=100&&
      Number.isInteger(p.placement.maxWeeks)&&p.placement.maxWeeks>=1&&p.placement.maxWeeks<=8&&
      p.requires&&Object.keys(p.requires).length===courses.length&&courses.every(c=>codes(p.requires[c.id]))&&
      Array.isArray(p.goals)&&p.goals.length===projects.length&&projects.every(c=>p.goals.some(g=>g.id===c.id&&
        typeof g.title==='string'&&g.title.trim().length>=3&&g.title.length<=90&&codes(g.electives)&&
        Array.isArray(g.paths)&&g.paths.length>0&&g.paths.every(a=>codes(a)&&a.length>=2&&a.every(id=>!byID.get(id).credit))));
    need(valid,'Check all course IDs, goals, placement limits and paths.',400);
    const seen=new Set();
    function walk(id,stack){
      need(!stack.includes(id),'Prerequisite cycle at '+id,400);
      if(!seen.has(id)){p.requires[id].forEach(x=>walk(x,[...stack,id]));seen.add(id)}
    }
    courses.forEach(c=>walk(c.id,[]));
  }
  function started(s,c){
    run('INSERT OR IGNORE INTO starts VALUES(?,?,?)',s,c,clock());
  }
  function record(s,id){
    return {rows:list('SELECT * FROM work WHERE student=? AND course=? ORDER BY id',s,id),
      grades:list('SELECT * FROM attempts WHERE student=? AND course=? ORDER BY id',s,id),
      placement:get('SELECT * FROM placement WHERE student=? AND course=?',s,id)||null};
  }
  function completed(s){
    const passes=new Map();
    const mark=(id,n)=>{if(!passes.has(id))passes.set(id,new Set());passes.get(id).add(n)};
    for(const r of list('SELECT course,week FROM work WHERE student=? AND score>=80',s))mark(r.course,r.week);
    for(const r of list('SELECT course,upto FROM placement WHERE student=? AND approved=1',s))
      for(let i=1;i<=r.upto;i++)mark(r.course,i);
    for(const r of list('SELECT DISTINCT course FROM attempts WHERE student=? AND score>=80',s))mark(r.course,10);
    return new Set([...passes].filter(([id,v])=>all.has(id)&&v.size===(byID.has(id)?10:3)).map(([id])=>id));
  }
  function gates(s,p=policy()){
    const done=completed(s.id);
    const ready=id=>done.has(id)&&p.requires[id].every(ready);
    const open=c=>eligible(s,c.track)&&(byID.has(c.id)?p.requires[c.id].every(ready):
      p.goals.find(g=>g.id===c.id).paths.some(path=>path.every(ready)));
    return {completed:[...done],unlocked:[...all.values()].filter(open).map(c=>c.id)};
  }
  function pathway(s,staff){
    const p=policy();
    return {policy:p,projects,types,...(staff?{completed:[],unlocked:[...all.keys()]}:gates(s,p)),
      awards:staff?[]:list('SELECT * FROM awards WHERE student=?',s.id),
      projectsSubmitted:staff?[]:list('SELECT course,week,body,reviewed,score,feedback FROM work WHERE student=? AND score>=80 ORDER BY reviewed DESC',s.id),
      outreach:staff?[]:list('SELECT * FROM outreach WHERE student=? ORDER BY id DESC',s.id)};
  }
  function progress(s,c){
    const id=c.id,history=record(s,id);
    const conditions=list('SELECT * FROM conditions WHERE student=? AND course=?',s,id);
    const drafts=list('SELECT * FROM drafts WHERE student=? AND course=?',s,id);
    const notes=list('SELECT * FROM reflections WHERE student=? AND course=?',s,id);
    const {rows,grades,placement}=history;
    const checks=Array.from({length:c.questions?10:3},(_,i)=>{
      const week=i+1,rule=conditions.find(x=>x.week===week);
      const draft=drafts.find(x=>x.week===week);
      const attempts=week===10?grades:rows.filter(x=>x.week===week);
      const last=attempts.at(-1);
      const viaPlacement=!!(placement?.approved&&week<=placement.upto);
      const left=(rule?.allowance??3)-attempts.length;
      const late=!!rule?.due&&clock()>rule.due;
      const remedied=notes.some(x=>x.week===week&&x.attempt===attempts.length);
      let state='not_started';
      if(viaPlacement||attempts.some(x=>x.score>=80))state='passed';
      else if(last?.score===null)state='submitted';
      else if(late||left<=0||draft?.partial)state='incomplete';
      else if(last&&!remedied)state='needs_revision';
      else if(draft||remedied)state='in_progress';
      return {week,label:label(c,week),state,viaPlacement,attempts:attempts.length,left,due:rule?.due||null,
        blocked:state==='submitted'||state==='passed'||late||left<=0,late,remediation:!!last&&last.score!==null&&last.score<80&&!remedied,
        draft:draft?JSON.parse(draft.value):null};
    });
    const next=checks.find(x=>x.state!=='passed');
    const revision=revisions.get(id)+'-'+createHash('sha256').update(JSON.stringify(policy().expectations)).digest('hex').slice(0,12);
    return {...history,week:next?.week??checks.length+1,checks,revision};
  }
  function assess(marks){
    need(Array.isArray(marks)&&marks.length===rubric.length&&marks.every(n=>Number.isInteger(n)&&n>=0&&n<=4),'Score each criterion from zero to four.',400);
    return marks.reduce((sum,n)=>sum+n,0)*5;
  }
  function credential(s,c){
    if(!completed(s).has(c.id))return;
    const p=policy(),goal=p.goals.find(g=>g.id===c.id);
    const basis=JSON.stringify({version:revisions.get(c.id),goal,requirements:p.requires[c.id],completed:[...completed(s)]});
    run('INSERT OR IGNORE INTO awards VALUES(?,?,?,?,?,?)',randomUUID(),s,c.id,goal?.title||c.title,clock(),basis);
  }
  function adjust(b,actor,kind){
    const student=text(b.student,100),id=b.course,week=Number(b.week),c=all.get(id),reason=text(b.reason,1000,6);
    need(get('SELECT student FROM roster WHERE student=?',student)&&c&&Number.isInteger(week)&&week>=1&&week<=(c.questions?10:3),'Check student, course and step.',400);
    const status=progress(student,c).checks[week-1];
    need(status.state!=='passed','Passed work remains recorded.',409);
    if(kind==='reset'){
      need(status.left===0&&status.state!=='submitted','Reset is for exhausted assessments.',409);
      run('INSERT INTO conditions(student,course,week,allowance) VALUES(?,?,?,6) ON CONFLICT(student,course,week) DO UPDATE SET allowance=allowance+3',student,id,week);
    }else{
      const due=Math.floor(Date.parse(b.due)/1000);
      need(due>clock()&&due>(status.due||0),'Use a future date later than the existing deadline.',400);
      run('INSERT INTO conditions(student,course,week,due) VALUES(?,?,?,?) ON CONFLICT(student,course,week) DO UPDATE SET due=excluded.due',student,id,week,due);
    }
    run('INSERT INTO adjustments(student,course,week,kind,details,actor,at) VALUES(?,?,?,?,?,?,?)',student,id,week,kind,JSON.stringify({reason,previousDue:status.due,due:b.due}),actor,clock());
  }
  function staffAction(path,b,actor,role){
    if(path==='admin/policy'){
      need(role==='admin');validate(b.policy);set('policy',JSON.stringify(b.policy));
      journal(actor,'pathway version',JSON.stringify(b.policy));return {ok:true};
    }
    if(path==='admin/assign'){
      need(role==='admin'&&all.has(b.course)&&get('SELECT student FROM roster WHERE student=?',b.student)&&
        ['admin','instructor'].includes(accounts.get('@'+b.grader)?.role),'Choose an authorized reviewer.',400);
      run('INSERT OR REPLACE INTO assignments VALUES(?,?,?)',b.student,b.course,'@'+b.grader);
      journal(actor,'assign '+b.course+' to '+b.grader,b.student);
      return {ok:true};
    }
    if(path==='admin/moderate'){
      const w=get('SELECT * FROM work WHERE id=? AND reviewed IS NOT NULL',Number(b.id));
      need(role!=='advisor'&&w&&w.reviewer!==actor,'Choose a different faculty reviewer.');
      run('INSERT INTO moderation(work_id,moderator,note,created) VALUES(?,?,?,?)',w.id,actor,text(b.note,1400,10),clock());
      journal(actor,'moderation',w.id);return {ok:true};
    }
    if(path==='admin/outreach'){
      need(get('SELECT * FROM roster WHERE student=?',b.student),'Choose a student.',400);
      run('INSERT INTO outreach(student,advisor,message,at) VALUES(?,?,?,?)',b.student,actor,text(b.message,1400),clock());
    }else{
      need(role!=='advisor');
      if(['admin/extension','admin/reset'].includes(path))adjust(b,actor,path.split('/')[1]);
      else if(path==='admin/placement'){
        const r=get('SELECT * FROM placement WHERE id=? AND approved IS NULL',Number(b.id));
        need(r,'Placement request unavailable.',409);
        const score=assess(b.marks),pol=policy().placement;
        const approve=b.approve===true;
        if(approve)need(pol.enabled&&r.upto<=pol.maxWeeks&&r.score>=Math.max(pol.minimum,r.minimum)&&score>=threshold&&
          !get('SELECT id FROM work WHERE student=? AND course=?',r.student,r.course),'Placement requires qualifying evidence and an unstarted course.',409);
        run('UPDATE placement SET approved=?,reviewer=?,decided=?,reason=?,marks=? WHERE id=?',Number(approve),actor,clock(),text(b.reason,1600,8),JSON.stringify(b.marks),r.id);
        run('DELETE FROM drafts WHERE student=? AND course=? AND week<=? AND ?=1',r.student,r.course,r.upto,Number(approve));
      }else if(path==='admin/review'||path==='admin/regrade'){
        const prior=get('SELECT * FROM work WHERE id=?',Number(b.id));
        const appeal=path==='admin/regrade';
        need(prior&&(appeal?prior.score!==null&&prior.score<80:prior.score===null),'Work cannot be graded twice.',409);
        if(appeal)need(!get('SELECT id FROM work WHERE student=? AND course=? AND week=? AND id>?',prior.student,prior.course,prior.week,prior.id)&&
          !get('SELECT work_id FROM regrades WHERE work_id=?',prior.id),'Review only the latest unregraded attempt.',409);
        const reviewer=get('SELECT grader FROM assignments WHERE student=? AND course=?',prior.student,prior.course);
        need(!reviewer||reviewer.grader===actor,'The assigned reviewer must score this work.');
        const c=all.get(prior.course);
        const score=assess(b.marks);
        const notes=b.notes?.map?.(n=>text(n,500,3));
        if(!c.questions)need(notes?.length===rubric.length,'Explain each capstone criterion.',400);
        const feedback=text(b.feedback,1800,3)+(notes?'\n'+notes.map((x,i)=>rubric[i]+' — '+x).join('\n'):'');
        if(appeal)run('INSERT INTO regrades VALUES(?,?,?,?,?)',prior.id,JSON.stringify(prior),JSON.stringify({score,feedback,marks:b.marks}),actor,clock());
        run('UPDATE work SET marks=?,score=?,feedback=?,reviewed=?,reviewer=? WHERE id=?',JSON.stringify(b.marks),score,feedback,clock(),actor,prior.id);
        credential(prior.student,c);
        journal(actor,path+' '+score,prior.id);
        return {score,pass:score>=threshold};
      }else if(path==='admin/sandbox'){
        const score=assess(b.marks);
        return {score,pass:score>=threshold,preview:true};
      }else throw Error('Unknown staff action');
    }
    journal(actor,path,b.id??b.student);return {ok:true};
  }
  function analytics(){
    const flags=[], metrics=[];
    const attainment=list('SELECT course,week,count(*) submissions,round(avg(score),1) meanScore,sum(score<80) below FROM work WHERE score IS NOT NULL GROUP BY course,week HAVING count(distinct student)>=5');
    const outcomes=rubric.map((criterion,i)=>({criterion,...get("SELECT count(*) n,round(avg(json_extract(marks,'$["+i+"]')),2) mean FROM work WHERE marks IS NOT NULL HAVING count(distinct student)>=5")}));
    for(const c of all.values()){
      const starts=list('SELECT * FROM starts WHERE course=?',c.id);
      const durations=[];let retries=0,stalled=0;
      for(const row of starts){
        const state=progress(row.student,c),step=state.checks[state.week-1];
        const end=get('SELECT earned FROM awards WHERE student=? AND code=?',row.student,c.id);
        if(end)durations.push(Math.max(0,end.earned-row.started));
        const times=[row.started,...state.rows.map(x=>x.reviewed||x.created),...state.grades.map(x=>x.at),get('SELECT MAX(modified) last FROM drafts WHERE student=? AND course=?',row.student,c.id)?.last||0];
        const idle=!!step&&step.state!=='submitted'&&clock()-Math.max(...times)>14*86400;
        if(idle)stalled++;
        retries+=state.checks.reduce((n,x)=>n+Math.max(0,x.attempts-1),0);
        if(step&&(idle||step.late||step.attempts>=2||step.left<=0))flags.push({student:row.student,course:c.id,week:step.week,reason:step.late?'deadline':step.left===0?'exhausted':idle?'14 days inactive':'repeated attempts'});
      }
      if(starts.length>=5)metrics.push({course:c.id,starts:starts.length,retries,stalled,finished:durations.length,meanDays:durations.length>=5?+(durations.reduce((a,n)=>a+n,0)/durations.length/86400).toFixed(2):null});
    }
    return {metrics,flags,attainment,outcomes};
  }
  function coursework(path,b,post,actor,s,staff){
    const c=all.get(b.course);
    need(c,'Choose a course.',404);
    const id=c.id,pol=policy(),exam=!!c.questions;
    need(staff||gates(s,pol).unlocked.includes(id),'Pass all prerequisites before opening this step.');
    const state=progress(actor,c),step=state.checks[state.week-1];
    const preview=staff;
    if(!post&&path==='course'){
      return {brief:c.brief,...state,weeks:staff?c.weeks:c.weeks.slice(0,state.week)};
    }
    const diagnostic=path==='diagnostic';
    if(diagnostic||path==='test'){
      need(exam,'This pathway requires a reviewed project.',400);
      if(!staff){
        if(diagnostic)need(pol.placement.enabled&&!state.placement&&!state.rows.length,'Placement is not available.');
        else need(state.week===10,'Pass all weekly assessments before testing.');
        need(step&&!step.blocked&&!step.remediation,'Complete the required review or remediation before testing.',409);
      }
      if(!post)return {brief:c.brief,draft:diagnostic?null:step?.draft,questions:c.questions.map(({q,choices})=>({q,choices}))};
      if(diagnostic){
        const result=grade(c.questions,b.answers);
        need(result,'Complete the diagnostic.',400);
        if(!staff){
          need(Number.isInteger(b.upto)&&b.upto>=1&&b.upto<=pol.placement.maxWeeks,'Check requested placement range.',400);
          const minimum=pol.placement.minimum;
          run('INSERT INTO placement(student,course,upto,answers,score,minimum,version,evidence,created,approved) VALUES(?,?,?,?,?,?,?,?,?,?)',
            actor,id,b.upto,JSON.stringify(b.answers),result.score,minimum,state.revision,text(b.evidence,5000,80),clock(),result.score>=minimum?null:0);
          journal(actor,'placement diagnostic',id);
        }
        return {score:result.score,submitted:result.score>=pol.placement.minimum,preview:staff};
      }
    }
    need(post,'Use a valid action.',405);
    if(!staff){
      need(step&&!step.blocked,'This step is locked. Check the review, deadline or remaining attempts.',409);
      need(path==='grade'?state.week===10&&exam:b.week===state.week,'Submit only the current unfinished step.',409);
      if(path==='remediate'){
        need(step.remediation,'A reflection is not due.',409);
        run('INSERT INTO reflections VALUES(?,?,?,?,?,?)',actor,id,state.week,step.attempts,text(b.body,2500,40),clock());
        return {ok:true};
      }
      need(!step.remediation,'Review the lesson and submit a correction plan first.',409);
    }
    if(path==='grade'){
      need(exam,'Project milestones require review.',409);
      const result=grade(c.questions,b.answers);
      need(exam&&result,'Answer every question.',400);
      const review=c.questions.map((item,i)=>({correct:item.a===b.answers[i],why:item.why,answer:item.choices[item.a]}));
      if(!staff){
        run('INSERT INTO attempts(student,course,score,at,attempt,version,answers,feedback) VALUES(?,?,?,?,?,?,?,?)',actor,id,result.score,clock(),step.attempts+1,state.revision,JSON.stringify(b.answers),JSON.stringify(review));
        run('DELETE FROM drafts WHERE student=? AND course=? AND week=10',actor,id);
        credential(actor,c);
      }
      return {...result,preview,review};
    }
    need(!staff,'Staff previews never create student work.');
    if(path==='save'){
      const isExam=state.week===10;
      const value=isExam?b.answers:{body:text(b.body,10000,0),format:b.format||'',sources:text(b.sources||'',1500,0),contributions:text(b.contributions||'',1500,0)};
      if(isExam)need(Array.isArray(value)&&value.length===5&&value.every(n=>n===null||Number.isInteger(n)&&n>=0&&n<4),'Check answer choices.',400);
      const partial=isExam?value.includes(null):value.body.length<(exam?60:180);
      run('INSERT OR REPLACE INTO drafts VALUES(?,?,?,?,?,?)',actor,id,state.week,JSON.stringify(value),clock(),Number(partial));
      started(actor,id);
      return {ok:true,partial};
    }
    need(path==='submit'&&state.week<=c.weeks.length,'Choose a weekly assignment.',409);
    const body=text(b.body,10000,exam?60:180);
    if(!exam){
      need(types.includes(b.format)&&b.authorship===true,'Choose an evidence type and affirm authorship.',400);
      text(b.sources,1500,10);text(b.contributions,1500,10);
    }
    run('INSERT OR IGNORE INTO rubrics VALUES(?,?)',state.revision,JSON.stringify({rubric,expectations:pol.expectations}));
    run('INSERT INTO work(student,course,week,body,created,attempt,version) VALUES(?,?,?,?,?,?,?)',actor,id,b.week,exam?body:b.format+'\n'+body+'\nSources: '+b.sources+'\nContributions and tools: '+b.contributions+'\nAuthorship affirmed.',clock(),step.attempts+1,state.revision);
    started(actor,id);
    run('DELETE FROM drafts WHERE student=? AND course=? AND week=?',actor,id,b.week);
    return {ok:true};
  }
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try{const value=fn();db.exec('COMMIT');return value}
    catch(err){db.exec('ROLLBACK');throw err}
  }
  return {pathway,analytics,policy,staffAction:(...args)=>transaction(()=>staffAction(...args)),
    coursework:(...args)=>transaction(()=>coursework(...args))};
}

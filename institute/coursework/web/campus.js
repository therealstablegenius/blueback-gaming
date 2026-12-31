import { studyPass, publicSite } from './bu-study-pass.js';
import { studyView } from './bu-study-view.js';
// Public formative definitions are included by buildCampus in the existing asset.
const algebraCourse='XCR-201';
const careerCourse='CORE-140',careerRoute='resources/CORE-140/spreadsheet';

const passes = studyPass(catalog.directory);
const studyLink = (id, saved = passes.read().pass?.courses) => saved?.[id]
  ? link('study/'+id, 'Resume self-study')
  : '<a class="btn" href="/university#enroll/'+id+'">Enroll free</a>';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(path,name)=>'<a class="btn" href="#'+esc(path)+'">'+esc(name)+'</a>';
const action=(name,label,data='')=>'<button class="alt small" type="button" data-act="'+name+'" data-value="'+esc(data)+'">'+esc(label)+'</button>';
const field=(name,label,type='text',extra='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" required '+extra+'></label>';
const area=(label,max=1500,name='body')=>'<label>'+label+'<textarea name="'+name+'" rows="4" maxlength="'+max+'" required></textarea></label>';
const select=(name,label,options,value)=>'<label>'+label+'<select name="'+name+'">'+options.map(([k,v])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
const form=(kind,inputs,submit,ref='')=>'<form data-kind="'+kind+'" data-ref="'+esc(ref)+'">'+inputs+'<button>'+esc(submit)+'</button></form>';
const header=(label,title)=>'<p class="eyebrow">'+esc(label)+'</p><h1>'+esc(title)+'</h1>';
const date=value=>new Date(typeof value==='number'?value*1000:value).toLocaleString();
const tracks=catalog.tracks.map(x=>[x.id,x.name]);
const course=id=>catalog.directory.find(c=>c.id===id)||me?.projects?.find(x=>x.id===id);
const trackName=id=>tracks.find(t=>t[0]===id)?.[1]||'';
const idURL=id=>encodeURIComponent(id);
const box=$('view');
let me=null, info=null, timer, turn=0, selected='', search='', requested='', lastRoute='';
const admin=()=>!!me&&me.role!=='student';
const message=text=>{$('feedback').textContent=text; if(text)$('feedback').scrollIntoView({block:'nearest'})};
const view=html=>{box.innerHTML=html};
// Explicit in-place navigation can replace controls (e.g. restore a pass). Restore focus.
const navigate=hash=>{if(location.hash==='#'+hash)render(true);else location.hash=hash};
async function api(route,data){
  const result=await fetch('/api/institute/campus/'+route,{cache:'no-store',redirect:'error',
    ...(data?{method:'POST',headers:{'Content-Type':'application/json','X-BU-Request':'1'},body:JSON.stringify(data)}:{})});
  const body=await result.json().catch(()=>null);
  if(!result.ok||!body)throw Error(body?.error||'Campus service is unavailable. Try again later.');
  return body;
}
const hero='<section class="hero"><div><p class="eyebrow">Kansas City · Third District &nbsp; / &nbsp; Nationwide</p><h1>Course directory</h1><p>Choose a path and spend nine weeks building a project you can explain to an employer. Pass each step at 80% or higher.</p><p><b>7 tracks &nbsp; · &nbsp; 63 courses &nbsp; · &nbsp; 4 extra-credit courses</b></p><a class="btn" href="#practice">Start free practice</a></div>'+
 '<svg class="art" viewBox="0 0 320 180" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="160" cy="85" r="78" opacity=".35"/><circle cx="160" cy="85" r="67" opacity=".35"/><path d="M38 66 160 13 282 66ZM53 73h214M47 149h226M36 158h248M26 167h268M63 83h194M72 83v57h13V83m29 0v57h13V83m66 0v57h13V83m29 0v57h13V83M143 149v-34a17 17 0 0 1 34 0v34"/><path d="m132 44 28-10 28 10-28 11zM144 49v8q16 9 32 0v-8"/></svg></section>';
function directory(){
  view(hero+'<div class="row tools">'+field('search','Find a course','search','id="search" placeholder="Search by subject, course code or skill"')+
    select('filter','Track',[['','All tracks'],...tracks],selected)+'</div><p id="count" class="muted" role="status"></p><div class="grid" id="cards"></div>');
  $('search').value=search;
  function draw(){
    const saved=passes.read().pass?.courses || {};
    const results=catalog.directory.filter(c=>(!selected||c.track===selected)&&[c.id,c.title,c.project,...c.topics].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
    $('count').textContent=results.length+' of 67 courses · '+(info?.beta===false?'Beta closed':'Free during beta only');
    $('cards').innerHTML=results.map(c=>'<article><div class="eyebrow">'+esc(trackName(c.track))+' &nbsp; / &nbsp; '+c.id+'</div><h2>'+esc(c.title)+'</h2><p>'+esc(c.project)+'</p><div class="row">'+link('course/'+c.id,'View course')+link('practice/'+c.id,'Practice test')+(!me?studyLink(c.id,saved):'')+'<small>'+ (c.credit?'Extra credit':me&&!me.unlocked.includes(c.id)?'Locked':'Course '+c.order+' of 9')+'</small></div></article>').join('')||'<p>Try another subject or clear the track filter.</p>';
  }
  $('search').oninput=e=>{search=e.target.value;draw()};
  document.querySelector('[name=filter]').onchange=e=>{selected=e.target.value;draw()};draw();
}
function signin(){
  const blocked='<p>Sign-in is closed while the Azure campus is being connected. No student information is collected here.</p>'+
    (catalog.origin?'<a class="btn" href="'+catalog.origin+'/university-directory.html#signin">Open the Azure campus</a>':link('directory','Browse courses'));
  view('<div class="narrow">'+header('Private access','Campus sign-in')+'<section>'+(!info?blocked:
    (!info.beta?'<p>Beta enrollment is closed. Records are preserved.</p>':!info.mailReady?'<p>Student sign-in is waiting for email setup. No address is collected yet.</p>':
    '<p>Use the email on your admitted student record. <a href="/university#admissions">Apply for admission</a></p>'+
    form('student',field('email','Student email','email','autocomplete="email" value="'+esc(requested)+'"')+
    (requested?field('code','One-use email code','text','autocomplete="one-time-code" maxlength="12"'):'')+
    '<label><input name="consent" type="checkbox" required> I understand that Azure stores my campus record and Blueback Gaming receives my email and sign-in time. My code, coursework and scores stay out of that notice.</label>',
    requested?'Verify and sign in':'Email a code')+(requested?action('restart','Request another code'):'Launch access is free during beta only.'))+
    '<details><summary>Faculty and administration</summary>'+form('admin-login',field('login','Staff username')+field('key','Private admin key','password','autocomplete="off" minlength="32"'),'Open admin desk')+'</details>')+'</section></div>');
}
function markingGuide(expectations=me?.policy?.expectations){
  const examples=['State a decision and defend its accuracy using skills from two courses.','Use two traceable sources and distinguish observations from assumptions.','Deliver an artifact and a repeatable check of your method.','Compare two options and test one changed assumption.','Explain your contribution, revisions and communication choices.'];
  const names=me?.rubric||['Correct reasoning','Evidence and sources','Method and reproducibility','Alternatives and limitations','Reflection and communication'];
  return '<details><summary>Published rubric, integrity and appeals</summary><ol>'+names.map((x,i)=>'<li><b>'+esc(x)+'</b> · '+esc((expectations||examples)[i])+'</li>').join('')+
    '</ol><p>Each criterion earns 4 for a supported, reproducible defense, 3 for sound work with one small gap, 2 for partial evidence, 1 for an unsupported claim or 0 for missing evidence. Each review requires at least 16 of 20 points.</p>'+
    '<p>For capstones, propose a measurable outcome with two prerequisite skills and sources. At checkpoint, add a tested prototype and comparison. At final review, defend the full result, limitations and revisions. All five criteria apply at each stage to the evidence due.</p>'+
    '<p>Use your own work. Cite sources, tools, AI assistance and collaborators. Peers may critique. Identify what you did yourself. Never submit private client, patient or employer records. A written defense or transcript may replace a live presentation.</p>'+
    '<p>Three attempts per step. After a miss, study the feedback and submit a correction plan. After three misses, request an instructor reset. Work is self-paced unless a deadline is shown. Use Support to request an extension, explain authorship or appeal with the submission ID, evidence and disputed criterion before another attempt. No automatic grade penalties apply to a request.</p></details>';
}
function goals(){
  const projects=me?.projects||tracks.slice(0,7).map(([id,title])=>({id:'PROJECT-'+id,title:title+' capstone',track:id}));
  view(header('Pathways','Capstone studio')+'<section><p>Apply classroom methods to work, a community need or an independent project. Bring a work sample you can share. Support each claim with evidence. Optional presentations can be replaced by written or recorded explanations with transcripts.</p>'+
    '<p>Pass every requirement on one approved path. Then pass the proposal, checkpoint and final review separately. The school records completion. No accredited credit or professional licensure is awarded.</p>'+markingGuide()+'</section><div class="grid">'+projects.map(p=>{
    const g=me?.policy.goals.find(g=>g.id===p.id);
    const paths=g?.paths||[catalog.directory.filter(c=>c.track===p.track).map(c=>c.id)];
    return '<article><h2>'+esc(g?.title||p.title)+'</h2><p>'+esc(p.brief||'Complete the track and defend a practical project.')+'</p>'+paths.map((path,i)=>'<p>Path '+(i+1)+' · '+path.map(id=>'<a href="#course/'+id+'">'+id+(me?.completed.includes(id)?' ✓':'')+'</a>').join(' · ')+'</p>').join('')+
      '<p>Recommended electives · '+esc((g?.electives||['XCR-101','XCR-401']).join(', '))+'</p>'+(me?.unlocked.includes(p.id)?link('course/'+p.id,admin()?'Preview project':'Open project'):me?'<b>Locked · Finish one approved path</b>':link('signin','Sign in for readiness'))+'</article>';
  }).join('')+'</div>');
}
const reflection=(id,w)=>'<p>Review the feedback below, return to the relevant lesson or <a href="#support">request tutoring</a>. For a test, compare your missed items with the nine lesson notes.</p>'+form('remediate',area('What went wrong and how will you check it? At least 40 characters.',2500),'Save correction plan',id+':'+w);
const statusLine=x=>'<p><b>'+esc(x.state.replaceAll('_',' '))+'</b> · '+x.left+' attempts left · '+(x.due?'Due '+date(x.due):'Self-paced')+(x.viaPlacement?' · Approved experience credit':'')+'</p>'+
  (x.late&&x.state!=='passed'&&x.state!=='submitted'?'<p>Deadline passed. Request an extension in Support.</p>':x.left===0&&x.state==='incomplete'?'<p>Attempts exhausted. Instructor review required. <a href="#support">Request help</a></p>':'');
function workForm(id,w,x,project){
  const d=x.draft||{};
  return form('submit',(project?select('format','Evidence format',me.types.map(t=>[t,t]),d.format):'')+
    area('Your work and reasoning · '+(project?180:60)+' to 10,000 characters. Include a text description of any visual or demonstration.',10000).replace('</textarea>',esc(d.body)+'</textarea>')+
    (project?area('Citations and evidence references',1500,'sources').replace('</textarea>',esc(d.sources)+'</textarea>')+
      area('Your contribution, collaborators and tools',1500,'contributions').replace('</textarea>',esc(d.contributions)+'</textarea>')+
      '<label><input type="checkbox" required name="authorship"> I affirm that I have identified my own work, sources and assistance.</label>':'')+
    action('save','Save draft',id+':'+w)+' ','Submit for review',id+':'+w);
}
async function lesson(c,n){
  if(!c)return directory();
  const isProject=c.id.startsWith('PROJECT-');
  const open=me?.unlocked.includes(c.id)&&me.role!=='advisor';
  const data=open?await api('course?course='+c.id):null;
  if(n!==turn)return;
  const passed=me?.completed.includes(c.id);
  const required=me?.policy.requires[c.id]||(c.prerequisite?[c.prerequisite]:[]);
  const latest=data?.grades.at(-1);
  const topics=c.topics||c.weeks.map(x=>x.focus);
  const examStep=data?.checks[9];
  const diagnostic=data&&!isProject&&!admin()&&me.policy.placement.enabled&&!data.placement&&!data.rows.length;
  view('<a href="#directory">← Course directory</a>'+header(c.id+' · '+trackName(c.track),c.title)+
    '<section class="focus"><p class="eyebrow">Project brief</p><p>'+esc(c.project||c.brief)+'</p>'+
    (required.length?'<p>Prerequisites · '+required.map(id=>'<a href="#course/'+id+'">'+id+(me?.completed.includes(id)?' ✓':'')+'</a>').join(' · ')+'</p>':'')+
    '<p>'+esc(c.preview)+'</p><p>'+(isProject?'Three reviewed milestones':'Nine weekly assessments and one five-question test')+' · 80% on every step. '+(c.credit?'Extra credit never replaces a required pass.':'')+'</p>'+
    labs.filter(x=>x[2]===c.id).map(([label,url])=>'<a class="btn alt" href="'+url+'" target="_blank" rel="noopener">'+esc(label)+' ↗</a> ').join('')+
    (c.id===careerCourse?link(careerRoute,'Spreadsheet work sample')+' ':'')+
    (c.id===bridgeCourse?link(bridgeRoute,'Bridge evidence lesson')+' ':'')+
    (!isProject?link('practice/'+c.id,'Practice test')+' ':'')+(!me?(!isProject?studyLink(c.id)+' ':'')+link('signin','Sign in for graded work'):!open?'Locked · Complete your prerequisites or contact advising.':'')+
    (data?'<p>'+ (admin()?'Staff sandbox · No credit recorded':passed?'All required assessments passed':(data.week-1)+' passed · Next requirement is '+esc(data.checks[data.week-1]?.label))+'</p>':'')+
    (diagnostic?link('diagnostic/'+c.id,'Request placement for applied experience'):'')+
    (data?.placement?'<p>Diagnostic '+data.placement.score+'% · '+(data.placement.approved===null?'Review pending. Beginning graded work ends placement eligibility.':data.placement.approved?'Placement approved through week '+data.placement.upto:'Standard pathway')+' '+esc(data.placement.reason)+'</p>':'')+
    (admin()&&!isProject?link('test/'+c.id,'Preview test'):'')+(admin()&&isProject?form('admin/sandbox',marks(),'Try a mock grade'):'')+'</section>'+markingGuide()+
    topics.map((topic,i)=>{
      const w=data?.weeks[i],x=data?.checks[i],active=data?.week===i+1;
      return '<details '+(active?'open':'')+'><summary>'+(isProject?'Milestone ':'Week ')+(i+1)+' · '+esc(topic)+(w?' · '+x.state.replaceAll('_',' '):i===0&&c.sample?' · Preview':' · Locked')+'</summary>'+
        (w?'<p>'+esc(w.task)+'</p><p><b>Seminar</b> · '+esc(w.seminar)+'</p>'+action('speak','Read aloud')+
         (admin()?'':statusLine(x)+data.rows.filter(r=>r.week===i+1).map(r=>'<div class="line">Submission #'+r.id+' · Attempt '+r.attempt+' · '+date(r.created)+'<pre>'+esc(r.body)+'</pre><pre>'+esc(r.feedback||'Submitted for review')+'</pre><b>'+esc(r.score===null?'':r.score+'% · '+r.marks)+'</b></div>').join('')+
         (active&&!x.blocked?(x.remediation?reflection(c.id,x.week):workForm(c.id,i+1,x,isProject)):'')):
         (i===0&&c.sample?'<p>Preview · '+esc(c.sample)+'</p>':'<p>Sign in and pass preceding requirements.</p>'))+'</details>';
    }).join('')+
    (examStep&&!admin()?'<section><h2>Final assessment</h2>'+statusLine(examStep)+(latest?'<p>Last result '+latest.score+'%</p>'+JSON.parse(latest.feedback).map((r,i)=>'<p>'+(i+1)+' · '+esc(r.why)+'</p>').join(''):'')+
      (data.week===10&&!examStep.blocked?(examStep.remediation?reflection(c.id,10):link('test/'+c.id,'Take test')):passed?'Passed':'Pass all nine weeks and resolve any review holds.')+'</section>':'')+
    '<div class="row">'+link('records','Gradebook')+link('goals','Capstones')+link('support','Support & appeals')+'</div>');
}
// Public formative exercises are independent of Azure and official grading.
function practiceCenter(id){
  const c=catalog.directory.find(x=>x.id===id), qs=catalog.publicPractice[id];
  if(!c||!qs){
    view(header('Open learning · no sign-in','Practice tests')+'<section class="focus"><p>Choose any course. Five checks combine two case questions with three metacognitive study questions. See an explanation immediately, retry as often as you want, and compare your confidence with your result. No grade, account or personal data is recorded.</p><p><a href="/practice">Original Institute practice bank (37 courses)</a></p></section><div class="row tools">'+field('practiceSearch','Find practice tests','search','id="practice-search" placeholder="Search by course or code"')+select('practice-track','Track',[['','All tracks'],...tracks])+'</div><p id="practice-count" role="status"></p><div id="practice-cards" class="grid"></div>');
    const draw=()=>{
      const q=$('practice-search').value.toLowerCase().trim(), t=box.querySelector('[name=practice-track]').value;
      const visible=catalog.directory.filter(x=>(!t||x.track===t)&&[x.title,x.id,...x.topics].join(' ').toLowerCase().includes(q));
      $('practice-count').textContent=visible.length+' of '+catalog.directory.length+' practice tests';
      $('practice-cards').innerHTML=visible.map(x=>'<article><p class="eyebrow">'+esc(trackName(x.track))+' · '+esc(x.id)+'</p><h2>'+esc(x.title)+'</h2><p>'+esc(x.preview)+'</p><div class="row">'+link('practice/'+x.id,'Start practice')+link('course/'+x.id,'View course')+'</div></article>').join('')||'<p>No matches. Try another search.</p>';
    };
    $('practice-search').oninput=draw;box.querySelector('[name=practice-track]').onchange=draw;draw();return;
  }
  const bridgeExtension=id===bridgeCourse?'<section><h2>STEM evidence studio</h2><p>Replay six supplied records, compare their statistics, then use the separate transfer check.</p>'+link(bridgeRoute,'Open bridge evidence lesson')+' '+link(bridgePracticeRoute,'Open seven-item transfer practice')+'</section>':'';
  const careerExtension=id===careerCourse?'<section><h2>Applied career practice</h2><p>Build and audit a fictional stockroom sheet before taking these five starter checks.</p>'+link(careerRoute,'Open spreadsheet work sample')+'</section>':'';
  const deep=id===algebraCourse?'<section aria-label="Extended algebra practice"><h2>Deep practice · diagnose, solve and verify</h2><p>Two optional six-item forms with a separate applied capstone. No score or course credit is recorded.</p><div class="row">'+link('practice/'+id+'/deep-a','Start Form A')+link('practice/'+id+'/deep-b','Start Form B')+'</div></section>':'';
  const smart=id===studySmartCourse?'<section aria-label="Extended Study Smart practice"><h2>Study Smart · predict, check and revise</h2><p>Two optional six-item checks with a worked review, locked pre-question prediction and applied self-check. No score or course credit is recorded.</p><div class="row">'+link(studySmartRoute('A'),'Start Study Smart Form A')+link(studySmartRoute('B'),'Start Study Smart Form B')+'</div></section>':'';
  view('<a href="#practice">← All practice tests</a> '+(passes.read().pass?.courses[id]?link('study/'+id,'Return to class'):'')+header(c.id+' · ungraded public practice',c.title)+'<section class="focus"><p>'+esc(c.preview)+'</p><p>Answer all five questions. Choose a confidence level before checking your score. This is practice only; it never affects your course grade.</p></section>'+deep+careerExtension+bridgeExtension+smart+
    form('public-practice',qs.map((q,i)=>'<fieldset><legend>'+ (i+1)+'. '+esc(q.q)+'</legend>'+q.choices.map((choice,j)=>'<label><input required type="radio" name="q'+i+'" value="'+j+'"> '+esc(choice)+'</label>').join('')+action('speak','Read aloud')+'</fieldset>').join('')+
      select('confidence','How many answers do you expect to get right?',[['','Choose a prediction'],...Array.from({length:6},(_,i)=>[String(i),i+' of 5'])],'').replace('<select','<select required'),'Check practice answers',c.id));
}
function practiceResult(id,data){
  const c=catalog.directory.find(x=>x.id===id),qs=catalog.publicPractice[id];
  if(!c||!qs)return practiceCenter('');
  const a=qs.map((_,i)=>data['q'+i]===undefined?NaN:Number(data['q'+i]));
  if(a.some(n=>!Number.isInteger(n)||n<0||n>3)||data.confidence==='')return message('Answer all five questions and choose a prediction.');
  const result=qs.map((q,i)=>({q,ok:q.a===a[i],chosen:q.choices[a[i]]})), correct=result.filter(x=>x.ok).length;
  const score=correct*20,prediction=Number(data.confidence);
  view(header('Practice result · no official grade',score+'% · '+correct+' of 5')+
    '<section class="focus" role="status"><p>'+ (score>=80?'Practice target met.':'Review the explanations and try again.')+'</p><p>Your prediction: '+prediction+' of 5. Actual: '+correct+' of 5. '+(prediction===correct?'Your prediction matched.':prediction>correct?'Review the questions you were most confident about.':'You did better than you expected.')+'</p></section>'+
    result.map((x,i)=>'<section><h2>'+ (i+1)+'. '+(x.ok?'Correct':'Review')+'</h2><p>'+esc(x.q.q)+'</p><p>Your answer: '+esc(x.chosen)+'</p><p><b>Correct answer:</b> '+esc(x.q.choices[x.q.a])+'</p><p>'+esc(x.q.why)+'</p></section>').join('')+
    '<div class="row">'+action('practice-retry','Retry practice',id)+link((passes.read().pass?.courses[id]?'study/':'course/')+id,'Review course')+link('practice','All practice tests')+'</div>');
  window.scrollTo(0,0);$('content').focus({preventScroll:true});
}
// XCR-201 deep practice: public, session-only results; never route to api().
let algebraSpeechGeneration=0;
const algebraAudio=()=>'<div class="row">'+action('algebra-speak','Read aloud')+action('algebra-stop','Stop narration')+'<span data-algebra-audio-status role="status" aria-live="polite"></span></div>';
const algebraFormRoute=formId=>'practice/'+algebraPractice.course+'/deep-'+formId.toLowerCase();
function algebraPage(formId){
  algebraSpeechGeneration++;window.speechSynthesis?.cancel();
  const items=Object.hasOwn(algebraPractice.forms,formId)?algebraPractice.forms[formId]:null,c=catalog.directory.find(x=>x.id===algebraPractice.course);
  if(!items||!c)return practiceCenter(algebraPractice.course);
  view(link('practice/'+c.id,'Return to five starter checks')+' '+header(c.id+' · optional formative practice','Metacognitive algebra · Form '+formId)+
    '<section class="focus"><p>'+esc(algebraPractice.level)+'</p><p><b>Prerequisites:</b> '+esc(algebraPractice.prerequisites)+'</p><h2>Learning outcomes</h2><ol>'+algebraPractice.outcomes.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol><p>Try all six items. Practice target: at least 5 correct, with both critical checks (1 and 5) correct in the same attempt. No grades, account, credit or personal data are recorded. Each form covers related skills; difficulty and equivalence are not validated.</p></section>'+
    '<section><h2>Worked review and narration transcript</h2><p>'+esc(algebraPractice.review)+'</p>'+algebraAudio()+'<details><summary>Study references</summary><ul>'+algebraPractice.sources.map(([label,url])=>'<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></li>').join('')+'</ul><p>These are design references, not endorsements or certificates of full standards attainment.</p></details></section>'+
    form('algebra-practice',select('prediction','Optional prediction: how many of six will you get right?',[['','Skip prediction'],...Array.from({length:7},(_,i)=>[String(i),i+' of 6'])],'')+
      items.map((q,i)=>'<fieldset><legend>'+(i+1)+'. '+esc(q.q)+(q.critical?' (critical check)':'')+'</legend>'+q.choices.map((choice,j)=>'<label><input required type="radio" name="a'+i+'" value="'+j+'"> '+esc(choice)+'</label>').join('')+algebraAudio()+'</fieldset>').join(''),'Check this attempt',c.id+':'+formId)+
    '<p>'+link(algebraFormRoute(formId==='A'?'B':'A'),'Switch to the other form (start afresh)')+'</p>');
}
function algebraResult(formId,data){
  const items=Object.hasOwn(algebraPractice.forms,formId)?algebraPractice.forms[formId]:null;
  if(!items)return practiceCenter(algebraPractice.course);
  const answers=items.map((_,i)=>typeof data['a'+i]==='string'&&/^[0-3]$/.test(data['a'+i])?Number(data['a'+i]):null);
  const prediction=data.prediction===''?null:typeof data.prediction==='string'&&/^[0-6]$/.test(data.prediction)?Number(data.prediction):NaN;
  const result=scoreAlgebraPractice(formId,answers,prediction);
  if(!result)return message('Complete all six items with valid choices before checking. Prediction may be skipped.');
  algebraSpeechGeneration++;window.speechSynthesis?.cancel();
  const next=formId==='A'?'B':'A',cap=algebraPractice.capstone;
  const calibration=result.prediction===null?'You skipped the optional prediction.':('Predicted '+result.prediction+' of 6; observed '+result.correct+' of 6. '+(result.gap===0?'Prediction matched this attempt.':result.gap>0?'Review the skills you overestimated on this attempt.':'You answered more correctly than predicted on this attempt.'));
  view(header('Formative practice · no official grade',result.correct+' of 6 correct')+
    '<section class="focus" role="status" aria-live="polite"><p><b>'+(result.mastered?'Practice target met.':'Practice target not yet met.')+'</b> '+(result.critical?'Both critical checks passed.':'Review critical checks 1 and 5; total score alone cannot satisfy the target.')+'</p><p>'+esc(calibration)+'</p><p>Feedback is shown below each question. This single unvalidated attempt does not measure your overall ability.</p></section>'+
    result.review.map((x,i)=>'<section><h2>'+(i+1)+'. '+(x.correct?'Correct':'Review')+(x.item.critical?' · critical':'')+'</h2><p>'+esc(x.item.q)+'</p><p>Your answer: '+esc(x.chosen)+'</p><p><b>Correct answer:</b> '+esc(x.item.choices[x.item.a])+'</p><p>'+esc(x.item.why)+'</p></section>').join('')+
    '<section><h2>Applied capstone · optional self-check</h2><p>'+esc(cap.prompt)+'</p><details><summary>Compare with a worked solution after you try</summary><p>'+esc(cap.sample)+'</p></details><p>Rate each criterion: 0 incorrect or missing; 1 partial; 2 correct and reproducible. Target: 8 of 10 or more, with criteria 2 and 4 both at 2. This is private self-evaluation, not an instructor grade.</p>'+
    form('algebra-capstone',cap.criteria.map((criterion,i)=>select('r'+i,(i+1)+'. '+criterion,[['','Choose a rating'],['0','0 · Incorrect or missing'],['1','1 · Partial'],['2','2 · Complete and correct']],'').replace('<select','<select required')).join(''),'Check my rubric')+'<p id="algebra-capstone-result" role="status" aria-live="polite"></p></section>'+
    '<div class="row">'+action('algebra-retry','Retry Form '+formId,formId)+link(algebraFormRoute(next),'Try Form '+next)+link('practice/'+algebraPractice.course,'Return to starter checks')+'</div>');
  window.scrollTo(0,0);$('content').focus({preventScroll:true});
}
async function exam(c,n,diagnostic){
  if(!c)return directory();
  const data=await api((diagnostic?'diagnostic':'test')+'?course='+c.id);
  if(n!==turn)return;
  view(header(c.id,admin()?'Admin preview · no grade':diagnostic?'Placement diagnostic':'Course test')+'<p>'+esc(data.brief)+'</p>'+
    form(diagnostic?'diagnostic':'grade',data.questions.map((q,i)=>'<fieldset><legend>'+(i+1)+'. '+esc(q.q)+'</legend>'+q.choices.map((choice,j)=>'<label><input required type="radio" name="q'+i+'" value="'+j+'" '+(data.draft?.[i]===j?'checked':'')+'> '+esc(choice)+'</label>').join('')+action('speak','Read aloud')+'</fieldset>').join('')+
      (diagnostic?'<p>One diagnostic. Minimum '+me.policy.placement.minimum+'% plus a separate instructor review at 80%. The course final remains required.</p>'+field('upto','Request placement through week','number','min="1" max="'+me.policy.placement.maxWeeks+'"')+
        area('Evidence of prior learning for each requested week. Use at least 80 characters and exclude confidential data.',5000,'evidence'):admin()?'':action('save','Save answers',c.id+':10')+' '),
      diagnostic?'Submit for placement':'Check answers',c.id));
}
function records(){
  const ids=[...new Set([...me.work,...me.grades,...me.completed].map(x=>typeof x==='string'?x:x.course))];
  view(header('Private · unofficial record','Gradebook & portfolio')+action('print','Print record')+
    me.outreach.map(o=>'<section><b>From advising</b><p>'+esc(o.message)+'</p></section>').join('')+
    '<h2>School completion records</h2>'+me.awards.map(a=>'<section><h3>'+esc(a.title)+'</h3><p>'+esc(me.number)+' · '+date(a.earned)+' · '+esc(a.id)+'</p><p>Blueback school certificate of completion. No accredited credit, degree or license.</p></section>').join('')+
    (ids.map(id=>{const g=me.grades.find(x=>x.course===id);return '<section><h2><a href="#course/'+id+'">'+esc(course(id).title)+'</a></h2><p>'+(me.completed.includes(id)?'Complete':'In progress')+(g?' · Test best '+g.best+'% in '+g.attempts+' attempts':'')+'</p>'+me.work.filter(r=>r.course===id).map(w=>'<pre>Step '+w.week+' · '+(w.score===null?'Pending':w.score+'% · '+esc(w.feedback))+'</pre>').join('')+'</section>'}).join('')||'<p>Complete a first assignment to start your record.</p>')+
    '<h2>Accepted work</h2>'+me.projectsSubmitted.map(p=>'<details><summary>'+esc(p.course)+' · Step '+p.week+' · '+p.score+'%</summary><pre>'+esc(p.body)+'</pre></details>').join(''));
}
const labs=[
  ['3D anatomy','/blueback-university/anatomy.html','MED-110','Rotate a model. Mark left and right before and after the camera moves, then explain which labels stayed fixed.'],
  ['EKG & heart rhythms','/blueback-university/ekg.html#monitor','MED-140','Measure three simulated intervals. Report the mean, range and one source of error.'],
  ['Operating Room','/blueback-university/operating-room.html','MED-220','Compare two virtual runs by path length and errors. Explain why the fastest run may rank second.'],
  ['Surgical skills lab','/osats','MED-220','Score a fictional session twice with the same rubric. Explain any disagreement.'],
  ['Kansas City in 3D','/kc-3d','BRK-410','Trace a trip to a learning site in the Third District. Compare two routes and identify one obstacle.'],
  ['Truck simulation','/diesel','CDL-310','Sketch two virtual trips. Compare distance, stops and the assumptions behind a route score.'],
  ['Riverboat','/riverboat','CAP-001','Label the vessel from two viewing angles. Write a log that another student could interpret.'],
  ['Sky Run','/sky-run','PIL-410','Repeat a virtual segment. Record elapsed time, conditions and one reason the comparison could be unfair.'],
  ['Courtroom','/courtroom','CORE-150','Record one claim, a piece of supporting evidence and a plausible alternative interpretation.']
];
const simulationRooms=[
  {
    "id": "anatomy",
    "name": "Anatomy & Cardiology",
    "description": "Explore the human body, its signals, and its physiological systems.",
    "tone": "teal",
    "open": [
      0,
      1
    ],
    "planned": [
      [
        "3D cardiac conduction",
        "Animate the heart's conduction system using EKG rhythm models.",
        "MED-140"
      ],
      [
        "Pharmacokinetics",
        "Compare compartment models, dose and half-life in a simulated bloodstream.",
        "MED-120"
      ]
    ]
  },
  {
    "id": "surgery",
    "name": "Surgery & Clinical Skills",
    "description": "Practice surgical decision-making, technique, and measured performance.",
    "tone": "rose",
    "open": [
      2,
      3
    ],
    "planned": [
      [
        "Suturing and knot tying",
        "Practice needle handling and intracorporeal knots.",
        "MED-220"
      ],
      [
        "Laparoscopic box trainer",
        "Camera-guided peg transfer and cutting with motion metrics.",
        "MED-220"
      ]
    ]
  },
  {
    "id": "emergency",
    "name": "Emergency Medicine & Imaging",
    "description": "Develop structured clinical observation, triage and imaging skills.",
    "tone": "blue",
    "open": [],
    "planned": [
      [
        "EMT scene triage",
        "Fictional START triage exercises in the city.",
        "MED-210"
      ],
      [
        "Ultrasound physics",
        "Explore waves, echoes, depth and Doppler in a model.",
        "MED-230"
      ],
      [
        "3D CT cross-section anatomy",
        "Explore anatomical slices in three planes.",
        "MED-110"
      ]
    ]
  },
  {
    "id": "ground",
    "name": "Transportation & Heavy Equipment",
    "description": "Build commercial driving, inspection and equipment-operation skills.",
    "tone": "amber",
    "open": [
      5
    ],
    "planned": [
      [
        "CDL pre-trip inspection",
        "Identify defects in a virtual tractor-trailer; a reserve build was reported with 38 narrated stations and six air/brake checks.",
        "CDL-101"
      ]
    ],
    "reserve": [
      [
        "CDL and route hazards",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/cdl-school",
        "cdl"
      ],
      [
        "Articulated driving yard",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/casino-floor/flight-school.html?lab=truck",
        "yard"
      ],
      [
        "Heavy equipment and dump truck",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/dump-school",
        "dump"
      ],
      [
        "Small & Large Lift Academy",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=forklift",
        "forklift"
      ]
    ]
  },
  {
    "id": "maritime",
    "name": "Sailing & Maritime Operations",
    "description": "Explore vessel handling, marine navigation, and captain training.",
    "tone": "ocean",
    "open": [
      6
    ],
    "planned": [
      [
        "Navigation lights & rules of the road",
        "Practice interpreting lights and navigation scenarios.",
        "CAP-101"
      ]
    ],
    "reserve": [
      [
        "Tugboat Harbor Decision Lab",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=tugboat",
        "tugboat"
      ],
      [
        "Cruise & Cargo Bridge Academy",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=maritime-duo",
        "maritime-duo"
      ],
      [
        "Sailing laboratory",
        "Owner-reported existing lab; detailed manifest and launch route still to be verified.",
        null,
        null,
        "owner-sailing"
      ]
    ]
  },
  {
    "id": "aviation",
    "name": "Aviation & Aerospace",
    "description": "Study flight performance, aircraft inspection and drone operations.",
    "tone": "violet",
    "open": [
      7
    ],
    "planned": [
      [
        "Part 107 airspace & METAR",
        "Practice interpretation of airspace and aviation weather.",
        "PIL-101"
      ]
    ],
    "reserve": [
      [
        "Fixed-wing aviation",
        "Interactive prototype. Partial browser QA recorded; physical device and instructor review remain open.",
        null,
        "/flight-school",
        "aircraft"
      ],
      [
        "Tower decision lab",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/casino-floor/flight-school.html?lab=atc",
        "atc"
      ],
      [
        "Aircraft Engine Maintenance Lab",
        "Decision lab. Partial browser QA recorded; physical device and instructor review remain open.",
        null,
        "/casino-floor/specialty-school.html?track=aircraft-engine",
        "aircraft-engine"
      ],
      [
        "Rotorcraft Safety & Decision Lab",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=helicopter",
        "helicopter"
      ],
      [
        "Airplane Preflight Academy",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=airplane-preflight",
        "airplane-preflight"
      ]
    ]
  },
  {
    "id": "logistics",
    "name": "Logistics & Civic Systems",
    "description": "Study freight planning, real-world routes, and civic access.",
    "tone": "green",
    "open": [
      4
    ],
    "planned": [
      [
        "Freight rate negotiation & load board",
        "Practice freight decisions with simulated loads.",
        "BRK-101"
      ]
    ],
    "reserve": [
      [
        "Blueback Earth Geo Lab",
        "Verified saved offline package with 40 demonstration activities; campus integration pending.",
        null,
        null,
        "earth-geo"
      ]
    ]
  },
  {
    "id": "law",
    "name": "Law & Justice",
    "description": "Evaluate evidence, alternative interpretations, and courtroom procedure.",
    "tone": "charcoal",
    "open": [
      8
    ],
    "planned": [
      [
        "Courtroom objections",
        "Mock-trial drills: hearsay, leading questions and relevance."
      ]
    ],
    "reserve": [
      [
        "Law and moot court",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/law-school",
        "law"
      ],
      [
        "Corrections: Humane Accountability",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=corrections",
        "corrections"
      ]
    ]
  },
  {
    "id": "research",
    "name": "Engineering & Research",
    "description": "Measure, compare and improve virtual models through experiments.",
    "tone": "indigo",
    "open": [],
    "planned": [
      [
        "Surgical research mode",
        "Compare saved runs, learning curves and exported results."
      ],
      [
        "Advanced soft-tissue physics",
        "Optional WebGPU soft-tissue simulation path."
      ]
    ],
    "reserve": [
      [
        "Wind Turbine Energy-Isolation Lab",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=wind-turbine",
        "wind-turbine"
      ],
      [
        "Decorative Metalwork Heat & Safety Lab",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=blacksmith",
        "blacksmith"
      ],
      [
        "Construction Site Safety Academy",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=construction",
        "construction"
      ]
    ]
  },
  {
    "id": "barber",
    "name": "Barber Academy",
    "description": "Practice barber services using the previously developed mannequin-based training prototype.",
    "tone": "rose",
    "open": [],
    "planned": [],
    "reserve": [
      [
        "Barber academy",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/barber-school",
        "barber"
      ]
    ]
  },
  {
    "id": "aquatics",
    "name": "Swimming Academy",
    "description": "Explore the school's documented virtual swimming and technique exercises.",
    "tone": "ocean",
    "open": [],
    "planned": [],
    "reserve": [
      [
        "Swimming academy",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/swim-school",
        "swim"
      ]
    ]
  },
  {
    "id": "finance",
    "name": "Finance & Blockchain",
    "description": "Practice paper-market decisions and educational ledger verification without real funds.",
    "tone": "green",
    "open": [],
    "planned": [],
    "reserve": [
      [
        "Paper market execution",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/broker-school",
        "broker"
      ],
      [
        "Blockchain and ledger",
        "Interactive prototype. Browser/device and expert review pending.",
        null,
        "/blockchain-school",
        "blockchain"
      ]
    ]
  },
  {
    "id": "animal",
    "name": "Animal Care & Biosecurity",
    "description": "Explore fictional zoo enclosure observation and animal welfare decisions.",
    "tone": "teal",
    "open": [],
    "planned": [],
    "reserve": [
      [
        "Zoo Enclosure & Biosecurity",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=zoo",
        "zoo"
      ]
    ]
  },
  {
    "id": "adult",
    "name": "Adult Vocational Safety & Ethics",
    "description": "Restricted adult curriculum inventory: consent, boundaries, safety and custody. No launch access from this public page.",
    "tone": "charcoal",
    "open": [],
    "planned": [],
    "reserve": [
      [
        "Touch & Bodywork: Boundaries",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=bodywork",
        "bodywork"
      ],
      [
        "Adult Consent & Pacing",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=consent",
        "consent"
      ],
      [
        "Range Safety & Custody",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=range",
        "range"
      ],
      [
        "Vault Custody & Audit",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=vault",
        "vault"
      ]
    ]
  },
  {
    "id": "learning",
    "name": "Metacognition & Operational Reasoning",
    "description": "Practice evidence evaluation, uncertainty and calibrated decision-making.",
    "tone": "indigo",
    "open": [],
    "planned": [],
    "reserve": [
      [
        "Metacognition: Evidence & Calibration",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=metacognition",
        "metacognition"
      ],
      [
        "Metacognition: Operational Reasoning",
        "Decision lab. Browser/device and expert review pending.",
        null,
        "/casino-floor/specialty-school.html?track=metacognition_ops",
        "metacognition_ops"
      ]
    ]
  }
];
const roomLink=(r)=>'#labs/'+r.id;
const restrictedSimKit=new Set(['bodywork','consent','range','vault']);
const canLaunchSpecialist=x=>Boolean(x[3])&&!restrictedSimKit.has(x[4]);
const medicalRooms={
  anatomy:[['Cardiac monitor','ekg.html#monitor'],['Troponin cases','ekg.html#troponin'],['Heart electricity','ekg.html#electricity'],['12-lead placement','ekg.html#leads'],['Blood Tests','health.html#blood']],
  surgery:[['Surgical Simulator','surgery.html'],['3D operating theatre','surgery-3d.html?procedure=cabg'],['Guided craniotomy','surgery-focus.html'],['Cranial simulator','cranial.html']],
  emergency:[['EMT and Paramedic','health.html#ems'],['EKG monitor','ekg.html#monitor'],['Blood Tests','health.html#blood']]
};
const roomTotals=(r)=>({live:r.open.length+(medicalRooms[r.id]?.length||0)+(r.reserve||[]).filter(canLaunchSpecialist).length,planned:r.planned?.length||0,reserve:(r.reserve||[]).filter(x=>!canLaunchSpecialist(x)).length,newLabs:(r.reserve||[]).filter(canLaunchSpecialist).length});
function simulationCard([name,path,id,challenge]){
  return '<article class="lab-station"><div class="lab-meta"><span class="lab-status live">Available</span><span class="eyebrow">'+esc(id)+' · '+esc(trackName(course(id)?.track))+'</span></div><h3>'+esc(name)+'</h3><p>'+esc(challenge)+'</p><div class="row"><a class="btn" href="'+esc(path)+'" target="_blank" rel="noopener">Launch simulator ↗</a><a href="#course/'+esc(id)+'">Assignment</a></div></article>';
}
function pendingStation(entry,stage){
  const [name,description,id,path,key]=entry;
  if(stage==='reserve'&&canLaunchSpecialist(entry)){return '<article class="lab-station"><div class="lab-meta"><span class="lab-status live">Practice lab</span></div><h3>'+esc(name)+'</h3><p>'+esc(description.replace('Browser/device and expert review pending.','Device and instructor review pending.'))+'</p><div class="row"><a class="btn" href="'+esc(path)+'" target="_blank" rel="noopener">Launch practice lab ↗</a></div></article>'; }
  if(stage==='reserve'&&restrictedSimKit.has(key))return '<article class="lab-station"><div class="lab-meta"><span class="lab-status reserve">Restricted · not open</span></div><h3>'+esc(name)+'</h3><p>Not available in the public school. Requires verified adult access and separate review.</p></article>';
  return '<article class="lab-station"><div class="lab-meta"><span class="lab-status '+stage+'">'+(stage==='planned'?'Planned':'Reserve / verify')+'</span>'+(id?'<span class="eyebrow">'+esc(id)+'</span>':'')+'</div><h3>'+esc(name)+'</h3><p>'+esc(description)+'</p>'+(id&&course(id)?'<a href="#course/'+esc(id)+'">Related course</a>':'')+'</article>';
}
function simulations(roomId){
  const room=simulationRooms.find(r=>r.id===roomId);
  const total=simulationRooms.reduce((a,r)=>{const v=roomTotals(r);return {live:a.live+v.live,planned:a.planned+v.planned,reserve:a.reserve+v.reserve}},{live:0,planned:0,reserve:0});
  const intro='<section class="lab-hero"><div><p class="eyebrow">Blueback University · Virtual campus</p><h1>Blueback Simulation Laboratory</h1><p>One laboratory. Multiple training rooms. Learn by doing with virtual environments, guided exercises, and evidence-based coursework.</p><p><a class="btn" href="/simulation-lab/">Open hands-on simulator gallery</a> <a class="btn" href="/blueback-university/">Medical Labs</a> <a class="btn alt" href="/simulation-lab/doctor-academy.html">Doctor Academy · 50 missions</a></p></div><div class="lab-counts" aria-label="Laboratory inventory"><div><strong>'+total.live+'</strong><span>Available entrances</span></div><div><strong>'+simulationRooms.length+'</strong><span>Training rooms</span></div><div><strong>'+total.planned+'</strong><span>Planned modules</span></div><div><strong>27</strong><span>SimKit specialist tracks</span></div></div></section>';
  if(room){
    const medical=medicalRooms[room.id];
    const suite=medical?'<section class="lab-note"><h2><a href="/blueback-university/">Medical Labs</a></h2><div class="row">'+medical.map(([title,path])=>'<a class="btn" href="/blueback-university/'+path+'">'+title+'</a>').join('')+'</div></section>':'';
    const counts=roomTotals(room);
    view('<div class="lab-shell"><a class="lab-back" href="#labs">← All training rooms</a><section class="lab-room-head tone-'+esc(room.tone)+'"><p class="eyebrow">Blueback Simulation Laboratory</p><h1>'+esc(room.name)+'</h1><p>'+esc(room.description)+'</p><div class="lab-pills"><span>'+counts.live+' available</span><span>'+counts.planned+' planned</span>'+(counts.reserve?'<span>'+counts.reserve+' restricted / pending</span>':'')+'</div></section>'+
      suite+(room.open.length?'<h2 class="lab-heading">Available simulators</h2><div class="lab-stations">'+room.open.map(i=>simulationCard(labs[i])).join('')+'</div>':'')+
      (counts.newLabs?'<h2 class="lab-heading">Specialist practice labs</h2><div class="lab-stations">'+room.reserve.filter(canLaunchSpecialist).map(x=>pendingStation(x,'reserve')).join('')+'</div>':'')+
      (counts.reserve?'<h2 class="lab-heading">Restricted or awaiting integration</h2><div class="lab-stations">'+room.reserve.filter(x=>!canLaunchSpecialist(x)).map(x=>pendingStation(x,'reserve')).join('')+'</div>':'')+
      (counts.planned?'<h2 class="lab-heading">In development</h2><div class="lab-stations">'+room.planned.map(x=>pendingStation(x,'planned')).join('')+'</div>':'')+
      '<p class="muted">These are educational models. Interactive prototypes and decision labs are formative practice; restricted and planned entries are not playable from this directory. Simulation results do not automatically award grades or professional credit.</p></div>');
    return;
  }
  view('<div class="lab-shell">'+intro+'<div class="lab-room-grid">'+simulationRooms.map(r=>{const t=roomTotals(r);return '<a class="lab-room tone-'+esc(r.tone)+'" href="'+roomLink(r)+'"><div class="lab-rule"></div><h2>'+esc(r.name)+'</h2><p>'+esc(r.description)+'</p><div class="lab-pills"><span>'+t.live+' available</span><span>'+t.planned+' planned</span>'+(t.reserve?'<span>'+t.reserve+' restricted / pending</span>':'')+'</div><span class="lab-enter">Enter room →</span></a>'}).join('')+'</div><section class="lab-note"><h2>From simulation to coursework</h2><p>Start with a prediction, run a virtual exercise, change one condition, and bring your measurements back to the course assignment. Use fictional data. Explore the 23 connected specialist practice labs alongside the nine existing campus simulators. Restricted and planned modules are clearly marked.</p><p class="muted">Anatomical models use BodyParts3D, © The Database Center for Life Science, under CC BY 4.0. See individual labs for acknowledgments. No professional licence, accredited degree or clinical hours are conferred.</p></section></div>');
}

function services(data){
  const topics=['Extension','Regrade appeal','Tutoring','Authorship response','Advising','Accessibility','Academic support','Careers','Safety or conduct'];
  view(header('Student services','Advising & support')+'<div class="grid"><article><h2>Academic planning</h2><p>Choose a track, plan one assignment per week and ask for feedback on your first draft. After a missed test, identify the assumption that led to your error.</p><a href="/university#programs">Programs and admissions</a></article><article><h2>Access & learning</h2><p>Use Tab to move between controls. Read aloud uses a voice available on your device. Ask for a text-based alternative or a different assessment format.</p><a href="#resources">Learning resources</a></article></div>'+
    (!me?link('signin','Sign in for private support'):admin()?'':form('support',select('topic','Request type',topics.map(t=>[t,t]))+area('What help do you need? Omit private records and medical details.'),'Send to faculty'))+
    data.map(t=>'<section><h3>'+esc(t.topic)+' · '+esc(t.alias||date(t.at))+'</h3><p>'+esc(t.body)+'</p><p>'+esc(t.response||'Waiting for a reply')+'</p>'+(admin()?form('admin/respond',area('Reply',1600,'response'),'Send response',t.id):'')+'</section>').join(''));
}
// CORE-140 applied learning, outside all simulator rooms and Azure grading.
let careerWork=newSpreadsheetWork(),careerSpeechGeneration=0;
const careerAudio=()=>'<div class="row">'+action('career-speak','Read this section')+action('career-stop','Stop narration')+'<span data-career-audio role="status" aria-live="polite"></span></div>';
const careerTable=(rows,caption)=>'<table><caption>'+esc(caption)+'</caption><thead><tr><th scope="col">Item ID</th><th scope="col">Item</th><th scope="col">Count (units)</th></tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+esc(r.id)+'</th><td>'+esc(r.item)+'</td><td>'+esc(r.count)+'</td></tr>').join('')+'</tbody></table>';
const careerNum=(name,label)=>field(name,label,'number','min="0" max="999" step="1" inputmode="numeric"');
const careerReadInt=v=>typeof v==='string'&&/^[0-9]{1,3}$/.test(v)?Number(v):NaN;
function careerPage(){
 careerWork=newSpreadsheetWork();careerSpeechGeneration++;window.speechSynthesis?.cancel();
 const l=careerSpreadsheet;
 view(link('resources','Career center')+' '+link('course/'+careerCourse,'CORE-140 course')+header(careerCourse+' · open applied lesson',l.title)+
 '<section class="focus"><p>'+esc(l.level)+'</p><p><b>Prerequisites:</b> '+esc(l.prerequisites)+'</p><h2>Learning outcomes</h2><ol>'+l.outcomes.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol><p>Use the built-in fictional table or paper. No account, personal information, external spreadsheet or official grade is required. All inputs reset when you leave or refresh.</p></section>'+
 l.sections.map(section=>'<section><h2>'+esc(section.title)+'</h2><div data-career-transcript><p>'+esc(section.body)+'</p></div>'+careerAudio()+'</section>').join('')+
 '<section><h2>Hands-on workbench</h2><p>Source version <b>Stock-v1</b> (read only)</p>'+careerTable(l.original,'Original fictional stockroom records')+
 '<p>'+esc(l.recount.source)+'</p><div id="career-workbench"></div><p id="career-work-status" role="status" aria-live="polite" tabindex="-1"></p>'+action('career-reset','Reset work sample')+'</section>'+
 '<section><h2>Separate formative check</h2><p>Try after the hands-on task. Target: 4 of 5 plus both critical checks. This is ungraded practice; errors receive a repair suggestion and you can retry without limit.</p><div id="career-check"></div></section>'+
 '<section><h2>Applied capstone & interview rehearsal</h2><p>'+esc(l.capstone.prompt)+'</p><details><summary>Compare a sample response after you try</summary><p>'+esc(l.capstone.sample)+'</p></details><p>Rate your own fictional work: 0 = missing or incorrect; 1 = partial; 2 = correct and reproducible. Target: 8/10 and criteria 2 and 4 both at 2. Keep any notes offline.</p>'+form('career-rubric',l.capstone.criteria.map((c,i)=>select('cr'+i,(i+1)+'. '+esc(c),[['','Choose rating'],['0','0 · Missing or incorrect'],['1','1 · Partial'],['2','2 · Complete and correct']],'').replace('<select','<select required')).join(''),'Check capstone rubric')+'<p id="career-rubric-status" role="status" aria-live="polite"></p></section>'+
 '<section><h2>Source notes and career connections</h2><ul>'+l.sources.map(([label,url])=>'<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></li>').join('')+'</ul><p>Occupational examples are information, not certification, hiring guarantees or a substitute for an employer’s requirements. The work sample uses no actual inventory or employer records.</p>'+link('practice/'+careerCourse,'Return to CORE-140 starter practice')+'</section>');
 careerDraw();careerCheckDraw();
}
function careerDraw(){
 const container=$('career-workbench'),s=careerWork;if(!container)return;
 let html='<h3>Working copy · '+(s.stage==='original'?'not created':'Stock-v2')+'</h3>';
 if(s.rows)html+=careerTable(s.rows,'Working copy records');
 if(s.stage==='original')html+=action('career-copy','Create working copy');
 if(['copy','corrected','sorted'].includes(s.stage))html+='<div class="row">'+action('career-sort','Sort complete rows: low to high','ascending')+action('career-sort','Sort complete rows: high to low','descending')+'</div>';
 if(s.stage==='copy')html+='<p>Before editing, predict the new total. '+(s.prediction===null?'':'Your prediction: '+s.prediction+'.')+'</p>'+
 form('career-work',careerNum('prediction','Predicted revised total (units)'),'Record prediction','CORE-140:predict')+
 form('career-work',select('item','Record ID to correct',[['','Select item'],...careerSpreadsheet.original.map(r=>[r.id,r.id+' · '+r.item])],'').replace('<select','<select required')+careerNum('count','Recount value (units)'),'Apply correction to copy','CORE-140:correct');
 if(s.stage==='corrected')html+='<p>Now sort complete corrected records. Verify the ID and label move along with the count.</p>';
 if(s.stage==='sorted')html+=form('career-work',careerNum('total','Corrected total (units)')+careerNum('average','Corrected average (units per item row)'),'Verify handoff','CORE-140:verify');
 if(s.stage==='verified')html+='<h3>Verified fictional work sample</h3><p>'+esc(spreadsheetHandoff(s))+'</p><p>Prediction '+s.prediction+'; observed 44. Explain the difference and why sorting counts alone could hide a record error.</p>';
 container.innerHTML=html;
}
function careerChange(type,value){
 const result=spreadsheetAction(careerWork,type,value);careerWork=result.state;
 if(result.ok){careerDraw();const next=$('career-workbench').querySelector(type==='copy'?'input[name=prediction]':type==='predict'?'select[name=item]':type==='correct'?'button[data-act=career-sort]':type==='sort'&&careerWork.stage==='sorted'?'input[name=total]':'button[data-act=career-sort]');if(next)next.focus({preventScroll:true});}
 $('career-work-status').textContent=result.message;
 if(result.ok&&careerWork.stage==='verified')$('career-work-status').focus({preventScroll:true});
}
function careerSubmit(sub,data){
 if(sub==='predict')return careerChange('predict',careerReadInt(data.prediction));
 if(sub==='correct')return careerChange('correct',{id:data.item,count:careerReadInt(data.count)});
 if(sub==='verify')return careerChange('verify',{total:careerReadInt(data.total),average:careerReadInt(data.average)});
}
function careerClick(act,value,button){
 if(act==='career-copy')return careerChange('copy');
 if(act==='career-sort')return careerChange('sort',value);
 if(act==='career-reset'){careerWork=newSpreadsheetWork();careerDraw();$('career-workbench').querySelector('button').focus({preventScroll:true});$('career-work-status').textContent='Work sample reset. Original unchanged.';return;}
 if(act==='career-retry')return careerCheckDraw(true);
 if(!['career-speak','career-stop'].includes(act))return;
 const section=button.closest('section'),status=section?.querySelector('[data-career-audio]'),speech=window.speechSynthesis;
 if(!status)return;
 if(!speech||!window.SpeechSynthesisUtterance){status.textContent='Speech unavailable. The full transcript is above.';return;}
 const generation=++careerSpeechGeneration;speech.cancel();box.querySelectorAll('[data-career-audio]').forEach(el=>el.textContent='');
 if(act==='career-stop'){status.textContent='Narration stopped.';return;}
 const voice=speech.getVoices().find(v=>v.localService&&/^en(?:$|[-_])/i.test(v.lang));
 if(!voice){status.textContent='No local English voice available. The full transcript is above.';return;}
 const utterance=new SpeechSynthesisUtterance(section.querySelector('[data-career-transcript]').innerText);utterance.voice=voice;utterance.lang=voice.lang;
 status.textContent='Narration requested. Use Stop narration to stop.';
 utterance.onend=()=>{if(generation===careerSpeechGeneration)status.textContent='Narration finished.';};
 utterance.onerror=()=>{if(generation===careerSpeechGeneration)status.textContent='Narration unavailable. The full transcript is above.';};
 speech.speak(utterance);
}
function careerCheckDraw(focus=false){
 const el=$('career-check');if(!el)return;
 el.innerHTML=form('career-check',careerSpreadsheet.questions.map((q,i)=>'<fieldset><legend>'+(i+1)+'. '+esc(q.q)+(q.critical?' (critical check)':'')+'</legend>'+q.choices.map((c,j)=>'<label><input required type="radio" name="cq'+i+'" value="'+j+'"> '+esc(c)+'</label>').join('')+'</fieldset>').join(''),'Check answers')+'<p id="career-check-status" role="status"></p>';
 if(focus)el.querySelector('input').focus({preventScroll:true});
}
function careerCheck(data){
 const answers=careerSpreadsheet.questions.map((q,i)=>typeof data['cq'+i]==='string'&&/^[0-3]$/.test(data['cq'+i])?Number(data['cq'+i]):null);
 const result=scoreCareerCheck(answers);if(!result){$('career-check-status').textContent='Answer all five items before checking.';return;}
 $('career-check').innerHTML='<h3 tabindex="-1" id="career-check-result">'+result.correct+' of 5 correct</h3><p role="status">'+(result.mastered?'Practice target met.':'Practice target not met; review feedback, including both critical checks.')+'</p>'+
 result.review.map((x,i)=>'<p><b>'+(i+1)+'. '+(x.correct?'Correct':'Review')+'</b> '+esc(x.item.q)+'<br>Your answer: '+esc(x.chosen)+'<br>Correct answer: '+esc(x.item.choices[x.item.a])+'<br>'+esc(x.item.why)+'</p>').join('')+action('career-retry','Retry formative check');
 $('career-check-result').focus({preventScroll:true});
}
function careerRubric(data){
 const ratings=Array.from({length:5},(_,i)=>typeof data['cr'+i]==='string'&&/^[0-2]$/.test(data['cr'+i])?Number(data['cr'+i]):null);
 const result=scoreCareerRubric(ratings);$('career-rubric-status').textContent=result?result.total+' of 10. '+(result.target?'Self-check target met.':'Revise; criteria 2 and 4 must both be complete.'):'Choose all five ratings.';
}

function resources(){
  view(header('From the Third District to your neighborhood','Career & learning center')+
    '<section><h2>Spreadsheet work sample · CORE-140</h2><p>Create a working copy, correct a fictional stockroom count, sort records and check a handoff.</p>'+link(careerRoute,'Open spreadsheet work sample')+'</section>'+
    '<section class="focus"><h2>Make your project useful locally</h2><p>Pick a transit stop, library or training center on a public map. Compare two routes to an evening class by time and cost. Recommend one change that helps people who work late. Include a source, a limitation and a one-page sample for an interview. Keep home addresses out of your work.</p></section><div class="grid">'+[
      ['Kansas City districts','Map the area you hope to serve.','https://www.kcmo.gov/city-hall/kcmo-council-districts-map'],
      ['Kansas City Job Center','Explore the Full Employment Council on Paseo.','https://jobs.mo.gov/job-centers/kansas-city-full-employment-council-paseo'],
      ['Missouri job centers','Find another center by location.','https://jobs.mo.gov/job-centers'],
      ['Apprenticeships','Search by occupation and location across the US.','https://www.apprenticeship.gov/apprenticeship-job-finder'],
      ['American Job Centers','Look for workforce services near your ZIP code.','https://www.careeronestop.org/LocalHelp/AmericanJobCenters/american-job-centers.aspx'],
      ['Open textbooks','Read college texts in mathematics and science.','https://openstax.org/subjects'],
      ['Anatomy explorer','Review the school’s interactive 3D anatomy model.','/anatomy'],
      ['Practice center','Try free formative checks for all 67 courses. No course credit is awarded.','#practice'],
      ['Original practice bank','Review the original Institute questions.','/practice'],
      ['Commercial driving','Read the federal driver references.','https://www.fmcsa.dot.gov/registration/commercial-drivers-license/drivers'],
      ['Maritime study','Find the Coast Guard’s charter captain materials.','https://www.dco.uscg.mil/nmc/charter_boat_captain/'],
      ['Aviation','Read the FAA pilot handbook.','https://www.faa.gov/sites/faa.gov/files/pilots/pilot_handbook.pdf'],
      ['Freight','Compare transportation roles.','https://www.fmcsa.dot.gov/faq/what-are-definitions-motor-carrier-broker-and-freight-forwarder-authorities']
    ].map(([name,detail,url])=>'<article><h2>'+name+'</h2><p>'+detail+'</p><a href="'+url+'" target="_blank" rel="noopener noreferrer">Open resource ↗</a></article>').join('')+'</div>');
}
function television(channel=0){
  const channels=[['University tour','/casino-floor/university-commercial.mp4'],['KC Channel 2 · live when broadcasting','https://www.youtube-nocookie.com/embed/live_stream?channel=UCYYgwhGr1HSqRi_h5uPF2Kg'],['Committee recording 14624','https://kansascity.granicus.com/player/clip/14624'],['Budget hearing 14613','https://kansascity.granicus.com/player/clip/14613']];
  const [label,url]=channels[channel];
  view(header('Campus channel guide','Blueback TV')+'<section><h2>'+label+'</h2>'+
    (channel===0?'<video controls playsinline preload="metadata" poster="/casino-floor/university-share.jpg" src="'+url+'"></video>':'<iframe title="'+label+'" allowfullscreen src="'+url+'"></iframe>')+
    '<div class="row">'+channels.map(([title],i)=>action('channel',title,i)).join('')+'</div><a target="_blank" rel="noopener" href="'+url+'">Open source if playback is unavailable ↗</a><p>City coverage depends on the provider. Choose a civic program to load its external player.</p></section><section><h2>Seminar assignment</h2><p>Record a timestamp, distinguish a proposal from a decision and identify whose perspective is missing. What evidence would change your recommendation?</p></section>');
}
async function groups(room,kind,n){
  if(!me.adult)return view('<p>Group activities are limited to adults during beta. Use private advising for support.</p>');
  if(!trackName(room))room='core';
  kind=kind==='chat'?'chat':'discussion';
  view(header('Campus community','Study groups')+select('room','Group',tracks,room)+'<div class="row">'+link('groups/'+room+'/discussion','Discussion')+link('groups/'+room+'/chat','Chat')+link('calendar','Meetups')+'</div><section><p>Use a respectful tone. No personal data, outside links or answer keys. Reports hide messages for review.</p><div id="messages" role="log"></div>'+
    form('posts','<div id="reply"></div>'+area(kind==='chat'?'Chat message':'Start a discussion',kind==='chat'?600:3000),'Post',room+':'+kind)+'</section>');
  document.querySelector('[name=room]').onchange=e=>navigate('groups/'+e.target.value+'/'+kind);
  let last=-1;
  async function refresh(){
    const rows=await api('posts?room='+room+'&kind='+kind);
    if(n!==turn)return;
    const node=$('messages'),bottom=node.scrollHeight-node.scrollTop-node.clientHeight<40;
    const sig=JSON.stringify(rows);
    if(last===sig)return;last=sig;
    node.innerHTML=rows.map(r=>'<div class="message"><b>'+esc(r.alias)+'</b> · #'+r.id+(r.reply?' ↳ #'+r.reply:'')+' · '+date(r.at)+(r.flagged?' · Reported':'')+'<p>'+esc(r.body)+'</p>'+action('reply','Reply',r.id)+' '+action(admin()?'admin/hide':'report',admin()?'Remove':'Report',r.id)+'</div>').join('')||'<p>No messages yet. Start with a question about this week’s topic.</p>';
    if(bottom)node.scrollTop=node.scrollHeight;
  }
  await refresh();
  if(n===turn&&kind==='chat')timer=setInterval(()=>{if(!document.hidden)refresh().catch(()=>clearInterval(timer))},6000);
}
async function calendar(n){
  const rows=me?.adult?await api('events'):[];
  if(n!==turn)return;
  view(header('Semester planner','Calendar & meetups')+'<section>'+field('start','Choose your first study day','date','id="start"')+'<div id="weeks"></div></section>'+
    (admin()?form('admin/event',field('title','Meetup or office hours')+select('room','Group',tracks)+field('starts','Your local time','datetime-local')+field('location','Staffed public venue or meeting room'),'Schedule meetup'):'')+
    (rows.map(e=>'<section><div class="eyebrow">'+esc(trackName(e.room))+'</div><h2>'+esc(e.title)+'</h2><p>'+esc(date(e.starts))+' · '+esc(e.location)+' · '+e.going+' attending</p>'+action(admin()?'admin/cancel':'rsvp',admin()?'Cancel event':e.joined?'Leave meetup':'RSVP',e.id+':'+e.joined)+'</section>').join('')||'<p>'+(!me?'Sign in for campus events.':'No scheduled meetups to show.')+'</p>'));
  $('start').onchange=e=>{$('weeks').innerHTML=e.target.value?Array.from({length:9},(_,i)=>{
    const d=new Date(e.target.value+'T12:00');d.setDate(d.getDate()+7*i);
    const a=d.toLocaleDateString();d.setDate(d.getDate()+6);
    return '<div class="line">Week '+(i+1)+' · '+a+' – '+d.toLocaleDateString()+'</div>';
  }).join(''):''};
}
const marks=()=>me.rubric.map((r,i)=>select('mark'+i,r,[['','Choose a score'],[4,'4 · Defensible'],[3,'3 · Sound'],[2,'2 · Partial'],[1,'1 · Limited'],[0,'0 · Missing']])).join('');
function desk(d){
  const owner=me.role==='admin',grading=me.role!=='advisor';
  const names=d.roster.map(x=>[x.student,x.alias]);
  const student=select('student','Student',names), subject=select('course','Course or capstone',[...catalog.directory,...me.projects].map(c=>[c.id,c.id+' · '+c.title]));
  const adjustment=student+subject+field('week','Step number · use 10 for a course test','number','min="1" max="10"')+area('Reason for the change',1000,'reason');
  const gradeForm=(w,regrade=false)=>{
    const rules=d.versions.find(v=>v.version===w.version);
    return '<section><h3>'+esc(w.alias)+' · '+esc(w.course)+' · Step '+w.week+' · #'+w.id+'</h3><p>'+date(w.created)+' · Attempt '+w.attempt+' · '+esc(w.version)+'</p><pre>'+esc(w.body)+'</pre>'+
     (regrade?'<pre>'+esc(w.reviewer)+' · '+w.score+'% · '+esc(w.feedback)+'</pre>':'')+
     markingGuide(rules?JSON.parse(rules.content).expectations:null)+
     (regrade?form('admin/moderate',area('Independent moderation note',1400,'note'),'Record moderation',w.id):'')+
     (!regrade||w.score<80?form(regrade?'admin/regrade':'admin/review',marks()+(w.course.startsWith('PROJECT-')?me.rubric.map((r,i)=>area(r+' feedback',500,'criterion'+i)).join(''):'')+area('Reason and next step',1800,'feedback'),regrade?'Record regrade':'Record review',w.id):'')+'</section>';
  };
  view(header(me.login+' · '+me.role,'Staff desk')+'<section><div class="row">'+(owner?action('admin/beta',me.beta?'Close free beta':'Reopen free beta'):'')+
    (grading?link('directory','Preview tests'):'')+link('support','Private requests')+link('calendar','Host meetup')+'<a href="/institute/registrar">Admissions registrar</a></div>'+
    (owner?form('admin/notice',area('Campus announcement',1200,'notice').replace('required></textarea>','>'+esc(me.notice)+'</textarea>'),'Publish'):'')+'</section>'+
    (owner?'<details><summary>Mail, beta & academic policy</summary><p>Closing beta signs students out and preserves grades. No payments are collected.</p><p>Azure sender '+(d.sender?'configured':'unconfigured')+' · Inbox '+esc(d.inbox||'unconfigured')+'</p>'+(d.inbox?'':form('admin/inbox',field('address','Confirmed school address','email'),'Connect inbox'))+
      esc(d.mail.map(x=>x.n+' '+x.state).join(' · '))+' '+action('admin/retry','Retry pending notices')+
      '<p>Each requires list names all prerequisites. A goal accepts any one entire path. Electives are suggestions. Expectations are the five published rubric criteria in order. The passing score stays at 80%.</p>'+
      form('admin/policy','<label>Policy configuration <textarea name="policy" rows="22">'+esc(JSON.stringify(me.policy,null,2))+'</textarea></label>','Validate and publish policy')+
      form('admin/assign',student+subject+select('grader','Grader',d.accounts.filter(a=>a.role!=='advisor').map(x=>[x.login,x.login])),'Assign grader')+d.assignments.map(a=>'<p>'+esc(names.find(x=>x[0]===a.student)?.[1])+' · '+esc(a.course)+' · '+esc(a.grader)+'</p>').join('')+'</details>':'')+
    '<details><summary>At-risk students, outreach and accommodations</summary>'+d.flags.map(f=>'<p>'+esc(names.find(x=>x[0]===f.student)?.[1])+' · '+esc(f.course)+' · '+f.week+' · '+esc(f.reason)+'</p>').join('')+
    form('admin/outreach',student+area('Private check-in',1400,'message'),'Send to gradebook')+
    (grading?form('admin/extension',adjustment+field('due','Due date or extension','datetime-local'),'Set deadline')+form('admin/reset',adjustment,'Restore three attempts'):'')+'</details>'+
    (grading?'<h2>Review queue · '+d.queue.length+'</h2>'+d.queue.map(w=>gradeForm(w)).join('')+d.placements.map(p=>'<section><h3>'+esc(p.alias)+' · '+p.course+' placement through week '+p.upto+' · '+p.score+'%</h3><pre>'+esc(p.evidence)+'</pre>'+form('admin/placement',marks()+area('Evidence decision',1600,'reason')+'<label><input name="approve" type="checkbox"> Approve placement</label>','Record decision',p.id)+'</section>').join('')+
     '<details><summary>Regrades and moderation</summary>'+d.graded.map(w=>gradeForm(w,true)).join('')+d.moderation.map(m=>'<p>#'+m.work_id+' · '+esc(m.moderator)+' · '+esc(m.note)+'</p>').join('')+'</details>':'')+
    '<details><summary>Outcome report</summary><p>Groups under five are suppressed. Inactive means 14 days without work on an unfinished step. Review the context before inferring a withdrawal.</p>'+
    d.metrics.map(r=>'<p>'+r.course+' · '+r.starts+' started · '+r.finished+' finished · '+r.retries+' retries · '+r.stalled+' inactive · '+(r.meanDays??'—')+' mean days</p>').join('')+
    d.attainment.map(r=>'<p>'+r.course+' step '+r.week+' · '+r.submissions+' submissions · '+r.below+' below threshold · '+r.meanScore+'% average</p>').join('')+
    d.outcomes.map(x=>'<p>'+esc(x.criterion)+' · '+(x.mean??'—')+' / 4</p>').join('')+'</details>'+
    '<h2>Student directory · '+d.roster.length+'</h2>'+d.roster.map(s=>'<section><h3>'+esc(s.alias)+' · '+esc(s.email)+'</h3><p>Last sign-in '+date(s.last_login)+'</p><p>'+esc(s.grades.map(g=>g.course+' '+g.best+'% ('+g.attempts+' attempts)').join(' · '))+'</p>'+(owner?action('admin/active',s.active?'Suspend access':'Restore access',s.student+':'+s.active):'')+'</section>').join('')+
    (owner?'<details><summary>Recent activity</summary>'+d.audit.map(x=>'<p>'+date(x.at)+' · '+esc(x.actor)+' · '+esc(x.action)+' '+esc(x.ref)+'</p>').join('')+'</details>':''));
}
const study = studyView({ box, directory:catalog.directory, passes, labs, trackName, esc, link, action, message, navigate });
async function session(){
  if (publicSite) return;
  info=await api('info').catch(()=>null);
  me=info?await api('me').catch(()=>null):null;
}
async function render(focusOnSameRoute=false){
  leaveBridge();leaveStudySmart();clearInterval(timer);careerSpeechGeneration++;window.speechSynthesis?.cancel();
  const n=++turn;
  let [page,id,sub]=(location.hash.slice(1)||'directory').split('/');
  if(page!=='resources'||id!==careerCourse||sub!=='spreadsheet')careerWork=newSpreadsheetWork();
  if(['test','diagnostic','groups','records','admin'].includes(page)&&!me)page='signin';
  const items=[['directory','Courses'],['study','My Courses'],['practice','Practice tests'],['labs','Simulation labs'],['goals','Capstones'],['records','Gradebook'],['calendar','Calendar'],['groups','Groups & chat'],['tv','Blueback TV'],['resources','Career center'],['support','Support']];
  if(admin())items.push(['admin','Admin desk']);
  $('nav').innerHTML=(!me?'<a href="/university#enroll">Enroll</a>':'')+items.map(([path,name])=>'<a '+(page===path?'aria-current="page"':'')+' href="#'+path+'">'+name+'</a>').join('');
  $('auth').textContent=me?'Sign out':'Sign in';
  $('identity').textContent=admin()?'Faculty':me?.alias||'';
  $('notice').innerHTML=(info?.notice?'<p class="alert">'+esc(info.notice)+'</p>':'')+
    (!info&&page!=='study'?'<p class="muted">Free self-study and practice are open. Sign in on the school campus for graded work.</p>':'');
  message('');view('');window.scrollTo(0,0);
  try {
    if(page==='study')study.open(id);
    else if(page==='course'){
      await lesson(course(id),n);
      try {
        if (id && sessionStorage.getItem('bu.application-received') === id) {
          sessionStorage.removeItem('bu.application-received');
          message('Application received. Admission is pending registrar review. You can practice while you wait.');
        }
      } catch {}
    }
    else if(page==='practice'){if(id===algebraCourse&&['deep-a','deep-b'].includes(sub))algebraPage(sub==='deep-a'?'A':'B');else if(id===bridgeCourse&&sub==='bridge-check')bridgePracticePage();else if(id===studySmartCourse&&['calibration-a','calibration-b'].includes(sub))studySmartPage(sub==='calibration-a'?'A':'B');else practiceCenter(id);}
    else if(['test','diagnostic'].includes(page)&&course(id))await exam(course(id),n,page==='diagnostic');
    else if(page==='admin'&&admin()){const d=await api('admin/desk');if(n===turn)desk(d)}
    else if(page==='records')records();
    else if(page==='groups')await groups(id,sub,n);
    else if(page==='support'){const d=me?await api('support'):[];if(n===turn)services(d)}
    else if(page==='calendar')await calendar(n);
    else if(page==='tv')television();
    else if(page==='resources'){if(id===careerCourse&&sub==='spreadsheet')careerPage();else if(id===bridgeCourse&&sub==='bridge-evidence')bridgePage();else resources();}
    else if(page==='labs')simulations(id);
    else if(page==='goals')goals();
    else if(page==='signin'&&!me)signin();
    else directory();
    if(n===turn&&(focusOnSameRoute===true||lastRoute!==location.hash))$('content').focus({preventScroll:true});
    lastRoute=location.hash;
  } catch(e){if(n===turn){view(link('directory','Return to directory'));message(e.message)}}
}
$('auth').onclick=async()=>{
  if(!me)return navigate('signin');
  try{await api('logout',{});me=null;requested='';navigate('directory')}
  catch(e){message('Sign-out was not confirmed. Close this browser and try again.')}
};
box.addEventListener('click',async event=>{
  const button=event.target.closest('[data-act]');if(!button)return;
  const {act,value}=button.dataset;
  const [id,state]=value.split(':');
  if(act==='pass-download')return study.download();
  if(act==='pass-clear')return study.clear();
  if(act==='channel')return television(Number(value));
  if(act==='save'){
    const data=Object.fromEntries(new FormData(button.form));
    const answers=Array.from({length:5},(_,i)=>data['q'+i]===undefined?null:Number(data['q'+i]));
    try{await api('save',{...data,course:id,week:Number(state),answers});message('Draft saved. Resume this step at any time before its deadline.')}
    catch(e){message(e.message)}
    return;
  }
  if(act.startsWith('career-'))return careerClick(act,value,button);
  if(act==='bridge-retry'){bridgePracticePage();$('content').focus({preventScroll:true});return;}
  if(act==='practice-retry'){practiceCenter(id);$('content').focus({preventScroll:true});return;}
  if(act==='algebra-retry'){if(['A','B'].includes(id))algebraPage(id);$('content').focus({preventScroll:true});return;}
  if(act==='algebra-speak'||act==='algebra-stop'){
    const group=button.closest('fieldset,section'),status=group?.querySelector('[data-algebra-audio-status]'),speech=window.speechSynthesis;
    if(!status)return;
    if(!speech||!window.SpeechSynthesisUtterance){status.textContent='Speech is unavailable. Read the text above.';return;}
    const generation=++algebraSpeechGeneration;speech.cancel();
    box.querySelectorAll('[data-algebra-audio-status]').forEach(el=>el.textContent='');
    if(act==='algebra-stop'){status.textContent='Narration stopped.';return;}
    const voice=speech.getVoices().find(v=>v.localService&&/^en(?:$|[-_])/i.test(v.lang));
    if(!voice){status.textContent='No local English voice is available. Read the text above.';return;}
    const words=Array.from(group.querySelectorAll('legend,label,p')).filter(e=>!e.closest('details')).map(e=>e.innerText).join('. ');
    const utterance=new SpeechSynthesisUtterance(words);utterance.voice=voice;utterance.lang=voice.lang;
    status.textContent='Narration requested. To stop, use Stop narration.';
    utterance.onend=()=>{if(generation===algebraSpeechGeneration)status.textContent='Narration finished.';};
    utterance.onerror=()=>{if(generation===algebraSpeechGeneration)status.textContent='Narration unavailable. Read the text above.';};
    speech.speak(utterance);return;
  }
  if(act==='print')return window.print();
  if(act==='restart'){requested='';return signin()}
  if(act==='reply'){$('reply').innerHTML='Replying to #'+Number(id)+' <input type="hidden" name="reply" value="'+Number(id)+'"> '+action('clear','Cancel');box.querySelector('textarea').focus();return}
  if(act==='clear'){$('reply').innerHTML='';return}
  if(act==='speak'){
    if(!window.speechSynthesis)return message('Read aloud is unavailable in this browser.');
    const speech=window.speechSynthesis;
    const stop=speech.speaking;speech.cancel();if(stop)return;
    const item=button.closest('details,fieldset');
    const words=Array.from(item.querySelectorAll('summary,legend,label,p')).slice(0,item.tagName==='FIELDSET'?5:3).map(e=>e.innerText);
    speech.speak(new SpeechSynthesisUtterance(words.join('. ')));return;
  }
  if(act.startsWith('admin/')&&!confirm(button.textContent+'?'))return;
  button.disabled=true;
  try{
    const body=act==='admin/beta'?{open:!me.beta}:act==='admin/active'?{student:id,active:state==='0'}:act==='rsvp'?{id:Number(id),join:state==='0'}:{id:Number(id)};
    await api(act,body);await session();await render();message('Change saved.');
  }catch(e){message(e.message)}finally{button.disabled=false}
});
box.addEventListener('submit',async event=>{
  event.preventDefault();
  const node=event.target,{kind,ref}=node.dataset, data=Object.fromEntries(new FormData(node)),[id,sub]=ref.split(':');
  if(kind==='bridge-transfer'||kind==='bridge-rubric')return bridgeSubmit(kind,data);
  if(kind==='career-work')return careerSubmit(sub,data);
  if(kind==='career-check')return careerCheck(data);
  if(kind==='career-rubric')return careerRubric(data);
  if(kind==='public-practice')return practiceResult(id,data);
  if(kind==='algebra-practice')return algebraResult(sub,data);
  if(kind==='algebra-capstone'){
    const ratings=Array.from({length:5},(_,i)=>typeof data['r'+i]==='string'&&/^[0-2]$/.test(data['r'+i])?Number(data['r'+i]):null);
    const result=scoreAlgebraCapstone(ratings);
    $('algebra-capstone-result').textContent=result?result.total+' of 10. '+(result.target?'Self-check target met.':'Review the rubric and revise; criteria 2 and 4 are required.'):'Choose a valid rating for each criterion.';
    return;
  }
  const button=node.querySelector('button:not([type=button])');if(button.disabled)return;
  button.disabled=true;
  try{
    if(kind==='student'||kind==='admin-login'){
      if(kind==='student'){
        data.consent=data.consent==='on';
        if(!requested){const result=await api('request',data);requested=data.email;signin();return message(result.message)}
        await api('verify',data);requested='';
      }else await api('admin-login',data);
      await session();if(!me)throw Error('Session unavailable. Check HTTPS and cookies.');
      return navigate(admin()?'admin':'directory');
    }
    if(kind==='admin/policy')data.policy=JSON.parse(data.policy);
    if(kind==='admin/extension')data.due=new Date(data.due).toISOString();
    if(kind==='diagnostic'){
      const d=await api(kind,{course:id,answers:Array.from({length:5},(_,i)=>Number(data['q'+i])),upto:Number(data.upto),evidence:data.evidence});
      view('<section><h2>'+d.score+'%</h2><p>'+(d.submitted?'Evidence sent for instructor review.':'Continue through the regular sequence.')+'</p>'+link('course/'+id,'Return to course')+'</section>');return;
    }
    if(kind==='grade'){
      const result=await api('grade',{course:id,answers:Array.from({length:5},(_,i)=>Number(data['q'+i]))});
      await session();
      view(header(result.preview?'Admin preview · unsaved':result.pass?'Course passed':'Review and retry',result.score+'% · '+result.correct+' of '+result.total)+
        result.review.map((x,i)=>'<section><b>'+(i+1)+' · '+(x.correct?'Correct':'Review')+' · '+esc(x.answer)+'</b><p>'+esc(x.why)+'</p></section>').join('')+link('course/'+id,'Return to course')+' '+link('directory','Course directory'));window.scrollTo(0,0);return;
    }
    if(['admin/review','admin/sandbox','admin/regrade','admin/placement'].includes(kind)){
      if(data.criterion0)data.notes=me.rubric.map((_,i)=>data['criterion'+i]);
      data.approve=data.approve==='on';
      data.id=Number(id);
      data.marks=me.rubric.map((_,i)=>data['mark'+i]===''?null:Number(data['mark'+i]));
    }
    if(kind==='submit'||kind==='remediate')Object.assign(data,{course:id,week:Number(sub),authorship:data.authorship==='on'});
    if(kind==='admin/event')data.starts=new Date(data.starts).toISOString();
    if(kind==='admin/respond'||kind==='admin/moderate')data.id=Number(id);
    if(kind==='posts'){data.room=id;data.kind=sub;if(data.reply)data.reply=Number(data.reply)}
    const response=await api(kind,data);
    if(kind==='admin/sandbox')return message('Sandbox · '+response.score+'% · '+(response.pass?'Pass':'Revise')+' · No grade saved.');
    if(kind!=='posts')await session();
    await render();message(kind==='submit'?'Submitted. Your next week opens after a passing review.':kind==='admin/review'?'Review recorded at '+response.score+'%.':'Saved.');
  }catch(e){message(e.message)}finally{button.disabled=false}
});
// The fragment is the campus route. Skip repeated navigation without changing that route
// or rerendering a learner's in-progress work. Keep the semantic link for no-script use.
document.querySelector('a.skip[href="#content"]').addEventListener('click',event=>{
  event.preventDefault();
  const main=$('content');
  main.focus({preventScroll:true});
  main.scrollIntoView({block:'start'});
});
window.addEventListener('hashchange',render);
window.addEventListener('pagehide',leaveBridge);
window.addEventListener('pagehide',leaveStudySmart);
window.addEventListener('pageshow',event=>{if(event.persisted){me=null;view('');session().then(render)}});
session().then(render);

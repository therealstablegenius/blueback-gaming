import { StripCanvas } from './ekg-kit-mount.js';
import {recordSkillEvent} from './blueback-sim-addon.js';
import { RHYTHMS, regularityNames, gradeStripFiveStep, generateStripSamples, stripTruth, LEAD_TARGETS, validate12LeadPlacement, recordMastery } from './ekg-kit.js';
import { readLocal, writeLocal, recordReview, buildInterleavedDeck, requeueVariant } from './ekg-gauntlet.js';
const $=id=>document.getElementById(id);
const isShown=id=>!$(id).hidden;
const spanText=(tag,msg)=>{const el=document.createElement(tag);el.textContent=msg;return el;};
const labels=Object.fromEntries(RHYTHMS.map(s=>[s.id,s.label]));
function detail(r,seconds,strip) {
  const truth=stripTruth(r,strip,seconds);
  return r.label+'. '+r.notes+' '+(r.hr?'In this '+seconds+' second strip the estimated ventricular rate is '+truth.hr+' bpm. ':'')+
    (r.prSec?'The PR interval is '+Math.round(r.prSec*1000)+' milliseconds. ':'')+
    (r.qrsSec?'The '+(r.rhythm==='pvc'?'underlying ':'')+'QRS duration is '+Math.round(r.qrsSec*1000)+' milliseconds. ':'')+
    'The square pulse marks one millivolt and two tenths of a second. Measure intervals from the start of one deflection to the start of the next.';
}
export function mountPractice(voice) {
  const learn=new StripCanvas($('lstrip'),$('lmeas'),$('lscale'),{toggle:$('lcal')});
  const quiz=new StripCanvas($('qstrip'),$('qmeas'),$('qscale'),{toggle:$('qcal')});
  let question,finished=false,seen=0,score=0,total=0,deck=[];
  for(const r of RHYTHMS) $('lsel').add(new Option(r.label,r.id));
  function teach() {
    const r=RHYTHMS.find(s=>s.id===$('lsel').value);
    learn.set(generateStripSamples(r));
    $('lname').textContent=r.label;$('lnotes').textContent=r.notes;
    $('lmeasures').textContent=[r.hr?r.hr+' bpm nominal':'No countable rate',regularityNames[r.regularity],
      r.prSec?'PR '+Math.round(r.prSec*1000)+' ms':'',r.qrsSec?'QRS '+Math.round(r.qrsSec*1000)+' ms':''].filter(Boolean).join(' · ');
    if(isShown('learn'))voice.say(detail(r,learn.seconds,learn.strip));
  }
  $('lsel').onchange=teach;
  const form=$('five');
  for(const [name,values] of Object.entries({regularity:regularityNames,pWavePresent:{yes:'Visible',no:'Absent or unclear'},
    prCategory:{normal:'Normal · 120–200 ms',prolonged:'Prolonged · over 200 ms',variable:'Variable or dissociated',na:'Not measurable'},
    qrsCategory:{narrow:'Narrow · under 120 ms',wide:'Wide · 120 ms or more',na:'No QRS'},rhythmId:labels})) {
    const select=form.elements[name];select.add(new Option('Choose…',''));
    for(const [v,label] of Object.entries(values))select.add(new Option(label,v));
  }
  const quizBank=RHYTHMS.map(r=>({...r,id:'strip_'+r.id}));
  const readIntro='Read the unknown strip. Measure rate and regularity, then assess P waves, PR and QRS. Choose a rhythm and grade once. Showing answers records an assisted attempt.';
  function next() {
    if(deck.length<4)deck.push(...buildInterleavedDeck(quizBank,{last:deck.at(-1)?.archetype}));
    question=deck.shift();finished=false;
    // Standard calibration for graded strips. Use a fresh noise realization, never change the answer.
    quiz.set(generateStripSamples({...question,gainScale:1,noiseMv:.009}));
    form.reset();for(const e of form.elements)e.disabled=false;
    $('qnum').textContent='Strip '+(++seen);$('qfeedback').textContent='';$('qnext').disabled=true;
    if(isShown('read')){voice.say(readIntro);$('qrate').focus({preventScroll:true});}
  }
  function submit(answersViewed){
    if(finished)return;finished=true;
    const guess=Object.fromEntries(new FormData(form));
    guess.pWavePresent=guess.pWavePresent?guess.pWavePresent==='yes':null;
    const truth=stripTruth(question,quiz.strip,quiz.seconds);
    const r=gradeStripFiveStep(truth,guess,{answersViewed});
    const passed=r.score===100;
    recordSkillEvent('ekg',{id:question.id,score:r.score,assisted:answersViewed,revealed:answersViewed,
      firstTryQualified:passed,requiresAll:true,meta:{track:'strip'},feedback:r.coaching,
      checks:Object.values(r.breakdown).map((ok,i)=>({name:['rate','regularity','P waves','PR interval','QRS width','rhythm'][i],earned:Number(ok),max:1}))});
    recordMastery(question.id,{passed,assisted:answersViewed});
    recordReview(question.id,question.archetype,answersViewed?2:passed?5:1);
    if(!passed)requeueVariant(deck,quizBank.find(s=>s.id===question.id));
    const log=readLocal('bb-ekg-log',[]);
    log.push({at:Date.now(),rhythm:question.rhythmId,right:!answersViewed&&r.rhythmOk,rateOk:r.breakdown.rateOk,assisted:answersViewed,score:r.score});
    writeLocal('bb-ekg-log',log.slice(-200));
    score+=r.score;total+=100;
    $('qtally').textContent='Practice '+score+' / '+total;
    for(const e of form.elements)e.disabled=e.id!=='qnext';
    const result=(answersViewed?'Assisted · 0/100. ':r.score+'/100. ')+(answersViewed?'':r.coaching+' ')+detail(question,quiz.seconds,quiz.strip);
    $('qfeedback').textContent=result;$('qfeedback').focus();voice.say(result);
  }
  form.onsubmit=e=>{e.preventDefault();submit(false);};$('qshow').onclick=()=>submit(true);$('qnext').onclick=next;
  for(const [id,plot] of [['lcal',learn],['qcal',quiz]]) $(id).addEventListener('click',()=>voice.say(plot.enabled?
    'Place the two markers on the tracing or use the arrow keys. Each key moves four milliseconds. Hold Shift to move one small box. Use the rate estimate only for an R to R interval.':'Calipers hidden.'));
  teach();next();
  return {open(id){
    if(id==='learn')teach();
    if(id==='read'){quiz.resize();voice.say(finished?$('qfeedback').textContent:readIntro);}
  }};
}

export function mountLeads(voice,focusLead) {
  const svg=$('torso'),tray=$('tray'),keys=Object.keys(LEAD_TARGETS),ns='http://www.w3.org/2000/svg';
  $('ribs').setAttribute('d',[14,19,24,30,38,46,54].map(y=>'M23 '+(y+3)+' Q34 '+(y-1)+' 47 '+y+' M53 '+y+' Q66 '+(y-1)+' 77 '+(y+3)).join(' '));
  let guided=false,points={},selected=null,ended=false,drag=null,x=50,y=50;
  const intro='A standard 12-lead ECG uses ten electrodes. The patient faces you, so their right is your left. The lower legs appear separately at the bottom. '+$('leadHint').textContent+' Check placement once to see coaching. Showing answers ends the attempt.';
  function marker(parent,id,pos,fill,answer=false){
    const group=document.createElementNS(ns,'g'),circle=document.createElementNS(ns,'circle'),label=document.createElementNS(ns,'text');
    group.setAttribute('transform','translate('+pos.x+' '+pos.y+')');
    for(const [key,val] of Object.entries({r:answer?3:2.9,fill,stroke:'#efffff','stroke-width':.32}))circle.setAttribute(key,val);
    for(const [key,val] of Object.entries({'font-size':2.7,'font-weight':800,y:1,fill:'#031322','text-anchor':'middle'}))label.setAttribute(key,val);
    label.textContent=id;group.append(circle,label);parent.append(group);
  }
  function draw(report) {
    $('placed').replaceChildren();
    for(const [id,pos] of Object.entries(points)){
      const status=report?.results[id].status;
      marker($('placed'),id,pos,({exact:'#6bf9be',halo:'#ffc765',incorrect:'#ff9696'})[status]||'#90d7ff');
    }
    for(const c of tray.children) {
      c.classList.toggle('placed',!!points[c.dataset.id]);
      c.setAttribute('aria-pressed',String(selected===c.dataset.id));
      c.disabled=ended;
    }
    $('lscore').textContent=Object.keys(points).length+' / 10 placed'+(guided?' · Assisted':'');
    $('lgrade').disabled=ended||!Object.keys(points).length;
    $('lshow').disabled=ended;
    $('cursor').setAttribute('visibility',selected?'visible':'hidden');
    $('cursor').setAttribute('transform','translate('+x+' '+y+')');
    $('lposition').textContent=selected?selected+' selected · '+Math.round(x)+' across, '+Math.round(y)+' down':'';
  }
  function choose(id,keyboard=false){
    if(ended)return;
    selected=id;x=points[id]?.x??50;y=points[id]?.y??50;
    draw();if(keyboard)svg.focus();
    voice.say(id+' selected. Move the marker and press Enter, or tap the patient. You can reposition this electrode before grading.');
  }
  function place(p){
    if(!p||!selected||ended)return;
    const id=selected;points[id]=p;selected=null;draw();
    voice.say(id+' placed. '+$('lscore').textContent+'.');
    if(document.activeElement===svg) (tray.querySelector('.chip:not(.placed)')||$('lgrade')).focus({preventScroll:true});
  }
  function coordinates(e){
    const matrix=svg.getScreenCTM();if(!matrix)return null;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    return p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100?{x:p.x,y:p.y}:null;
  }
  function cancel(){
    const d=drag;drag=null;d?.ghost?.remove();if(d?.chip.hasPointerCapture(d.pid))d.chip.releasePointerCapture(d.pid);
  }
  for(const id of keys){
    const b=spanText('button',id);b.className='chip';b.dataset.id=id;tray.append(b);
    b.onpointerdown=e=>{if(ended||drag||!e.isPrimary||e.button!==0)return;e.preventDefault();
      b.setPointerCapture(e.pointerId);drag={chip:b,pid:e.pointerId,x:e.clientX,y:e.clientY};};
    b.onpointermove=e=>{
      if(drag?.pid!==e.pointerId)return;
      if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4) {
        const g=b.cloneNode(true);g.classList.add('ghost');g.tabIndex=-1;g.setAttribute('aria-hidden','true');document.body.append(g);drag.ghost=g;
      }
      if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';}
    };
    b.onpointerup=e=>{
      if(drag?.pid!==e.pointerId)return;
      const moved=drag.ghost||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4;
      cancel();if(!moved){choose(id);return;}
      const p=coordinates(e);
      if(p && svg.contains(document.elementFromPoint(e.clientX,e.clientY))){selected=id;place(p);}
    };
    b.onlostpointercapture=b.onpointercancel=e=>{if(drag?.pid===e.pointerId)cancel();};
    b.onclick=e=>{if(e.detail===0)choose(id,true);};
  }
  window.addEventListener('blur',cancel);
  svg.onclick=e=>{if(!drag)place(coordinates(e));};
  svg.onkeydown=e=>{
    if(!selected)return;
    const step=e.shiftKey?5:1;
    if(e.key==='Escape')selected=null;
    else if(['Enter',' '].includes(e.key))place({x,y});
    else if(e.key==='ArrowLeft')x-=step;
    else if(e.key==='ArrowRight')x+=step;
    else if(e.key==='ArrowUp')y-=step;
    else if(e.key==='ArrowDown')y+=step;
    else return;
    e.preventDefault();x=Math.max(0,Math.min(100,x));y=Math.max(0,Math.min(100,y));draw();
  };
  function finish(assisted){
    if(ended)return;ended=true;cancel();selected=null;
    const report=validate12LeadPlacement(points,assisted);
    recordSkillEvent('ekg',{id:'leads_12',score:report.percent,assisted,revealed:assisted,firstTryQualified:report.percent===100,
      requiresAll:true,checks:Object.entries(report.results).map(([name,r])=>({name,earned:r.points,max:100})),
      meta:{track:'placement'},feedback:report.swapWarnings.join(' ')});
    recordMastery('leads_12',{passed:report.percent===100,assisted});
    draw(report);
    if(assisted) {
      $('placed').replaceChildren();
      for(const id of keys)marker($('targets'),id,LEAD_TARGETS[id],'#ffc765',true);
    }
    const title=(assisted?'Assisted practice · ':'')+report.score+' / 1000 · '+report.percent+'%';
    $('lscore').textContent=title;const fb=$('lfeedback');fb.replaceChildren(spanText('strong',title));
    for(const msg of report.swapWarnings)fb.append(spanText('p',msg));
    const lines=[];
    for(const [id,item] of Object.entries(report.results)){
      const line=assisted?id+' — '+LEAD_TARGETS[id].label+'.':item.msg;
      const p=spanText('p',line);if(!assisted)p.dataset.status=item.status;fb.append(p);lines.push(line);
    }
    fb.focus();voice.say([title,...report.swapWarnings,...lines].join(' '));
  }
  function reset(){cancel();guided=false;points={};selected=null;ended=false;x=y=50;$('targets').replaceChildren();$('lfeedback').replaceChildren();draw();}
  $('lreset').onclick=()=>{reset();voice.say('New attempt. '+intro);};
  $('lshow').onclick=()=>finish(true);$('lgrade').onclick=()=>finish(guided);reset();
  if(keys.includes(focusLead))choose(focusLead);
  return {cancel,guide(){if(!ended&&Object.keys(points).length){guided=true;draw();}},open:()=>voice.say(ended?$('lfeedback').innerText:(guided?'Assisted attempt. ':'')+intro+(focusLead?' Focus area '+focusLead+'.':''))};
}

import {createSimulation,question,task,answer,next,moveProbe,selectTool,applyTool,tickSimulation,setPaused,snapshot} from './SurgicalSimulation.js';
import {SurgicalView} from './SurgicalView.js';
const $=id=>document.getElementById(id);
export class SurgicalPanel {
 constructor({onExit,onSound,onNarration}){
  this.dialog=$('surgicalDialog');this.onExit=onExit;this.onSound=onSound;this.onNarration=onNarration;this.state=null;this.view=null;this.lastAnnounced='';this.lastStatus='';this.dirty=true;
  $('simNext').onclick=()=>{if(next(this.state)){this.dirty=true;this.render();}};
  $('simApply').onclick=()=>{const ok=applyTool(this.state);this.onSound?.(ok);this.dirty=true;this.render();};
  $('simPause').onclick=()=>{setPaused(this.state,!this.state.paused);if(this.state.paused){try{window.speechSynthesis?.cancel();}catch{}this.lastAnnounced='';}this.render();};
  $('simClose').onclick=()=>this.finish(this.state.status==='complete'?'complete':'abort');
  for(const b of this.dialog.querySelectorAll('[data-sim-move]'))b.onclick=()=>{const [x,z]=b.dataset.simMove.split(',').map(Number);moveProbe(this.state,x,z);this.render();};
  for(const b of this.dialog.querySelectorAll('[data-sim-tool]'))b.onclick=()=>{selectTool(this.state,b.dataset.simTool);this.render();};
  this.dialog.querySelectorAll('[data-sim-answer]').forEach(b=>b.onclick=()=>{if(answer(this.state,Number(b.dataset.simAnswer))){this.onSound?.(this.state.feedback==='correct');this.dirty=true;this.render();}});
  this.dialog.addEventListener('cancel',e=>{e.preventDefault();setPaused(this.state,!this.state.paused);this.render();});
  this.dialog.addEventListener('keydown',e=>{if(!this.state||e.target.tagName==='INPUT')return;if(this.state.mode==='lab'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];moveProbe(this.state,...m);this.render();}if(this.state.mode==='story'&&/^[1-4]$/.test(e.key)){e.preventDefault();this.dialog.querySelector('[data-sim-answer="'+(Number(e.key)-1)+'"]').click();}});
  window.addEventListener('blur',()=>this.suspend());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.suspend();});
 }
 get active(){return !!this.state;}
 suspend(){if(this.active){setPaused(this.state,true);try{window.speechSynthesis?.cancel();}catch{}this.lastAnnounced='';this.render();}}
 open(mode){if(this.active)return;this.state=createSimulation(mode);this.lastAnnounced='';this.lastStatus='';this.dirty=true;this.dialog.showModal();
  try{this.view=new SurgicalView($('simView'));$('simViewFallback').hidden=true;}catch{this.view=null;$('simViewFallback').hidden=false;}
  this.render();$('simPause').focus();
 }
 tick(dt){if(!this.active)return;const before=this.state.status;tickSimulation(this.state,dt);if(before!==this.state.status){this.dirty=true;this.render();}else this.meters();if(!this.state.paused)this.view?.draw(this.state,this.state.mode==='lab'?task(this.state):null);}
 finish(result){
  if(!this.active)return;const s=snapshot(this.state);this.state=null;this.dialog.close();this.view?.dispose();this.view=null;this.onExit?.(result,s);
 }
 meters(){const s=this.state;if(!s)return;$('simTimer').textContent=s.mode==='story'?Math.ceil(s.remaining)+' s':'Practice';$('simDanger').textContent=s.mode==='story'?s.pressure+'%':s.wrong+' corrections';$('simDangerBar').style.width=s.mode==='story'?s.pressure+'%':Math.min(100,s.wrong*15)+'%';$('simCorrect').textContent=s.correct+'/'+(s.mode==='story'?6:4);}
 speak(t){if(t&&t!==this.lastAnnounced){this.lastAnnounced=t;this.onNarration?.(t);}}
 render(){const s=this.state;if(!s)return;const story=s.mode==='story',active=s.status==='active',controlsDisabled=!active||s.paused;
  $('simHeading').textContent=story?'The Choker’s examination':'Surgical precision lab';
  $('simMode').textContent=story?'CHAPTER 09 / TANYA':'PRACTICE / SYNTHETIC PHANTOM';
  $('simIntro').textContent=story?'Tanya is restrained. Answer six anatomy questions; four correct answers disable the machine. Three mistakes or expired time end the escape.':'Practice virtual instrument alignment on a nonliving phantom. No real surgical technique or clinical guidance.';
  $('simCountLabel').textContent=story?'Correct answers':'Training checks';$('simDangerLabel').textContent=story?'Machine threat':'Corrections';
  $('simQuiz').hidden=!story;$('simLab').hidden=story;$('simPause').disabled=!active;$('simPause').textContent=s.paused?'Resume':'Pause';$('simClose').textContent=s.status==='complete'?(story?'Release Tanya':'Finish practice'):s.status==='failed'?'Retry chapter':story?'Abort / retry':'Exit practice';
  $('simStatus').textContent=s.paused?'Paused — timer stopped.':s.status==='complete'?(story?'Machine disabled. Tanya is free. Find Marcus and get out.':'Training completed. All four checks accepted.'):s.status==='failed'?'The room goes dark. Tanya’s escape has failed. The chapter can be restarted.':story?'Question '+(s.phase+1)+' of 6':'Station '+(s.phase+1)+' of 4';
  $('simStatus').classList.toggle('danger',s.status==='failed');$('simScreen').classList.toggle('sim-failed',s.status==='failed');
  if(story){const q=question(s);
   $('simQuestion').textContent=active&&q?q.q: s.status==='complete'?'The restraints unlock.':'Escape failed.';
   const buttons=[...this.dialog.querySelectorAll('[data-sim-answer]')];buttons.forEach((b,i)=>{b.textContent=q?String(i+1)+'. '+q.options[i]:'';b.disabled=controlsDisabled||!!s.feedback;b.hidden=!active;});
   $('simExplanation').textContent=s.feedback?(s.feedback==='correct'?'Correct — machine interrupted. ':'Incorrect — the machine advances. ')+s.explanation:'';
   $('simNext').hidden=!active||!s.feedback;$('simNext').disabled=controlsDisabled;$('simNext').textContent=s.wrong>=3?'Continue':s.phase===5?'Finish examination':'Next question';
   if(active&&!s.paused)this.speak(s.feedback?$('simExplanation').textContent:q?.q+' '+q?.options.map((v,i)=>(i+1)+'. '+v).join('. '));
  }else{const p=task(s);$('simTask').textContent=p?p.label+': '+p.info:'All stations complete.';
   $('simTarget').textContent=p?'Required: '+p.tool+' · target row '+(p.z+2)+', column '+(p.x+2):'Verified';
   $('simPosition').textContent='Probe: row '+(s.z+2)+', column '+(s.x+2);
   this.dialog.querySelectorAll('[data-sim-tool]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.simTool===s.tool));b.disabled=controlsDisabled;});
   this.dialog.querySelectorAll('[data-sim-move]').forEach(b=>b.disabled=controlsDisabled);$('simApply').disabled=controlsDisabled;$('simLabFeedback').textContent=s.feedback;
  }
  if(!active)this.speak($('simStatus').textContent);this.meters();this.view?.draw(s,story?null:task(s));
 }
 diagnostics(){return this.state?snapshot(this.state):null;}
}

// Blueback SimKit v1 — shared learning infrastructure, not a certification engine.
export const CONFIG=Object.freeze({fixedDt:1/60,maxFrame:.2,maxEvents:5000,units:'SI',cameras:['overview','chase','cockpit','tower']});
export class EventBus{
 constructor(){this.listeners=new Map()}
 on(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);return()=>this.listeners.get(type)?.delete(fn)}
 emit(type,detail={}){for(const fn of [...(this.listeners.get(type)||[])])fn(detail);for(const fn of [...(this.listeners.get('*')||[])])fn({type,detail})}
}
export class RigRegistry{
 constructor(){this.modules=new Map()}
 register(id,manifest){if(this.modules.has(id)||!id||typeof manifest.stations!=='function'||typeof manifest.build!=='function')throw Error('Invalid or duplicate rig module');this.modules.set(id,Object.freeze({...manifest,id}));return this}
 get(id){const m=this.modules.get(id);if(!m)throw Error('Rig not registered: '+id);return m}
 list(){return [...this.modules.keys()]}
}
export class ScenarioEngine{
 constructor(steps,bus=new EventBus(),{answers={}}={}){if(!steps.length||new Set(steps.map(s=>s.id)).size!==steps.length)throw Error('Distinct steps required');this.steps=steps;this.bus=bus;this.answers=answers;this.index=0}
 focus(index){this.index=Math.max(0,Math.min(this.steps.length-1,index));const step=this.steps[this.index];this.bus.emit('step',{id:step.id,index:this.index});return step}
 submit(choice,{observed=true}={}){const step=this.steps[this.index];if(!observed||!Number.isInteger(choice)||choice<0||choice>=step.choices.length)return false;this.answers[step.id]=choice;const correct=choice===step.answer;this.bus.emit('decision',{id:step.id,correct,choice,simulatedFault:step.fault===true});return correct}
 get score(){return this.steps.filter(s=>this.answers[s.id]===s.answer).length}
 get complete(){return this.score===this.steps.length}
}
export class Telemetry{
 constructor(bus,{now=()=>Date.now(),limit=CONFIG.maxEvents}={}){this.now=now;this.limit=limit;this.events=[];this.dropped=0;this.start=now();this.last=null;this.dwell={};this.unsubscribe=bus.on('*',({type,detail})=>this.record(type,detail))}
 closeDwell(){if(this.last){this.dwell[this.last.id]=(this.dwell[this.last.id]||0)+Math.max(0,this.now()-this.last.t);this.last=null}}
 record(type,detail={}){if(type==='step'){this.closeDwell();this.last={id:String(detail.id),t:this.now()}}if(this.events.length<this.limit)this.events.push({ms:Math.max(0,this.now()-this.start),type,detail});else this.dropped++}
 snapshot(meta={}){const dwell={...this.dwell};if(this.last)dwell[this.last.id]=(dwell[this.last.id]||0)+Math.max(0,this.now()-this.last.t);return {schema:'blueback-simkit-1',educationalOnly:true,meta,dwellMs:dwell,events:[...this.events],dropped:this.dropped}}
 json(meta){return JSON.stringify(this.snapshot(meta),null,2)}
 csv(meta){const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';return ['elapsed_ms,event,detail',...this.snapshot(meta).events.map(e=>[e.ms,esc(e.type),esc(JSON.stringify(e.detail))].join(','))].join('\r\n')}
 dispose(){this.closeDwell();this.unsubscribe()}
}
export function fixedStepper(step,{dt=CONFIG.fixedDt,maxFrame=CONFIG.maxFrame}={}){let acc=0;return (elapsed)=>{acc+=Math.min(maxFrame,Math.max(0,Number.isFinite(elapsed)?elapsed:0));let n=0;while(acc+1e-9>=dt){step(dt);acc-=dt;n++;}return n}}
export class AudioEngine{
 constructor(){this.voice=true;this.enabled=true;this.ctx=null}
 stop(){try{globalThis.speechSynthesis?.cancel()}catch{}}
 speak(text,handlers={}){this.stop();if(!this.voice||!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance)return false;try{const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.92;Object.assign(u,handlers);speechSynthesis.speak(u);return true}catch{return false}}
 async beep(freq=520,dur=.08){if(!this.enabled)return;try{const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;this.ctx??=new C();if(this.ctx.state==='suspended')await this.ctx.resume();const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+dur);}catch{}}
}
export function downloadLog(text,format,filename='blueback-training-log'){const url=URL.createObjectURL(new Blob([text],{type:format==='csv'?'text/csv':'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename+'.'+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}

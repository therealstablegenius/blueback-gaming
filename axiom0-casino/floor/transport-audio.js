// Original procedural transport ambience. Never presented as a real microphone or ATC radio.
// One opt-in Web Audio context; spatial sources follow the visual models. No microphone permission.
export class TransportAudio {
 constructor({onStatus=()=>{},contextFactory=()=>new (window.AudioContext||window.webkitAudioContext)()}={}){
  this.onStatus=onStatus;this.contextFactory=contextFactory;this.ctx=null;this.master=null;this.voices=new Map();this.enabled=false;this.noise=null;this.seq=0;
 }
 async toggle(){
  const generation=++this.seq;
  if(this.enabled){this.enabled=false;this.stopAll();this.master?.gain.setValueAtTime(0,this.ctx.currentTime);this.onStatus('Transport sound off');return false;}
  try{
   if(!this.ctx){
    this.ctx=this.contextFactory();this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);
    this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate*2,this.ctx.sampleRate);const data=this.noise.getChannelData(0);
    let x=1234567,last=0;for(let i=0;i<data.length;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;last=(last*.84+(x/4294967296*2-1)*.16);data[i]=last;}
   }
   await this.ctx.resume();if(generation!==this.seq)return this.enabled;
   this.enabled=this.ctx.state==='running';this.master.gain.setValueAtTime(this.enabled?.22:0,this.ctx.currentTime);
   this.onStatus(this.enabled?'Transport sound on · simulated':'Tap again to enable transport sound');return this.enabled;
  }catch{this.enabled=false;this.onStatus('Transport audio unavailable');return false;}
 }
 create(id,kind){
  const c=this.ctx,rail=kind==='streetcar',osc=c.createOscillator(),noise=c.createBufferSource(),filter=c.createBiquadFilter(),tone=c.createGain(),gain=c.createGain(),pan=c.createPanner();
  osc.type='triangle';osc.frequency.value=rail?72:48;noise.buffer=this.noise;noise.loop=true;filter.type='lowpass';filter.frequency.value=rail?510:270;
  tone.gain.value=rail?.11:.19;gain.gain.value=0;pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=rail?14:45;pan.maxDistance=rail?150:900;pan.rolloffFactor=1.6;
  osc.connect(tone);tone.connect(gain);noise.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(this.master);
  osc.start();noise.start();const voice={id,kind,osc,noise,filter,tone,gain,pan};this.voices.set(id,voice);return voice;
 }
 remove(id){const v=this.voices.get(id);if(!v)return;try{v.osc.stop();v.noise.stop();}catch{}for(const n of [v.osc,v.noise,v.filter,v.tone,v.gain,v.pan])n.disconnect();this.voices.delete(id);}
 stopAll(){for(const id of this.voices.keys())this.remove(id);}
 update(camera,air,rail){
  if(!this.enabled||this.ctx?.state!=='running')return;
  const c=this.ctx,now=c.currentTime,p=camera.position,l=c.listener;
  if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;}else l.setPosition(p.x,p.y,p.z);
  // Camera matrix gives the listener forward and up directions (Three.js camera looks down -Z).
  const e=camera.matrixWorld.elements;if(l.forwardX){l.forwardX.value=-e[8];l.forwardY.value=-e[9];l.forwardZ.value=-e[10];l.upX.value=e[4];l.upY.value=e[5];l.upZ.value=e[6];}else l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6]);
  const candidates=[];
  for(const [kind,layer] of [['aircraft',air],['streetcar',rail]]){
   if(!layer.group.visible)continue;
   for(const [id,m] of layer.models){const q=m.object.position,d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);
   // Reject malformed speed before constructing a voice or calling finite-only Web Audio params.
   // Null/absent speed retains the existing idle sound; valid speeds retain the existing clamp.
   const speed=m.speed??0;
   if(Number.isFinite(speed)&&d<(kind==='streetcar'?150:900))candidates.push({id:kind+':'+id,kind,q,d,speed});}
  }
  candidates.sort((a,b)=>a.d-b.d);const seen=new Set();
  for(const a of candidates.slice(0,8)){seen.add(a.id);const v=this.voices.get(a.id)||this.create(a.id,a.kind),p=v.pan;
   if(p.positionX){p.positionX.value=a.q.x;p.positionY.value=a.q.y;p.positionZ.value=a.q.z;}else p.setPosition(a.q.x,a.q.y,a.q.z);
   const rail=a.kind==='streetcar',speed=Math.min(120,Math.max(0,a.speed));
   v.osc.frequency.setTargetAtTime((rail?65:43)+speed*(rail?1.7:.8),now,.13);
   v.filter.frequency.setTargetAtTime((rail?350:240)+speed*5,now,.13);
   v.gain.gain.setTargetAtTime(rail?(speed>0?.22:.055):.18,now,.2);
  }
  for(const id of this.voices.keys())if(!seen.has(id))this.remove(id);
 }
}

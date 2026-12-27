export class GameAudio {
 constructor(){this.enabled=true;this.ctx=null;this.voice=new Audio();this.voice.volume=.92;this.narration=true;this.master=null;this.unlocked=false;}
 async unlock(){
  if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;if(C){this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=this.enabled?.34:0;this.master.connect(this.ctx.destination);
   const b=this.ctx.createBuffer(1,this.ctx.sampleRate*3,this.ctx.sampleRate);let v=0;const a=b.getChannelData(0);for(let i=0;i<a.length;i++){v=(v+.035*(Math.random()*2-1))*.985;a[i]=v*1.6;}
   this.noise=this.ctx.createBufferSource();this.noise.buffer=b;this.noise.loop=true;const f=this.ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=150;this.ambient=this.ctx.createGain();this.ambient.gain.value=.42;this.noise.connect(f).connect(this.ambient).connect(this.master);this.noise.start();}}
  try{await this.ctx?.resume();}catch{}this.unlocked=true;
 }
 playVoice(n){this.voice.pause();if(!this.enabled||!this.narration||!this.unlocked)return;this.voice.src="./assets/voice/"+n+".mp3";this.voice.play().catch(()=>{});}
 stopVoice(){this.voice.pause();}
 setMuted(m){this.enabled=!m;if(this.master)this.master.gain.value=m?0:.34;this.voice.muted=m;}
 setNarration(b){this.narration=b;if(!b)this.stopVoice();}
 pause(b){if(this.master)this.master.gain.value=b||!this.enabled?0:.34;if(b)this.voice.pause();}
 effect(kind,intensity=1){if(!this.ctx||this.ctx.state!=="running")return;const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=kind==="step"?"triangle":"sine";const f={step:68,collect:420,door:95,hit:47,jump:115,heartbeat:42}[kind]||100;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(25,f*.52),t+.18);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime((kind==="step"?.065:.21)*intensity,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.23);o.connect(g).connect(this.master);o.start(t);o.stop(t+.24);}
}

// Local device effects and optional user-triggered text-to-speech accessibility.
// No remote microphone, voice capture, recording, cross-game audio bus or autoplay.
export class NightAudio {
 constructor(){this.enabled=true;this.ctx=null;this.master=null;this.stepAt=0;this.speech=globalThis.speechSynthesis||null;this.ambience=null}
 async unlock(){
  if(!this.enabled)return;
  try{if(!this.ctx){const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return;this.ctx=new Context();this.master=this.ctx.createGain();this.master.gain.value=.20;this.master.connect(this.ctx.destination)}if(this.ctx.state==='suspended')await this.ctx.resume()}catch{}
 }
 setEnabled(on){this.enabled=on;if(!on)this.speech?.cancel();if(this.master)this.master.gain.value=on?.20:0;if(!on)this.ambience?.pause()}
 setAmbience(url){if(!url)return;this.ambience=new Audio(url);this.ambience.loop=true;this.ambience.volume=.21;this.ambience.preload='auto';if(this.enabled)this.ambience.play().catch(()=>{})}
 quiet(){this.ambience?.pause();this.speech?.cancel()}
 resume(){if(this.enabled)this.ambience?.play().catch(()=>{})}
 read(text){if(!this.enabled||!this.speech||!text||!globalThis.SpeechSynthesisUtterance)return false;try{this.speech.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.89;u.pitch=.83;this.speech.speak(u);return true}catch{return false}}
 cue(type){
  if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;const c=this.ctx,now=c.currentTime,defs={step:[95,50,.08,.13],fire:[180,35,.12,.45],hit:[470,160,.12,.25],collect:[660,880,.28,.22],gate:[420,650,.3,.22],jump:[100,70,.14,.15],damage:[65,31,.23,.35],complete:[520,780,.45,.22],vehicle:[95,130,.35,.22]};
  const p=defs[type];if(!p)return;const o=c.createOscillator(),g=c.createGain();o.type=type==='fire'||type==='damage'?'triangle':'sine';o.frequency.setValueAtTime(p[0],now);o.frequency.exponentialRampToValueAtTime(p[1],now+p[2]);g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime(p[3],now+.006);g.gain.exponentialRampToValueAtTime(.001,now+p[2]);o.connect(g);g.connect(this.master);o.start(now);o.stop(now+p[2]+.02);o.onended=()=>{o.disconnect();g.disconnect()};
 }
}

/** Adaptive six-region mix over the original ninety-second cinematic soundscape.
 * All sources use real audio buffers; character dialogue and action Foley are separate.
 * Crossfade is applied at segment seams and changes. No camera cue speech. */
export const soundRegions=[
 {name:'Westport — Winter Drizzle',begin:0,end:15,gain:2.5},
 {name:'The Cave Mouth',begin:15,end:30,gain:1.35},
 {name:'Chamber of Sins',begin:30,end:45,gain:1},
 {name:'The Three Seals',begin:45,end:60,gain:1.6},
 {name:'Fight for Your Soul',begin:60,end:75,gain:1.15},
 {name:'Dawn',begin:75,end:90,gain:2.2}
];
export function sceneSoundRegion(s){
 if(!s)return 0;
 if(s.mode==='boss'||s.mode==='fight'||s.mode==='survive')return 4;
 if(['street','road','sedan','bluff','shack'].includes(s.world))return 0;
 if(['caveasset','tunnel','lake','sewer','flood'].includes(s.world))return 1;
 if(['gate','cathedral','vault','altar','mirror'].includes(s.world))return 3;
 return 2;
}
export class HollerSoundscape{
 constructor(ctx,output=ctx.destination){this.ctx=ctx;this.master=ctx.createGain();this.master.gain.value=.56;this.master.connect(output);this.buffer=null;this.region=0;this.timer=null;this.nodes=new Set();this.generation=0;this.ready=false;this.enabled=true}
 async load(){try{const response=await fetch(new URL('./soundscape.mp3',import.meta.url));if(!response.ok)throw Error('Soundscape HTTP '+response.status);this.buffer=await this.ctx.decodeAudioData(await response.arrayBuffer());this.ready=!!this.buffer;if(this.ready)this.play(this.region,true);return this.ready}catch(e){console.warn('Holler soundscape could not decode:',e.message);return false}}
 setEnabled(on){this.enabled=on;this.master.gain.setTargetAtTime(on?.56:0,this.ctx.currentTime,.12)}
 play(region,force=false){if(!force&&this.region===region&&this.timer)return;this.region=region;if(!this.buffer)return;const now=this.ctx.currentTime;this.generation++;let generation=this.generation;clearTimeout(this.timer);for(const node of this.nodes){try{node.gain.gain.cancelScheduledValues(now);node.gain.gain.setTargetAtTime(0,now,.14);node.src.stop(now+.65)}catch{}}this.nodes.clear();this.queue(region,generation,now+.045)}
 queue(index,generation,at){if(generation!==this.generation||!this.buffer)return;const r=soundRegions[index],dur=Math.min(r.end,this.buffer.duration)-r.begin;if(dur<=0)return;const fade=Math.min(1.25,dur*.2),c=this.ctx,src=c.createBufferSource(),gain=c.createGain();src.buffer=this.buffer;src.connect(gain).connect(this.master);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(r.gain,at+fade);gain.gain.setValueAtTime(r.gain,at+dur-fade);gain.gain.linearRampToValueAtTime(0,at+dur);src.start(at,r.begin,dur);const node={src,gain};this.nodes.add(node);src.onended=()=>{this.nodes.delete(node);src.disconnect();gain.disconnect()};this.timer=setTimeout(()=>this.queue(index,generation,Math.max(c.currentTime+.025,at+dur-fade)),Math.max(20,(at+dur-fade-c.currentTime-.12)*1000))}
}

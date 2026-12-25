// Audio processing only: no oscillators, generated music, network sources, or auto-start.
export const EQ_FREQUENCIES=Object.freeze([31,62,125,250,500,1000,2000,4000,8000,16000]);
export const clamp=(v,min,max,fallback=min)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
export function mixLevels(position,cue='mix'){
 const p=clamp(position,0,100,50)/100;
 if(cue==='a')return [1,0];if(cue==='b')return [0,1];
 return [Math.cos(p*Math.PI/2),Math.sin(p*Math.PI/2)];
}
export function volumeGain(percent){return clamp(percent,0,100,70)/100;}
export function meterFromSamples(samples){
 if(!samples.length)return {peak:0,rms:0};
 let peak=0,sum=0;for(const x of samples){if(!Number.isFinite(x))continue;peak=Math.max(peak,Math.abs(x));sum+=x*x;}
 return {peak:clamp(peak,0,1),rms:clamp(Math.sqrt(sum/samples.length),0,1)};
}
export function bandGain(db){return clamp(db,-12,12,0);}
export function createSignalGraph(ctx,elements){
 const channels=elements.map(element=>{
  const input=ctx.createMediaElementSource(element),gain=ctx.createGain();
  input.connect(gain);return {input,gain};
 });
 const mix=ctx.createGain();channels.forEach(channel=>channel.gain.connect(mix));
 const bands=EQ_FREQUENCIES.map((frequency,i)=>{
  const filter=ctx.createBiquadFilter();filter.type=i===0?'lowshelf':i===EQ_FREQUENCIES.length-1?'highshelf':'peaking';
  filter.frequency.value=Math.min(frequency,ctx.sampleRate/2-1);filter.Q.value=1.1;filter.gain.value=0;return filter;
 });
 let previous=mix;for(const filter of bands){previous.connect(filter);previous=filter;}
 const balance=ctx.createStereoPanner?.()||null;if(balance){previous.connect(balance);previous=balance;}
 const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-5;limiter.knee.value=8;limiter.ratio.value=12;limiter.attack.value=.004;limiter.release.value=.18;
 const master=ctx.createGain(),analyser=ctx.createAnalyser();analyser.fftSize=1024;
 previous.connect(limiter);limiter.connect(master);master.connect(analyser);analyser.connect(ctx.destination);
 return {channels,bands,balance,master,analyser,limiter};
}

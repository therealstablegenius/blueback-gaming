import {EQ_FREQUENCIES,mixLevels,volumeGain,bandGain,clamp,meterFromSamples,createSignalGraph} from './radio-mixer-core.js';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const decks=['a','b'].map(key=>({key,file:$('deck-'+key+'-file'),media:$('deck-'+key+'-audio'),name:$('deck-'+key+'-name'),clear:$('deck-'+key+'-clear'),url:null}));
let ctx=null,graph=null,raf=0,sampleData=null,frequencyData=null,cue='mix',skin='original';
const limits={maxBytes:200*1024*1024};
const status=$('mixer-status');
function say(message){status.textContent=message;}
function setOutput(){
 const [a,b]=mixLevels($('crossfader').value,cue),v=volumeGain($('master-volume').value);
 if(graph){
  graph.channels[0].gain.value=a;
  graph.channels[1].gain.value=b;
  graph.master.gain.value=v;
  if(graph.balance)graph.balance.pan.value=clamp($('stereo-balance').value,-100,100,0)/100;
 }else{decks[0].media.volume=a*v;decks[1].media.volume=b*v;}
 $('crossfader-value').textContent=cue==='mix'?$('crossfader').value+'% toward B':'Cue '+cue.toUpperCase()+' (main output)';
 $('volume-value').textContent=$('master-volume').value+'%';
 $('balance-value').textContent=$('stereo-balance').value;
}
function setEqEnabled(enabled){for(const slider of $('eq-bands').querySelectorAll('input'))slider.disabled=!enabled;$('stereo-balance').disabled=!enabled||!graph?.balance;$('eq-reset').disabled=!enabled;}
function renderEQ(){
 const container=$('eq-bands');
 for(const [i,hz] of EQ_FREQUENCIES.entries()){
  const col=el('div');col.className='eq-band';const label=el('label',hz>=1000?hz/1000+'k':String(hz));label.htmlFor='eq-'+i;
  const input=el('input');Object.assign(input,{id:'eq-'+i,type:'range',min:'-12',max:'12',step:'1',value:'0',disabled:true});
  input.setAttribute('aria-label',hz+' Hz gain in decibels');
  const value=el('output','0 dB');value.htmlFor=input.id;
  input.addEventListener('input',()=>{const gain=bandGain(input.value);if(graph)graph.bands[i].gain.value=gain;value.textContent=gain+' dB';});
  col.append(label,input,value);container.append(col);
 }
}
renderEQ();setEqEnabled(false);setOutput();
$('eq-reset').addEventListener('click',()=>{EQ_FREQUENCIES.forEach((_,i)=>{const input=$('eq-'+i);input.value='0';input.dispatchEvent(new Event('input'));});$('stereo-balance').value='0';setOutput();});
for(const id of ['crossfader','master-volume','stereo-balance'])$(id).addEventListener('input',setOutput);
$('cue-select').addEventListener('change',()=>{cue=$('cue-select').value;setOutput();});
const spectrum=$('real-spectrum'),bars=[];
for(let i=0;i<24;i++){const bar=el('meter');bar.min=0;bar.max=1;bar.value=0;bar.setAttribute('aria-hidden','true');bars.push(bar);spectrum.append(bar);}
function resetMeters(){
 $('peak-meter').value=0;$('rms-meter').value=0;$('meter-label').textContent='Signal: silent';bars.forEach(bar=>bar.value=0);
}
let lastFrame=0;
function meterLoop(now){
 raf=0;if(!graph||ctx.state!=='running'||document.hidden)return;
 if(now-lastFrame<66){raf=requestAnimationFrame(meterLoop);return;}
 lastFrame=now;
 graph.analyser.getFloatTimeDomainData(sampleData);graph.analyser.getByteFrequencyData(frequencyData);
 const {rms,peak}=meterFromSamples(sampleData);
 $('peak-meter').value=peak;$('rms-meter').value=rms;
 $('meter-label').textContent='Peak '+(peak*100).toFixed(0)+'% · RMS '+(rms*100).toFixed(0)+'%';
 bars.forEach((bar,i)=>{const lo=Math.floor(i*frequencyData.length/bars.length),hi=Math.floor((i+1)*frequencyData.length/bars.length);let max=0;for(let j=lo;j<hi;j++)max=Math.max(max,frequencyData[j]);bar.value=max/255;});
 raf=requestAnimationFrame(meterLoop);
}
function syncMeter(){if(raf){cancelAnimationFrame(raf);raf=0;}if(graph&&ctx.state==='running'&&!document.hidden)raf=requestAnimationFrame(meterLoop);else resetMeters();}
$('enable-mixer').addEventListener('click',async()=>{
 if(ctx){try{await ctx.resume();say(ctx.state==='running'?'Audio engine active. Use either deck’s play control.':'Audio engine suspended. Tap again.');syncMeter();}catch{say('Audio engine could not resume. Try again.');}return;}
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!Audio){say('Advanced audio controls are unavailable in this browser. Native deck controls remain available.');return;}
 try{
  ctx=new Audio();const resumed=ctx.resume();resumed.catch(()=>{});graph=createSignalGraph(ctx,decks.map(d=>d.media));sampleData=new Float32Array(graph.analyser.fftSize);frequencyData=new Uint8Array(graph.analyser.frequencyBinCount);
  // Native volume is handled by the mixer graph after activation.
  decks.forEach(d=>d.media.volume=1);
  ctx.addEventListener('statechange',()=>{syncMeter();$('enable-mixer').textContent=ctx.state==='running'?'Audio engine on':'Resume audio engine';});
  await resumed;setEqEnabled(true);setOutput();syncMeter();say(ctx.state==='running'?'Audio engine active. Local audio only.':'Tap Resume audio engine if sound is interrupted.');$('enable-mixer').textContent=ctx.state==='running'?'Audio engine on':'Resume audio engine';
 }catch{
  say('Advanced audio could not start. Reload to restore native deck controls if necessary.');
  setEqEnabled(false);syncMeter();
 }
});
function clearDeck(deck){
 deck.media.pause();deck.media.removeAttribute('src');deck.media.load();
 if(deck.url)URL.revokeObjectURL(deck.url);
 deck.url=null;deck.file.value='';deck.name.textContent='No audio loaded';deck.clear.disabled=true;deck.media.hidden=true;
}
for(const deck of decks){
 deck.file.addEventListener('change',()=>{
  const file=deck.file.files?.[0];if(!file)return;
  if(file.size>limits.maxBytes||(!file.type.startsWith('audio/')&&!/\.(mp3|wav|flac|m4a|aac|ogg|opus|aiff|aif|webm)$/i.test(file.name))){deck.file.value='';say('Choose an audio file under 200 MB.');return;}
  deck.media.pause();if(deck.url)URL.revokeObjectURL(deck.url);
  deck.url=URL.createObjectURL(file);deck.media.src=deck.url;deck.media.hidden=false;deck.clear.disabled=false;deck.name.textContent=file.name;
  say('Deck '+deck.key.toUpperCase()+' loaded locally. Tap its playback control to listen.');
 });
 deck.clear.addEventListener('click',()=>clearDeck(deck));
 deck.media.addEventListener('error',()=>say('Deck '+deck.key.toUpperCase()+' could not decode the selected file. Choose another supported format.'));
 deck.media.addEventListener('play',()=>{if(ctx&&ctx.state!=='running')say('Tap Resume audio engine to route this deck.');});
}
// Media is not uploaded and playback never starts from a file selection or network response.
document.addEventListener('visibilitychange',syncMeter);
window.addEventListener('pageshow',syncMeter);
window.addEventListener('pagehide',event=>{if(!event.persisted){for(const deck of decks)if(deck.url)URL.revokeObjectURL(deck.url);ctx?.close().catch(()=>{});}});
$('skin-select').addEventListener('change',()=>{skin=$('skin-select').value;document.body.dataset.radioSkin=skin;try{localStorage.setItem('mandingo-wave-skin',skin);}catch{}});
try{const saved=localStorage.getItem('mandingo-wave-skin');if(['original','gold','midnight'].includes(saved)){$('skin-select').value=saved;document.body.dataset.radioSkin=saved;}}catch{}

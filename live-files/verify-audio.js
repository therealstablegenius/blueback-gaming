// Blueback Gaming build 507fb0c2a24d | 2026-12-28T00:58:48.572Z | /build.json
'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const id=document.querySelector('meta[name="blueback-build"]').content;
 $('release').textContent='Build '+id;
 $('again').onclick=()=>location.reload();
 const audio=window.BBAudio;
 if(audio){
  audio.bind($('master'));audio.bindVoice($('host'));
  let run=0;
  $('hear').onclick=()=>{
   const test=++run;
   const ctx=audio.unlock(),bus=audio.output;
   const result=$('signal');
   if(!ctx||!bus){result.textContent='Enable sound first.';return}
   if($('host').getAttribute('aria-pressed')!=='true'){result.textContent='Turn voice on first.';return}
   const meter=ctx.createAnalyser(),samples=new Float32Array(meter.fftSize);
   audio.speak("Welcome to Blueback Gaming. I'm Ezmerelda. Choose a door, and I'll show you around.",'welcome',meter);
   const start=performance.now();
   result.textContent='Listening for the welcome signal…';
   let peak=0;
   const timer=setInterval(()=>{
    const active=audio.enabled&&audio.output===bus;
    if(active&&audio.running){
     meter.getFloatTimeDomainData(samples);
     for(const v of samples)peak=Math.max(peak,Math.abs(v));
    }
    if(run===test&&performance.now()-start<7000&&peak<0.001&&active)return;
    clearInterval(timer);
    if(run===test)result.textContent=peak>=.001?'Welcome signal detected · '+(20*Math.log10(peak)).toFixed(1)+' dBFS peak':'No recorded welcome signal detected. Check sound and voice, then try again. Speech fallback is not measured.';
   },30);
  };
 }else $('signal').textContent='Audio mixer failed to load.';
 const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
 async function check(){
  const r=await fetch('/build.json',{cache:'no-store'});
  if(!r.ok)throw Error('Build manifest unavailable');
  const m=await r.json();
  if(m.id!==id)throw Error('Page and manifest versions differ. Reload to get the current release.');
  $('release').textContent='Build '+id+' · '+m.builtAt+(m.commit?' · Git '+m.commit.slice(0,12):' · Content ID');
  let passed=0;
  const files=[...Object.keys(m.controls),'voice/welcome.mp3','voice/classic.mp3'];
  for(const file of files){
   const row=document.createElement('details'),label=document.createElement('summary'),link=document.createElement('a');
   const path='/'+file;
   const served=file.endsWith('.js')?path+'?build='+id:path;
   link.href=served;link.textContent='Open '+path;link.target='_blank';link.rel='noopener';
   row.append(label,link);$('checks').append(row);
   try{
    const res=await fetch(served,{cache:'no-store'});
    if(!res.ok)throw Error('HTTP '+res.status);
    const bytes=await res.arrayBuffer();
    const hash=hex(await crypto.subtle.digest('SHA-256',bytes));
    if(hash!==m.sha256[path])throw Error('SHA-256 mismatch');
    const lines=new TextDecoder().decode(bytes).split('\n');
    if(file.endsWith('.js')&&!lines[0].startsWith('// Blueback Gaming build '+id))throw Error('Build stamp mismatch');
    for(const marker of m.controls[file]||[]){
     const n=lines.findIndex(l=>l.includes(marker));
     if(n<0)throw Error('Missing '+marker);
     const code=document.createElement('code');
     code.textContent=(n+1)+'  '+lines[n].trim().slice(0,500);row.append(code);
    }
    label.dataset.ok='true';label.textContent='✓ '+file+' · verified';passed++;
   }catch(e){label.dataset.ok='false';label.textContent=file+' · '+e.message}
  }
  $('summary').dataset.ok=String(passed===files.length&&!!audio);
  $('summary').textContent=passed+' of '+files.length+' files verified · '+(audio?'Mixer loaded':'Mixer unavailable');
 }
 check().catch(e=>{$('summary').textContent=e.message;$('summary').dataset.ok='false'});
})();

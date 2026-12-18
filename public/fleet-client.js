'use strict';
// Web OTA only: never runs remote commands, installs arbitrary files or updates the OS.
(function(){
 const RELEASE='3.0.0',started=Date.now(),K='blueback-web-ota';
 let running=false;
 const ua=navigator.userAgent||'',platform=/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/i.test(ua)?'android':/Windows|Macintosh|Linux|CrOS/i.test(ua)?'desktop':'other';
 const displayMode=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true?'standalone':'browser';
 async function beat(){
  if(running)return;running=true;
  try{
   let applied=0,attempt=null;try{attempt=JSON.parse(sessionStorage.getItem(K));if(attempt?.release===RELEASE)applied=attempt.epoch;}catch{}
   const r=await fetch('/fleet/heartbeat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({release:RELEASE,uptimeSec:Math.floor((Date.now()-started)/1000),width:Math.max(1,Math.min(16384,innerWidth)),height:Math.max(1,Math.min(16384,innerHeight)),appliedEpoch:applied,platform,displayMode}),cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(r.status===401){const el=document.getElementById('node-link');if(el)el.textContent='Pair this device';return;}if(!r.ok)throw Error('Telemetry rejected');const state=await r.json();const el=document.getElementById('node-link');if(el)el.textContent='Node: '+state.label;
   if(state.otaEpoch>applied&&!window.bluebackCabinetBusy?.()){
    if(attempt?.epoch===state.otaEpoch&&Date.now()-attempt.at<120000)return;
    const registration=await navigator.serviceWorker?.getRegistration();if(registration)await registration.update();
    // Only acknowledge a generation from the next loaded page, and only for the desired release.
    sessionStorage.setItem(K,JSON.stringify({epoch:state.otaEpoch,release:state.release,at:Date.now()}));
    location.reload();
   }
  }catch{}finally{running=false;}
 }
 setTimeout(beat,2500);setInterval(beat,30000);
})();

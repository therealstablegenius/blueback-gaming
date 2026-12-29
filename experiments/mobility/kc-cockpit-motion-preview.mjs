// Standalone offline fixture view. Deliberately not imported by any game route.
import {FRAME,WIND_FRAME,deriveMotion,motionRows} from './kc-cockpit-motion.mjs';
export function demoReadings(windMode,clockMode){
 const s=new Float64Array(48);s[3]=30;s[4]=12;s[5]=-40;s[6]=Math.SQRT1_2;s[8]=-Math.SQRT1_2;s[14]=Math.hypot(30,12,40);s[40]=100/60;s[41]=100;
 const sample={source:'SIM',frame:FRAME,epoch:1,slots:s};
 const clock={tick:clockMode==='stale'?104:clockMode==='future'?99:100,epoch:clockMode==='restart'?2:1,paused:clockMode==='paused'};
 const wind=windMode==='unknown'?null:{source:'SIM',frame:WIND_FRAME,epoch:1,atTick:90,validThroughTick:windMode==='stale'?99:110,eastMS:windMode==='tail'?6:windMode==='head'?-6:windMode==='cross'?8:0,northMS:windMode==='tail'?8:windMode==='head'?-8:windMode==='cross'?-6:0,upMS:0};
 return deriveMotion(sample,clock,wind);
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id),draw=()=>{
  const r=demoReadings($('wind').value,$('sample').value);
  const children=motionRows(r).map(row=>{
   const group=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=row.label;dd.textContent=row.value;group.append(dt,dd);return group;
  });
  $('readings').replaceChildren(...children);
  $('status').textContent='Fictional sample: '+r.status+'; wind: '+r.windStatus+'.';
 };
 $('wind').addEventListener('change',draw);$('sample').addEventListener('change',draw);
 $('reset').addEventListener('click',()=>{$('wind').value='unknown';$('sample').value='current';draw()});
 draw();
}

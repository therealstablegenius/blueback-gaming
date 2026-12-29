import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
const js=html.split("<script>")[1].split("</script>")[0];
new Function(js);
const elements=new Map(),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>{o[k]=v;return true}});
const doc={getElementById(id){if(!elements.has(id))elements.set(id,{id,style:{},dataset:{},value:".55",textContent:"",addEventListener:noop,setAttribute:noop,focus:noop,getBoundingClientRect:()=>({width:960,height:600,left:0,top:0}),getContext:()=>ctx,width:960,height:600});return elements.get(id)},querySelectorAll:()=>[]};
const win={matchMedia:()=>({matches:true}),addEventListener:noop,devicePixelRatio:1};
const data={},storage={getItem:k=>data[k]||null,setItem:(k,v)=>data[k]=v};
const run=new Function("document","window","localStorage","requestAnimationFrame","ResizeObserver",js+`
const results=[];
for(let i=0;i<missions.length;i++){
 ended=false;paused=false;running=true;startMission(i);let m=missions[i];
 if(m.kind==="survive"){elapsed=m.goal;update(.01);}
 else if(m.kind==="drive"){car=true;for(const n of [...nodes]){if(!running)break;player.x=n.x;player.y=n.y;update(0);}}
 else if(m.kind==="purge"){for(let j=0;j<m.goal;j++){if(!running)break;ghosts=[{x:player.x+25,y:player.y,phase:0,life:1}];shotCD=0;shoot();}}
 else if(m.kind==="carry"){for(const n of [...nodes].filter(n=>n.type!=="drop")){if(!running)break;player.x=n.x;player.y=n.y;interact();player.x=900;player.y=900;interact();}}
 else{for(const n of [...nodes]){if(!running)break;player.x=n.x;player.y=n.y;interact();}}
 const pass=progress===m.goal&&!running&&(i===missions.length-1?ended:chapter===i+1);
 results.push({title:m.title,pass,progress,goal:m.goal});
}
reset();
return {results,reset:chapter===0&&!running&&progress===0,humanCast:cast.filter(c=>c.human).every(c=>c.identity==="Black"),missionCount:missions.length};
`);
const report=run(doc,win,storage,noop,undefined);
assert.equal(report.missionCount,13);
assert.equal(report.humanCast,true);
assert.equal(report.reset,true);
for(const row of report.results)assert.equal(row.pass,true,row.title+" mission transition failed");
console.log(JSON.stringify(report,null,2));
console.log("Logic-only validation: 13/13 campaign transitions + reset. Browser/device/audio tests separate.");

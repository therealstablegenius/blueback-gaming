"use strict";
const $=id=>document.getElementById(id);
const ART={surface:"",town:"",cave:"",chamber:""};
let S;
function reset(){S={depth:0,air:100,lights:2,ciphers:new Set(),phase:"start",bottomTime:0,started:Date.now(),needle:null};}
function hud(){
  $("depth").textContent=Math.round(S.depth)+" ft";
  $("depth").className=S.depth>260?"narc":"";
  $("air").textContent=Math.max(0,Math.round(S.air))+"%";
  $("airfill").style.width=Math.max(0,S.air)+"%";
  $("airfill").style.background=S.air<25?"var(--bad)":S.air<50?"#e8c65a":"var(--good)";
  $("lights").textContent=S.lights;
  $("dots").textContent="●".repeat(S.ciphers.size)+"○".repeat(8-S.ciphers.size);
}
let curArt="surface",lastB=1;
function bg(src,brightness){lastB=brightness;const key=Object.keys(ART).find(k=>ART[k]&&ART[k]===src);if(key)curArt=key;if(!src)return;const i=$("bg");if(i.src!==src)i.src=src;i.style.filter="brightness("+brightness+")";}
function say(text,kind){const l=$("log");l.textContent=text||"";l.className=kind||"";}
function scene(html,choices){
  $("body").innerHTML=html;$("warden").style.display="none";
  const c=$("choices");c.innerHTML="";
  choices.forEach(ch=>{const b=document.createElement("button");
    if(ch.primary)b.className="primary";
    b.innerHTML=ch.label+(ch.sub?"<small>"+ch.sub+"</small>":"");
    b.onclick=()=>ch.go();c.appendChild(b);});
  hud();
}
function burn(rate){ // air burns ~13x faster at 390 than at the surface
  S.air-=rate*(1+12*(S.depth/390));
  if(S.depth>=380)S.bottomTime+=rate;
  if(S.air<=0){S.air=0;hud();return fail();}
  hud();return true;
}
function fail(){
  bg(ART.surface,.7);
  scene("<h2>The line goes taut.</h2><p>Out of air, your buddy hauls you up the ascent line. The town keeps its ciphers — this time. You surfaced with <b>"+S.ciphers.size+" of 8</b>.</p>",
    [{label:"Dive again",primary:true,go:()=>{reset();start();}}]);
}
function start(){
  bg(ART.surface,1);say("");
  scene("<h1>The Sunken Town<br><span class='gold'>390 Feet</span></h1>"+
    "<p>A town drowned when the Ozarks valley was dammed. Swim down 390 feet to its streets, find the cave in the bluff behind the church, and recover the <b>8 golden ciphers</b>.</p>"+
    "<p class='hint'>The cave gate only opens at 8 of 8. There is no other way up. Air burns about 13× faster at the bottom — and below 260 feet, narcosis makes the gauges lie a little.</p>",
    [{label:"Begin the descent",sub:"Check gauges · two lights · cipher pouch empty",primary:true,go:greenwater}]);
}
function descendTo(target,brightness,art,then){
  const step=()=>{S.depth=Math.min(target,S.depth+26);
    bg(art,brightness);if(!burn(.18))return;
    if(S.depth<target)setTimeout(step,140);else then();};
  step();
}
function greenwater(){
  descendTo(120,.55,ART.surface,()=>{
    scene("<h2>Greenwater — 120 ft</h2><p>Drowned timber stands in green gloom. The thermocline at 60 feet already bit through your suit. The old roadbed runs down toward town; the standing trees are shorter.</p>",
    [{label:"Follow the old roadbed",sub:"Slower, but clear of trotlines",go:()=>{say("The roadbed leads straight down, just like the old-timers said.","good");twilight();}},
     {label:"Cut through the timber",sub:"Faster — if nothing snags",go:()=>{if(burn(.45))say("A lost trotline wraps your fin. You cut free, breathing hard.","bad");twilight();}}]);
  });
}
function twilight(){
  descendTo(260,.32,ART.town,()=>{
    scene("<h2>The Twilight Streets — 260 ft</h2><p>Roofs first: chimneys, the water-tower legs, the church steeple below. Narcosis narrows your thinking now — the depth gauge flickers. The bottom is ankle-deep ancient silt.</p>",
    [{label:"Stay off the bottom, swim the street line",sub:"Lights stay clean",go:()=>{say("Your beams cut the dark clean. Main Street opens below.","good");town();}},
     {label:"Drop to the bottom and walk it in",sub:"Feels solid. Isn't.",go:()=>{S.lights=Math.max(0,S.lights-1);if(burn(.35))say("Silt-out. One light is blind with mud"+(S.lights?" — one still burns.":" — the town goes black around you."),"bad");town();}}]);
  });
}
const TOWN=[
 {id:"bell",place:"Church bell tower",name:"Cipher of the Bell",hint:"The town still rings, once, when you arrive.",
  text:"You swim up into the bell tower. The bell still hangs, green with age. Something gold glints inside it.",
  good:{label:"Reach slowly into the bell",sub:"Steady hand, narcosis or not"},bad:{label:"Ring the bell first, for luck",sub:"One toll for the town"},
  badText:"The toll rolls through the water — and through your skull. Your ears ring and your air gauge drops."},
 {id:"vault",place:"Bank vault, Main Street",name:"Cipher of the Vault",hint:"Something in the bank still makes deposits.",
  text:"The vault door stands ajar, silt to the threshold. A channel catfish the size of a dog guards it, territorial, watching your light.",
  good:{label:"Back off, dim your light, wait it out",sub:"It settles. Then reach in."},bad:{label:"Push past it, light full on",sub:"You're bigger. Probably."},
  badText:"It charges your light and knocks it sideways. You recover the beam, breathing hard."},
 {id:"press",place:"Newspaper office",name:"Cipher of the Press",hint:"Read the headline. It is dated the day the water came.",
  text:"The last edition still sits in the press tray. Under the press, in the silt, a gold edge.",
  good:{label:"Lift the press bed gently",sub:"Don't stir the silt"},bad:{label:"Yank it free",sub:"Fast is good at 390"},
  badText:"A silt cloud swallows the room. You feel your way out by touch, burning air."},
 {id:"school",place:"Schoolhouse",name:"Cipher of the School",hint:"Lessons ended mid-sentence here.",
  text:"Rows of desks. On the teacher's desk, under a silt-covered primer, the fourth cipher — and a silver curtain of white bass hangs in the room.",
  good:{label:"Move slow, light low, along the wall",sub:"Let the school drift past"},bad:{label:"Swim straight through them",sub:"They'll scatter"},
  badText:"They burst — a living silt-out. Visibility zero for a long minute."},
 {id:"depot",place:"Train depot luggage room",name:"Cipher of the Depot",hint:"Someone packed to leave, and almost did.",
  text:"A waterlogged steamer trunk, latches rusted. Whatever they packed, they never came back for.",
  good:{label:"Work the latches one at a time",sub:"Patience, even down here"},bad:{label:"Force the lid",sub:"Rust gives eventually"},
  badText:"The lid gives all at once and the trunk's silt blooms into your face."}
];
function town(){
  descendTo(390,S.lights?.85:.25,ART.town,()=>townHub());
}
function townHub(){
  const left=TOWN.filter(t=>!S.ciphers.has(t.id));
  if(!left.length)return caveMouth();
  const choices=left.map(t=>({label:t.place,sub:t.hint,go:()=>townSite(t)}));
  scene("<h2>The Town at 390</h2><p>Main Street on the bottom. Air burns fast down here — choose your order, waste nothing. <b>"+S.ciphers.size+" of 8</b> in the pouch. The cave waits in the bluff behind the church, but its gate stays shut until the town gives up all five.</p>",choices);
}
function townSite(t){
  scene("<h2>"+t.place+"</h2><p>"+t.text+"</p>",
   [{label:t.good.label,sub:t.good.sub,go:()=>take(t,"good")},
    {label:t.bad.label,sub:t.bad.sub,go:()=>take(t,"bad")}]);
}
function take(t,how){
  if(how==="bad"){if(!burn(.5))return;say(t.badText,"bad");}
  else say("Clean. No silt, no panic.","good");
  if(!burn(.25))return;
  S.ciphers.add(t.id);hud();
  scene("<h2>"+t.name+" — "+S.ciphers.size+" of 8</h2><p>The golden disc settles into your pouch, heavier than gold should be.</p>",
    [{label:S.ciphers.size<5?"Back to Main Street":"To the cave behind the church",primary:true,go:townHub}]);
}
function caveMouth(){
  bg(ART.cave,.9);
  scene("<h2>The Cave</h2><p>Behind the church, the bluff opens. Blind cavefish drift in your beam, pale and faintly glowing, curious about the light. Overhead rules now: no direct ascent, guideline out, three ciphers left — <b>5 of 8</b>.</p><p class='hint'>The cave charges a toll of one, up front.</p>",
   [{label:"Dim your light and slip inside",sub:"The Glow School parts around you",go:threshold},
    {label:"Light full on, swim in bold",sub:"Show them who's here",go:()=>{if(burn(.45))say("The school swarms your beam, thick enough to hide the passage behind you. You back out and start over, dimmer.","bad");threshold();}}]);
}
function threshold(){
  S.ciphers.add("threshold");hud();say("Set into the limestone just inside the mouth — the toll, paid to you.","good");
  scene("<h2>Cipher of the Threshold — 6 of 8</h2><p>Deeper in, white crayfish click their claws in the dark — a compass that says a chamber is near. The side grotto is ahead. Something pale sleeps on a rock shelf there, and the seventh cipher rests beside her.</p>",
   [{label:"Enter the grotto slow and low",sub:"The Old Pale One wakes for fast movement",go:salamander},
    {label:"Swim in quick and grab it",sub:"In and out",go:()=>{if(burn(.55))say("She wakes and blocks the grotto, huge and unhurried, until she settles again. Air you won't get back.","bad");salamander();}}]);
}
function salamander(){
  S.ciphers.add("salamander");hud();say("Taken gently. She was here before the town was.","good");
  scene("<h2>Cipher of the Salamander — 7 of 8</h2><p>The main passage ends at the cipher chamber. On the altar, the eighth disc — and circling it, the largest cavefish you have ever seen. The Warden tracks light and motion. Taking the eighth means timing its circle.</p>",
   [{label:"Face the Warden",primary:true,go:warden}]);
}
function warden(){
  bg(ART.chamber,.95);say("");
  scene("<h2>The Cipher Chamber</h2><p>Eight sockets ring the altar. Seven discs in your pouch hum faintly. The Warden circles…</p>",[]);
  $("warden").style.display="block";
  let pos=0,dir=1;
  clearInterval(S.needle);
  S.needle=setInterval(()=>{pos+=dir*2.2;if(pos>98||pos<0)dir*=-1;$("needle").style.left=pos+"%";},30);
  const c=$("choices");const b=document.createElement("button");
  b.className="primary";b.textContent="Take the eighth cipher";
  b.onclick=()=>{clearInterval(S.needle);
    if(pos>=38&&pos<=62){S.ciphers.add("altar");hud();gate();}
    else{if(!burn(.5))return;say("The Warden shoulder-checks you into the silt. It circles again — time it.","bad");warden();}};
  c.appendChild(b);
}
function gate(){
  bg(ART.chamber,1);say("The ring is the key. The ring is the door.","good");
  scene("<h2>8 of 8 — the gate opens</h2><p>Eight golden discs in the ring. Somewhere above, stone grinds and the ascent line releases. The cave lets you go — now the long way up, with deco stops owed for your bottom time.</p>",
   [{label:"Begin the ascent",sub:"Slow. The town isn't done with you yet.",primary:true,go:()=>ascent(0)}]);
}
const STOPS=[{ft:120,text:"First deco stop — 120 ft. Greenwater again, timber below, light above."},
 {ft:40,text:"Last stop — 40 ft. The boat's hull shadows the surface. Breathe easy."}];
function ascent(i){
  if(i>=STOPS.length)return win();
  const s=STOPS[i];S.depth=s.ft;bg(ART.surface,.75);hud();
  scene("<h2>Deco stop — "+s.ft+" ft</h2><p>"+s.text+"</p>",
   [{label:"Hold the stop, breathe slow",sub:"Let the nitrogen leave",go:()=>{S.air=Math.min(100,S.air+6);say("Clean stop.","good");ascent(i+1);}},
    {label:"Skip it, head for the light",sub:"The surface is right there",go:()=>{if(burn(.6))say("Your joints sing and the gauge screams — you drop back and hold the stop properly.","bad");ascent(i);}}]);
}
function win(){
  S.depth=0;bg(ART.surface,1);hud();
  const mins=Math.max(1,Math.round((Date.now()-S.started)/60000));
  const rating=S.air>=45?"Master of the Sunken Town":S.air>=25?"Cipher Diver":"Barely surfaced — but surfaced";
  scene("<h1>☀️ You surface with<br><span class='gold'>all 8 ciphers</span></h1>"+
   "<p>The gate opened because the ring was complete — no other way up, and you found the one way. Air left: <b>"+Math.round(S.air)+"%</b> · Lights burning: <b>"+S.lights+"</b> · Dive time: <b>"+mins+" min</b>.</p>"+
   "<p><b>"+rating+"</b></p><p class='hint'>Next build: this dive wired into the Blueback floor, with the photoreal plates as its world and AFK on the line.</p>",
   [{label:"Dive it again",primary:true,go:()=>{reset();start();}}]);
}
reset();start();
// Photoreal plates load as same-origin modules (floor CSP is script-src 'self';
// no inline code or styles are permitted on this floor). Each plate paints as
// soon as it lands if its scene is current.
const ART_MODS={surface:"./photo-dive-surface.js",town:"./photo-dive-town.js",cave:"./photo-dive-cave.js",chamber:"./photo-dive-chamber.js"};
for(const [k,mp] of Object.entries(ART_MODS)){ try{ const m=await import(mp); if(typeof m.default==="string"){ ART[k]=m.default; if(k===curArt) bg(ART[k],lastB); } }catch(e){} }


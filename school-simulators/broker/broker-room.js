import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import * as C from './broker-core.js';
import {addDeskSupport} from './broker-desk-support.js';
const $=id=>document.getElementById(id),canvas=$('view');
let s=C.start(),ready=false,renderer,scene,camera,observer,screen,receipt,paper,crank,lastKey=null,deskPress=null;
const controls={},ids=['qtyMinus','qtyPlus','offsetMinus','offsetPlus','quote','submit','advance','close','print','inject','clear','compare','reset','export'];
const message=t=>$('feedback').textContent=t;
const instruction='Set the fictional quantity and offset, preview and submit the paper ticket. Replay three ticks, close, print and reconcile the receipt. Inject a receipt error to practice rejecting it, then clear the fault and print again.';
const action={
 qtyMinus:()=>C.dial(s,'qty',-1),qtyPlus:()=>C.dial(s,'qty',1),offsetMinus:()=>C.dial(s,'offsetIndex',-1),offsetPlus:()=>C.dial(s,'offsetIndex',1),
 quote:()=>C.quote(s),submit:()=>C.submit(s),advance:()=>C.advance(s),close:()=>C.close(s),print:()=>C.printReceipt(s),inject:()=>C.inject(s),clear:()=>C.clearFault(s),compare:()=>C.compare(s),reset:()=>{s=C.start();return true}
};
const text={qtyMinus:'Quantity adjusted.',qtyPlus:'Quantity adjusted.',offsetMinus:'Offset adjusted.',offsetPlus:'Offset adjusted.',quote:'Fictional ticket previewed.',submit:'Virtual order submitted.',advance:'Synthetic tick replayed.',close:'Position flat; print a receipt.',print:'Receipt printed.',inject:'A one-cent simulated printer error was injected.',clear:'Fault cleared. Print again.',compare:'Receipt matches journal. Exercise recorded.',reset:'Fresh fictional account.'};
function allowed(){const a=s.stage==='prepare',r=s.stage==='receipt';return{qtyMinus:a&&s.qty>C.CONFIG.minQty,qtyPlus:a&&s.qty<C.CONFIG.maxQty,offsetMinus:a&&s.offsetIndex>0,offsetPlus:a&&s.offsetIndex<C.CONFIG.offsets.length-1,quote:a,submit:a&&!!s.quote?.ok,advance:s.stage==='replay',close:s.stage==='close',print:r,inject:r,clear:r&&s.fault,compare:r&&!!s.receipt,reset:true,export:s.recorded}}
function run(k){deskPress?.cancel();if(!ready||!allowed()[k]||!action[k])return;const ok=action[k]();lastKey=k;message(ok?text[k]:k==='compare'?'Receipt rejected: printed account does not match the execution journal. Clear fault and reprint.': 'Action rejected. Account unchanged.');update();}
function mat(color,roughness=.55,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function box(g,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o}
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return{c,ctx:c.getContext('2d'),t}}
function label(x){const o=surface(256,96);o.ctx.fillStyle='#102c3e';o.ctx.fillRect(0,0,256,96);o.ctx.fillStyle='#f5fbff';o.ctx.font='bold 26px system-ui';o.ctx.textAlign='center';o.ctx.fillText(x,128,57);o.t.needsUpdate=true;return o.t}
function key(g,id,txt,x,z){const k=box(g,.43,.11,.22,x,1.30,z,mat(0x3c817a,.42,.12));const tag=new THREE.Mesh(new THREE.PlaneGeometry(.415,.20),new THREE.MeshBasicMaterial({map:label(txt)}));tag.rotation.set(-Math.PI/2,0,Math.PI);tag.position.y=.057;k.add(tag);k.userData.id=id;controls[id]=k}
function build(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x152535);camera=new THREE.PerspectiveCamera(42,1,.1,50);
 scene.add(new THREE.HemisphereLight(0xf3f8ff,0x63727a,2.1));const lamp=new THREE.DirectionalLight(0xfff2db,2.1);lamp.position.set(3,5,4);scene.add(lamp);
 const floor=mat(0x394652,.86),wall=mat(0x8a9294,.9),al=mat(0x8797a0,.35,.8),dark=mat(0x192532,.54,.18);
 box(scene,10,.10,8,0,-.05,0,floor);box(scene,10,3.4,.15,0,1.7,2.1,wall);box(scene,.15,3.4,8,-5,1.7,0,wall);
 for(let x=-4;x<=4;x+=2)box(scene,1.5,.05,.03,x,2.8,2,al);
 const desk=new THREE.Group();scene.add(desk);const original=model({model:'console'});desk.add(original);
 // Preserve original stand, table, body, keyboard. Hide only original mock bars
 // and overlay the display with a generated chart from actual synthetic candles.
 const bars=original.children.filter(o=>o.geometry?.parameters?.width===.15&&o.geometry?.parameters?.height===.03);bars.forEach(o=>{o.visible=false});
 screen=surface(768,480);const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.33,.81),new THREE.MeshBasicMaterial({map:screen.t}));panel.position.set(0,1.75,.023);panel.rotation.y=Math.PI;desk.add(panel);
 // Camera is in front of the monitor (negative z), so +z face is hidden.
 const keyboardDeck=box(desk,2.1,.09,.72,0,1.241,-.78,dark);
 addDeskSupport(desk,original,keyboardDeck);
 const keys=[['qtyMinus','Q−'],['qtyPlus','Q+'],['offsetMinus','O−'],['offsetPlus','O+'],['quote','PREVIEW'],['submit','SUBMIT'],['advance','REPLAY'],['close','CLOSE'],['print','PRINT'],['inject','FAULT'],['clear','CLEAR'],['compare','VERIFY']];
 keys.forEach(([id,txt],i)=>key(desk,id,txt,.75-(i%4)*.5,-.55-Math.floor(i/4)*.24));
 const printer=new THREE.Group();printer.position.set(-1.55,0,-.15);scene.add(printer);box(printer,.72,1.13,.72,0,.56,0,dark);box(printer,.72,.16,.5,0,1.16,-.05,al);box(printer,.49,.025,.06,0,1.25,-.24,dark);
 receipt=surface(320,220);paper=new THREE.Mesh(new THREE.PlaneGeometry(.47,.32),new THREE.MeshBasicMaterial({map:receipt.t,side:THREE.DoubleSide}));paper.rotation.x=-Math.PI/2;paper.position.set(0,1.27,-.38);printer.add(paper);
 crank=new THREE.Group();crank.position.set(1.18,1.17,-.26);scene.add(crank);let wheel=new THREE.Mesh(new THREE.TorusGeometry(.18,.037,8,24),al);crank.add(wheel);box(crank,.28,.035,.04,0,0,0,al);box(crank,.08,.08,.09,.16,0,.07,dark);
 observer=new ResizeObserver(render);observer.observe(canvas);
}
function chart(){const {ctx,c,t}=screen,a=s.account,bars=a.candles.slice(a.idx-19,a.idx+1),lo=Math.min(...bars.map(b=>b.low)),hi=Math.max(...bars.map(b=>b.high));ctx.fillStyle='#091823';ctx.fillRect(0,0,c.width,c.height);ctx.font='bold 30px system-ui';ctx.fillStyle='#dce9f3';ctx.fillText('SYNTHETIC MARKET  /  T'+a.idx,30,45);ctx.font='24px monospace';const y=v=>75+(hi-v)/(hi-lo||1)*300;for(let j=0;j<4;j++){const v=Math.round(lo+(hi-lo)*j/3);ctx.strokeStyle='#344a5a';ctx.beginPath();ctx.moveTo(30,y(v));ctx.lineTo(620,y(v));ctx.stroke();ctx.fillStyle='#c3d1dc';ctx.fillText(v,630,y(v)+8);}
 bars.forEach((b,i)=>{const x=45+i*29;ctx.strokeStyle=ctx.fillStyle=b.close>=b.open?'#69d7b8':'#f39991';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y(b.high));ctx.lineTo(x,y(b.low));ctx.stroke();ctx.fillRect(x-8,Math.min(y(b.open),y(b.close)),16,Math.max(3,Math.abs(y(b.open)-y(b.close))))});
 ctx.fillStyle='#ebf7ff';ctx.fillText('P '+C.price(s)+'  Q '+a.qty+'  CASH '+a.cash,30,429);ctx.fillStyle='#92a6b9';ctx.fillText('VIRTUAL CENTS · NO MARKET CONNECTION',30,465);t.needsUpdate=true;
 const r=receipt.ctx;r.fillStyle='#f4ead5';r.fillRect(0,0,320,220);r.fillStyle='#233544';r.font='bold 24px monospace';r.fillText('PAPER RECEIPT',16,38);r.font='23px monospace';if(s.receipt){r.fillText('CASH '+s.receipt.cash,16,83);r.fillText('QTY  '+s.receipt.qty,16,120);r.fillText('P/L  '+s.receipt.pnl,16,157);r.fillText('VIRTUAL CENTS',16,196)}receipt.t.needsUpdate=true;paper.visible=!!s.receipt;
}
function update(){const a=s.account;for(const [id,v] of Object.entries({price:C.price(s),qty:s.qty,stop:s.stage==='prepare'?C.stop(s):s.quote.stop,ticks:s.ticks+'/3',position:a.qty,cash:a.cash}))$(id).textContent=v;
 const states=allowed();for(const id of ids)$(id).disabled=!ready||!states[id];for(const [id,k] of Object.entries(controls)){k.material.color.setHex(states[id]?(id===lastKey?0x9cc778:0x3c817a):0x394750);k.position.y=id===lastKey?1.27:1.30;}
 $('ticket').textContent=s.quote?'Ticket: '+s.quote.qty+' units, fill '+s.quote.fill+' ¢, stop '+s.quote.stop+' ¢, '+(s.quote.ok?'accepted preview':'rejected preview'):'Ticket not previewed.';
 $('receipt').textContent=s.receipt?'Printed receipt: '+s.receipt.cash+' ¢ cash, '+s.receipt.qty+' units, '+s.receipt.pnl+' ¢ difference. '+(s.recorded?'Verified.':'Not yet verified.'):'No receipt printed.';
 crank.rotation.z=s.ticks*Math.PI/2;chart();render();
}
function render(){if(!ready)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const k=w/h<1?1.22:1;camera.position.set(-.45,3.05*k,-3.65*k);camera.lookAt(-.2,1.38,-.15);renderer.render(scene,camera);}
function unavailable(){deskPress?.cancel();ready=false;observer?.disconnect();ids.forEach(id=>$(id).disabled=true);$('graphics').textContent='3D workspace unavailable';message('Controls and export disabled. Reload to restore the workspace.');}
try{build();ready=true;canvas.dataset.controls=String(Object.keys(controls).length);$('graphics').textContent='3D workspace ready';message(instruction);update()}catch(e){unavailable();console.error(e)}
for(const id of ids)if(id!=='export')$(id).onclick=()=>run(id);
function hitDeskKey(e){
 const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
 if(!b.width||!b.height||x<0||y<0||x>b.width||y>b.height)return null;
 const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(2*x/b.width-1,1-2*y/b.height),camera);
 const hit=r.intersectObjects(Object.values(controls),true)[0];if(!hit)return null;
 let o=hit.object;while(o&&!o.userData.id)o=o.parent;return o?.userData.id??null;
}
deskPress=C.bindDeskPress(canvas,{hit:hitDeskKey,isReady:()=>ready,isAllowed:k=>!!allowed()[k],activate:run});
window.addEventListener('blur',()=>deskPress.cancel());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable()});
$('export').onclick=()=>{if(!ready)return;const report=C.snapshot(s);if(!report)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.href=url;a.download='fictional-paper-receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('narrate').onclick=()=>{message(instruction);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instruction))}};
window.addEventListener('pagehide',()=>{deskPress?.cancel();observer?.disconnect();if('speechSynthesis'in window)speechSynthesis.cancel();renderer?.dispose();ready=false});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

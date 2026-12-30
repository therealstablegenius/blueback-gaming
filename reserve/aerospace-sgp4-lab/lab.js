import { createEducationalOrbit, twoBodyReference, PRESETS } from './educational-orbit.js';
const $=id=>document.getElementById(id), canvas=$('plot'), g=canvas.getContext('2d');
const radius=v=>Math.hypot(v.x,v.y,v.z), diff=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const fmt=(x,d=1)=>x.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
let model=new URLSearchParams(location.search).get('model')==='sgp4'?'sgp4':'analytic', id='low', orbit=createEducationalOrbit(id), trail=null, state;
function buildTrail(){
  const N=128;
  trail=Object.fromEntries(['analytic','sgp4'].map(kind=>[kind,Array.from({length:N+1},(_,k)=>{
    const t=k*orbit.periodSeconds/N;
    return kind==='analytic'?twoBodyReference(id,t):orbit.sample(t).positionM;
  })]));
}
function draw(){
  const sec=+$('elapsed').value*60, s=orbit.sample(sec), ref=twoBodyReference(id,sec);
  const point=model==='sgp4'?s.positionM:ref, px=canvas.width/2, py=canvas.height/2,
    scale=canvas.height*.41/(id==='low'?7.4e6:43e6);
  const yaw=20*Math.PI/180,pitch=22*Math.PI/180,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  // Orthonormal camera rows: the spherical size reference and trajectory use the same metric scale.
  const basis=[[cy,0,-sy],[sp*sy,cp,sp*cy]];
  const project=v=>[px+scale*(basis[0][0]*v.x+basis[0][2]*v.z),py-scale*(basis[1][0]*v.x+basis[1][1]*v.y+basis[1][2]*v.z)];
  g.clearRect(0,0,canvas.width,canvas.height);g.fillStyle='#09182a';g.fillRect(0,0,canvas.width,canvas.height);
  g.strokeStyle='#233b52';g.lineWidth=1;g.beginPath();g.moveTo(24,py);g.lineTo(canvas.width-24,py);g.moveTo(px,24);g.lineTo(px,canvas.height-24);g.stroke();
  const sphere=Math.max(2,6378135*scale);g.fillStyle='#253e54';g.beginPath();g.arc(px,py,sphere,0,2*Math.PI);g.fill();g.strokeStyle='#6486a0';g.stroke();
  // Identical projection and scale in both model views; no invented terrain or surface imagery.
  for(const kind of ['analytic','sgp4']){
    g.strokeStyle=kind===model?'#9ae5f0':'#7895ad';g.lineWidth=kind===model?4:2;g.setLineDash(kind===model?[]:[7,7]);g.beginPath();
    trail[kind].forEach((v,i)=>{const [x,y]=project(v);i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();
  }
  g.setLineDash([]);const [x,y]=project(point);g.fillStyle='#ffe0a3';g.beginPath();g.arc(x,y,7,0,2*Math.PI);g.fill();
  g.fillStyle='#e3edf7';g.font='20px system-ui';g.fillText(model==='sgp4'?'SGP4':'Two-body',20,32);
  $('time').textContent=fmt(sec/60,0)+' min';$('radius').textContent=fmt(radius(point)/1000)+' km';
  $('delta').textContent=fmt(diff(s.positionM,ref)/1000,3)+' km';$('speed').textContent=fmt(radius(s.velocityMps)/1000,3)+' km/s';
  $('analytic').setAttribute('aria-pressed',String(model==='analytic'));$('sgp4').setAttribute('aria-pressed',String(model==='sgp4'));
  $('status').textContent=PRESETS[id].label+' · '+(s.frame)+' · educational only';
  state={id,model,sec,position:point,scale,projection:[px,py],basis,differenceM:diff(s.positionM,ref)};
}
function choose(kind){model=kind;draw()}
$('preset').addEventListener('change',()=>{id=$('preset').value;orbit=createEducationalOrbit(id);buildTrail();draw()});
$('elapsed').addEventListener('input',draw);
$('analytic').addEventListener('click',()=>choose('analytic'));$('sgp4').addEventListener('click',()=>choose('sgp4'));
for(const [key,delta] of [['previous',-10],['next',10]])$(key).addEventListener('click',()=>{$('elapsed').value=Math.max(0,Math.min(360,+$('elapsed').value+delta));draw()});
$('reset').addEventListener('click',()=>{$('elapsed').value=0;draw()});
buildTrail();draw();
window.educationalLab={read:()=>structuredClone(state), benchmark(samples=1000){const start=performance.now();let checksum=0;for(let k=0;k<samples;k++)checksum+=orbit.sample(k*13).positionM.x;return {samples,ms:performance.now()-start,checksum}}};

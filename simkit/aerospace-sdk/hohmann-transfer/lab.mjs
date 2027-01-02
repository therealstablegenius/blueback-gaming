import {circularTransfer,atFraction,gravityAtFraction} from './transfer.mjs';
import {diagram} from './diagram.mjs';
import {velocityComponents} from './velocity-components.mjs';
import {coastEnergyDiagram} from './coast-energy.mjs';
import {coastMomentumDiagram} from './coast-momentum.mjs';
import {ellipseFociDiagram} from './ellipse-foci.mjs';
const get=id=>document.getElementById(id);
const direction=get('direction'),time=get('time');
// Invented body and orbit choices; no real ephemeris or date parameters.
const mu=4e14, near=8e6, far=16e6;
function update(){
  const ri=direction.value==='in'?far:near,rf=direction.value==='out'?far:near;
  const t=circularTransfer(mu,ri,rf), f=Number(time.value)/100, p=atFraction(t,f);
  get('percent').value=Math.round(f*100)+'%';
  get('diagram').innerHTML=diagram(t,f,matchMedia('(pointer:coarse)').matches?'mobile':'medium');
  get('velocity-components').innerHTML=velocityComponents(t,f);
  get('coast-energy').innerHTML=coastEnergyDiagram(t,f);
  get('coast-momentum').innerHTML=coastMomentumDiagram(t,f);
  get('ellipse-foci').innerHTML=ellipseFociDiagram(t,f);
  const {ax,ay}=gravityAtFraction(t,f);
  const rows=[['Departure radius',ri/1000,'km'],['Arrival radius',rf/1000,'km'],['Total ideal speed change',t.totalDv,'m/s'],['Coast duration',t.coastSeconds/60,'min'],['Elapsed',p.elapsedSeconds/60,'min'],['Current radius',p.radius/1000,'km'],['Current speed',p.speed,'m/s'],['Gravity toward focus',Math.hypot(ax,ay),'m/s²']];
  get('metrics').replaceChildren(...rows.flatMap(([label,value,unit])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value.toFixed(2)+' '+unit;return [dt,dd];}));
}
direction.addEventListener('change',update);time.addEventListener('input',update);update();

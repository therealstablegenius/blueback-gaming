import {sampleGeometric} from './standard-atmosphere.mjs';
import {AtmosphereAeroSolver} from '../../axiom0-casino/floor/aerospace-core.js';
const legacy=new AtmosphereAeroSolver(),mode=new URLSearchParams(location.search).get('mode')==='legacy'?'legacy':'standard';
const sample=mode==='legacy'?h=>legacy.sampleAtmosphere(h):sampleGeometric;
const $=id=>document.getElementById(id),slider=$('alt'),svg=$('plot'),ns='http://www.w3.org/2000/svg';
const add=(tag,attrs={},txt='')=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);if(txt)e.textContent=txt;svg.append(e);return e;};
const x=t=>48+(t-180)/120*290,y=h=>267-h/80*245;
for(let t=180;t<=300;t+=20){add('line',{x1:x(t),x2:x(t),y1:22,y2:267,stroke:'#34495f'});add('text',{x:x(t),y:283,fill:'#b9cbdc','font-size':10,'text-anchor':'middle'},t+'');}
for(let h=0;h<=80;h+=20){add('line',{x1:48,x2:338,y1:y(h),y2:y(h),stroke:'#34495f'});add('text',{x:41,y:y(h)+3,fill:'#b9cbdc','font-size':10,'text-anchor':'end'},h+'');}
add('text',{x:48,y:12,fill:'#b9cbdc','font-size':11},'Altitude (km)');add('text',{x:338,y:298,fill:'#b9cbdc','font-size':11,'text-anchor':'end'},'Temperature (K)');
const data=[];for(let h=0;h<=80;h++)data.push(`${x(sample(h*1000)[0])},${y(h)}`);
add('polyline',{points:data.join(' '),fill:'none',stroke:'#80dff0','stroke-width':2.5,'stroke-linejoin':'round'});
const highlight=add('circle',{r:4.5,fill:'#ffcf75',stroke:'#112135','stroke-width':1});
$('model').textContent=mode==='legacy'?'Existing solver · original 47 km cap':'Reserve SDK · seven continuous layers';
const update=()=>{const km=Number(slider.value),[t,p,rho,a]=sample(km*1000);$('altText').textContent=km+' km';$('t').textContent=t.toFixed(2)+' K';$('p').textContent=p.toPrecision(5)+' Pa';$('rho').textContent=rho.toExponential(4)+' kg/m³';$('a').textContent=a.toFixed(2)+' m/s';highlight.setAttribute('cx',x(t));highlight.setAttribute('cy',y(km));document.body.dataset.ready=mode;};slider.addEventListener('input',update);update();

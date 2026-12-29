import {earthFixedToInertial,inertialToEarthFixed,earthFixedToGlobe} from './frame.mjs';
const epoch=Date.UTC(2000,0,1,12),radius=6778137;
const inertial=earthFixedToInertial([radius,0,0],epoch);
let hours=0,corrected=false;
const $=id=>document.getElementById(id);
function update(){
 const p=corrected?inertialToEarthFixed(inertial,epoch+hours*3600000):[radius,0,0];
 const [x, , z]=earthFixedToGlobe(p,radius);
 const diagramRadius=126*radius/6378137; // WGS-84 equatorial scale; marker is at 400 km altitude.
 const cx=220+diagramRadius*x,cy=170+diagramRadius*z,deg=Math.atan2(p[1],p[0])*180/Math.PI;
 $('marker').setAttribute('cx',String(cx));$('marker').setAttribute('cy',String(cy));
 $('ray').setAttribute('x2',String(cx));$('ray').setAttribute('y2',String(cy));
 $('hour').textContent='Elapsed '+hours+' h';
 $('longitude').textContent='Longitude '+(Math.abs(deg)<.0005?'0.000':deg.toFixed(3))+'°';
 $('naive').setAttribute('aria-pressed',String(!corrected));$('corrected').setAttribute('aria-pressed',String(corrected));
}
$('naive').addEventListener('click',()=>{corrected=false;update();});
$('corrected').addEventListener('click',()=>{corrected=true;update();});
$('step').addEventListener('click',()=>{hours=(hours+6)%30;update();});
$('reset').addEventListener('click',()=>{hours=0;update();});
update();

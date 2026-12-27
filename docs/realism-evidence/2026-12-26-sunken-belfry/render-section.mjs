// Matched, metric cross-section diagnostic; NOT a gameplay screenshot.
import * as THREE from 'three';
import {writeFileSync} from 'node:fs';
globalThis.document={getElementById:()=>null};
const {buildBelfryBell}=await import('../../../axiom0-casino/floor/sunken-town-3d.js');
const m=new THREE.MeshStandardMaterial(),g=buildBelfryBell(THREE,m,m,true);
g.updateMatrixWorld(true);
const original=new THREE.CylinderGeometry(.40,.74,.9,14).parameters;
const scale=145, centerY=258;
const X=(x,center)=>center+x*scale, Y=y=>centerY-y*scale;
const polygon=(pairs,center,fill)=>`<polygon points="${pairs.map(([x,y])=>X(x,center)+','+Y(y)).join(' ')}" fill="${fill}" stroke="#d0d9d9" stroke-width="1.2"/>`;
const rect=(x0,y0,x1,y1,center,fill)=>polygon([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],center,fill);
const profile=g.getObjectByName('hollow bronze shell').geometry.parameters.points.map(p=>[p.x,p.y]);
const parts=['overhead headstock','crown hanger','clapper shaft'].map(n=>{
 const a=new THREE.Box3().setFromObject(g.getObjectByName(n));return [a.min.x,a.min.y-g.position.y,a.max.x,a.max.y-g.position.y];
});
const ball=g.getObjectByName('clapper ball'),r=ball.geometry.parameters.radius;
const label=(x,y,txt)=>`<text x="${x}" y="${y}" fill="#dcebed" font-size="15" font-family="sans-serif">${txt}</text>`;
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="880" height="390" viewBox="0 0 880 390"><rect width="880" height="390" fill="#12252c"/>';
svg+=label(22,26,'SUNKeN TOWN · matched belfry section (scene units ≈ metres)'.replace('SUNKeN','SUNKEN'));
for(const center of [225,655]){
 svg+=rect(-1.85,.85,1.85,1.45,center,'#66767b');
 svg+=`<path d="M${X(-1.6,center)},${Y(0)}H${X(1.6,center)}" stroke="#65828a" stroke-dasharray="4 4"/>`;
}
svg+=polygon([[-original.radiusBottom,-original.height/2],[original.radiusBottom,-original.height/2],[original.radiusTop,original.height/2],[-original.radiusTop,original.height/2]],225,'#7c8586');
svg+=`<path d="M${X(0,225)},${Y(.45)}V${Y(.85)}" stroke="#fbc075" stroke-width="2"/>`;
svg+=label(237,166,'0.40 gap');
for(const sign of [-1,1])svg+=polygon(profile.map(([r,y])=>[r*sign,y]),655,'#557c6e');
for(const [a,b,c,d] of parts)svg+=rect(a,b,c,d,655,'#79868b');
svg+=`<circle cx="${655}" cy="${Y(ball.position.y)}" r="${r*scale}" fill="#79868b" stroke="#d0d9d9"/>`;
svg+=label(48,365,'BEFORE · closed cylinder / no mount');
svg+=label(465,365,'AFTER · hollow wall, headstock and clapper');
svg+='</svg>';
writeFileSync(new URL('belfry-section.svg',import.meta.url),svg);

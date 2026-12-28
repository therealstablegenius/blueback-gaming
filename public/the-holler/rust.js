import * as T from './vendor/three.module.js';
export const rustConfig=Object.freeze({rib_frequency:18,roughness_base:.78,roughness_wet_cavity:.18,metalness_unoxidized:.65,metalness_rust:.05,normal_strength:1.15});
const hash=(x,y)=>{let a=Math.imul(x+57,374761393)+Math.imul(y+19,668265263);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295};
function noise(x,y){let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);let a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return T.MathUtils.lerp(T.MathUtils.lerp(a,b,fx),T.MathUtils.lerp(c,d,fx),fy)}
export function makeCorrugatedRust(){
 const W=512,H=512,N=W*H*4,c=new Uint8Array(N),n=new Uint8Array(N),orm=new Uint8Array(N),p=rustConfig;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/W,v=y/H,angle=u*p.rib_frequency*6.2831853,cavity=(1-Math.cos(angle))*.5,rust=T.MathUtils.smoothstep(noise(u*12,v*10)*.75+noise(u*57,v*47)*.25,.27,.69),wet=cavity*T.MathUtils.smoothstep(noise(u*17,v*8),.33,.72),grain=(hash(x,y)-.5)*20;const k=(y*W+x)*4;
 const oxidized=[110,74,54],bare=[91,110,108];for(let j=0;j<3;j++)c[k+j]=Math.max(0,Math.min(255,T.MathUtils.lerp(bare[j],oxidized[j],rust)*(1-wet*.23)+grain));c[k+3]=255;
 const dx=Math.sin(angle)*.88+(hash(x,y)-.5)*.13,dy=(noise(u*60,v*60)-.5)*.16,l=Math.hypot(dx,dy,1);n[k]=128+127*dx/l;n[k+1]=128+127*dy/l;n[k+2]=128+127/l;n[k+3]=255;orm[k]=255;orm[k+1]=255*T.MathUtils.lerp(p.roughness_base,p.roughness_wet_cavity,wet);orm[k+2]=255*T.MathUtils.lerp(p.metalness_unoxidized,p.metalness_rust,rust);orm[k+3]=255}
 function tex(data,srgb){let t=new T.DataTexture(data,W,H);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t}
 const color=tex(c,true),normal=tex(n,false),packed=tex(orm,false);
 return new T.MeshStandardMaterial({name:'holler_night_horror/corrugated_iron_rust',map:color,normalMap:normal,normalScale:new T.Vector2(p.normal_strength,p.normal_strength),roughness:1,roughnessMap:packed,metalness:1,metalnessMap:packed})
}

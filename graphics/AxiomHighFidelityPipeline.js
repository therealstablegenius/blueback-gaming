import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ResourceScope} from './ResourceScope.js';
export class AxiomHighFidelityPipeline {
 constructor(engine,scope,options={}){
  if(!engine?.renderer||!engine.scene||!engine.camera||!scope?.track)throw Error('Engine and ResourceScope required');
  this.engine=engine;this.scope=new ResourceScope('cinematic',scope);
  this.options={enableBloom:true,bloomStrength:.22,bloomRadius:.55,bloomThreshold:.88,grainAmount:.04,envIntensity:.75,...options};
  this.elapsed=0;
 }
 init(){
  if(this.composer||this.scope.disposed)return this;
  const {renderer:r,scene:s,camera:c}=this.engine,o=this.options,own=x=>this.scope.track(x);
  const previous=s.environment,intensity=s.environmentIntensity;
  try{
   const generator=own(new T.PMREMGenerator(r)),room=new RoomEnvironment();
   try{this.envRenderTarget=own(generator.fromScene(room,.04));}finally{room.dispose();}
   s.environment=this.envRenderTarget.texture;s.environmentIntensity=o.envIntensity;
   this.scope.track({},()=>{if(s.environment===this.envRenderTarget.texture){s.environment=previous;s.environmentIntensity=intensity;}});
   const composer=this.composer=own(new EffectComposer(r));
   const add=pass=>{composer.addPass(own(pass));return pass;};
   add(new RenderPass(s,c));
   if(o.enableBloom)this.bloomPass=add(new UnrealBloomPass(r.getSize(new T.Vector2()),o.bloomStrength,o.bloomRadius,o.bloomThreshold));
   this.grainPass=add(new ShaderPass({
    uniforms:{tDiffuse:{value:null},uAmount:{value:o.grainAmount},uTime:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D tDiffuse;uniform float uAmount,uTime;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime*17.3),vec2(127.1,311.7)))*43758.5453)-.5;gl_FragColor=vec4(max(c.rgb+n*uAmount,vec3(0.)),c.a);}'
   }));add(new OutputPass());return this;
  }catch(e){this.dispose();throw e;}
 }
 createProceduralPBRMaterial(preset='plaster',o={}){
  const [rgb,rough,metal]=({plaster:[[168,152,134],.88,.02],limestone:[[110,116,126],.92,.05],walnut:[[74,47,31],.62,.08],brushedMetal:[[92,102,116],.34,.85]})[preset]||[[168,152,134],.88,.02];
  const n=T.MathUtils.clamp(Math.floor(o.size||1024),16,2048),owner=o.scope||this.scope;
  const maps=[0,1,2].map(k=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
   const ctx=canvas.getContext('2d'),image=ctx.createImageData(n,n);let seed=123;
   for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=seed/4294967296-.5+(metal>.5||preset==='walnut'?.22*Math.sin(i/n*.35):0);
    for(let j=0;j<3;j++)image.data[4*i+j]=k===0?rgb[j]+55*v:k===1?128+150*v:235-34*Math.abs(v);
    image.data[4*i+3]=255;
   }
   ctx.putImageData(image,0,0);const t=owner.track(new T.CanvasTexture(canvas));if(!k)t.colorSpace=T.SRGBColorSpace;
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(o.repeatX??2,o.repeatY??2);t.anisotropy=Math.min(8,this.engine.renderer.capabilities.getMaxAnisotropy());return t;
  });
  return owner.track(new T.MeshStandardMaterial({map:maps[0],bumpMap:maps[1],roughnessMap:maps[2],bumpScale:o.bumpScale??.03,roughness:o.roughness??rough,metalness:o.metalness??metal}));
 }
 render(dt=1/60,elapsed=this.elapsed+dt){if(this.scope.disposed||!this.composer)return;this.elapsed=elapsed;this.grainPass.uniforms.uTime.value=elapsed;this.composer.render(dt);}
 resize(w,h){if(!this.scope.disposed&&this.composer){this.composer.setPixelRatio(this.engine.renderer.getPixelRatio());this.composer.setSize(Math.max(1,w),Math.max(1,h));}}
 async captureStill(w=2560,h=1440,type='image/png',quality=.95){
  if(!this.composer||this.scope.disposed||![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=4096)||w*h>8294400)throw Error('Invalid capture dimensions or inactive pipeline');
  const {renderer:r,camera:c}=this.engine,size=r.getSize(new T.Vector2()),aspect=c.aspect,comp=this.composer;
  const target=r.getRenderTarget(),screen=comp.renderToScreen,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  try{
   c.aspect=w/h;c.updateProjectionMatrix();comp.renderToScreen=false;comp.setPixelRatio(1);comp.setSize(w,h);
   const output=comp.passes.at(-1),original=output.render,rt=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace});
   try{
    output.render=function(renderer,write,read,...args){return original.call(this,renderer,rt,read,...args);};
    comp.render(0);const pixels=new Uint8Array(w*h*4);r.readRenderTargetPixels(rt,0,0,w,h,pixels);
    const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)img.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);
    ctx.putImageData(img,0,0);
   }finally{output.render=original;rt.dispose();}
  }finally{comp.renderToScreen=screen;r.setRenderTarget(target);c.aspect=aspect;c.updateProjectionMatrix();this.resize(size.x,size.y);}
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Capture failed')),type,quality));
 }
 dispose(){this.scope.dispose();this.composer=null;}
}
export default AxiomHighFidelityPipeline;

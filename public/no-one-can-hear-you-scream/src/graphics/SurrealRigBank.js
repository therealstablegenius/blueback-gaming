/**
 * Original procedural 3D silhouettes and surreal scene props.
 * No collision, combat, puzzle or mission-state dependencies.
 */
import * as THREE from '../../vendor/three.module.js';
import {AxiomResourceTracker} from './AxiomResourceTracker.js';
import {ResourceScope} from './ResourceScope.js';
const finite=(n,fallback,min,max)=>Number.isFinite(n)?THREE.MathUtils.clamp(n,min,max):fallback;
export class SurrealRigBank {
  constructor(engine=new AxiomResourceTracker()){
    if(typeof engine.trackResource!=='function'||typeof engine.releaseResource!=='function')throw new TypeError('Resource owner must implement trackResource and releaseResource');
    this.engine=engine;this.scope=new ResourceScope('surreal-rig-bank',engine);this.mixers=this.scope.mixers;this.resources=this.scope.resources;this.animations=[];this.group=new THREE.Group();this.group.name='SurrealRigBank';this.elapsed=0;this.disposed=false;
  }
  track(resource,release){
    if(this.disposed)throw new Error('SurrealRigBank already disposed');
    return this.scope.track(resource,release);
  }
  _add(group){this.group.add(group);return group;}
  createSilhouetteRig(name='mirror_silhouette',options={}){
    const color=options.color??0x9ab4d6,opacity=finite(options.opacity,.72,0,1),height=finite(options.height,1.8,.5,4);
    // Lathe profile creates a humanlike shoulders/neck/head outline; all rig weights are normalized.
    const shape=[[.01,0],[.13,.025],[.16,.28],[.19,.47],[.14,.59],[.26,.72],[.26,.76],[.095,.8],[.075,.83],[.12,.86],[.125,.92],[.09,.98],[.01,1]];
    const geo=this.track(new THREE.LatheGeometry(shape.map(([r,y])=>new THREE.Vector2(r*height,y*height)),24));
    const pos=geo.attributes.position,distorted=new Float32Array(pos.count*3),echo=new Float32Array(pos.count*3),indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)*.64,t=THREE.MathUtils.clamp(y/height,0,1),j=i*3,k=i*4;
      pos.setZ(i,z);
      const wave=Math.sin(t*Math.PI*2)*.13;
      distorted[j]=x*(1+wave);distorted[j+1]=y*1.18;distorted[j+2]=z*(1-wave);
      echo[j]=x+Math.sin(t*7)*height*.09;echo[j+1]=y*(.96+.04*Math.cos(t*4));echo[j+2]=z*(1+.12*Math.sin(t*10));
      if(t<.35){indices[k]=0;indices[k+1]=1;weights[k]=1-t/.35;weights[k+1]=t/.35;}
      else if(t<.8){indices[k]=1;indices[k+1]=2;weights[k]=1-(t-.35)/.45;weights[k+1]=(t-.35)/.45;}
      else{indices[k]=2;weights[k]=1;}
    }
    pos.needsUpdate=true;geo.computeVertexNormals();geo.morphAttributes.position=[new THREE.BufferAttribute(distorted,3),new THREE.BufferAttribute(echo,3)];geo.computeBoundingBox();geo.computeBoundingSphere();
    geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
    const pelvis=new THREE.Bone(),spine=new THREE.Bone(),head=new THREE.Bone();
    pelvis.name='pelvis';spine.name='spine';head.name='head';spine.position.y=height*.35;head.position.y=height*.45;pelvis.add(spine);spine.add(head);
    const skeleton=this.track(new THREE.Skeleton([pelvis,spine,head]));
    const mat=this.track(new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.2,roughness:.35,metalness:.15,transparent:opacity<1,opacity,depthWrite:opacity===1,side:THREE.DoubleSide}));
    const mesh=new THREE.SkinnedMesh(geo,mat);mesh.name=name;mesh.add(pelvis);mesh.updateMatrixWorld(true);mesh.bind(skeleton);mesh.normalizeSkinWeights();mesh.frustumCulled=false;
    // Allocate and register the actual bone texture. Its disposer detaches it first, preventing a second disposal by Skeleton.dispose().
    skeleton.computeBoneTexture();const boneTexture=skeleton.boneTexture;
    this.track(boneTexture,()=>{if(skeleton.boneTexture===boneTexture)skeleton.boneTexture=null;boneTexture.dispose();});
    const root=new THREE.Group();root.name=name+'_rig';root.add(mesh);this._add(root);
    const helper=new THREE.SkeletonHelper(mesh);helper.name=name+'_skeleton_debug';helper.visible=!!options.debug;
    this.track(helper.geometry);this.track(helper.material);this.group.add(helper);
    const clip=new THREE.AnimationClip('memory-breath',4,[
      new THREE.NumberKeyframeTrack('.morphTargetInfluences[0]',[0,1.3,2.7,4],[0,.8,.24,0]),
      new THREE.NumberKeyframeTrack('.morphTargetInfluences[1]',[0,1.4,2.8,4],[.15,0,.7,.15]),
      new THREE.NumberKeyframeTrack('.bones[spine].rotation[z]',[0,2,4],[0,.15,0]),
      new THREE.NumberKeyframeTrack('.bones[head].rotation[y]',[0,2,4],[-.12,.16,-.12])
    ]);
    const mixer=this.registerMixer(new THREE.AnimationMixer(mesh));mixer.clipAction(clip).play();
    return {root,mesh,skeleton,helper,mixer,bones:{pelvis,spine,head}};
  }
  createThresholdFrame(name='threshold_frame',options={}){
    const width=finite(options.width,2.2,.7,6),height=finite(options.height,3.2,1,6),depth=finite(options.depth,.35,.08,1),group=new THREE.Group();group.name=name;
    const uTime={value:0};
    const frameMat=this.track(new THREE.MeshStandardMaterial({color:0x35343b,roughness:.68,metalness:.27}));
    frameMat.onBeforeCompile=shader=>{
      shader.uniforms.uSurrealTime=uTime;shader.vertexShader='uniform float uSurrealTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(position.y * 3.8 + uSurrealTime * 1.2) * 0.035;');
    };
    frameMat.customProgramCacheKey=()=> 'surreal-threshold-warp-v1';
    const post=this.track(new THREE.BoxGeometry(.18,height,depth,2,16,2)),top=this.track(new THREE.BoxGeometry(width+.36,.23,depth,16,2,2));
    const left=new THREE.Mesh(post,frameMat),right=new THREE.Mesh(post,frameMat),lintel=new THREE.Mesh(top,frameMat);left.position.set(-width/2,height/2,0);right.position.set(width/2,height/2,0);lintel.position.set(0,height,0);group.add(left,right,lintel);
    const geo=this.track(new THREE.PlaneGeometry(width-.1,height-.1,16,24));
    const mat=this.track(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:{value:0},uColorA:{value:new THREE.Color(options.colorA??0x0b1018)},uColorB:{value:new THREE.Color(options.colorB??0x3a6ea5)}},
      vertexShader:'uniform float uTime; varying vec2 vUv; void main(){vUv=uv;vec3 p=position;p.z+=sin(uv.y*6.2831+uTime*1.6)*.08*uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader:'uniform float uTime;uniform vec3 uColorA;uniform vec3 uColorB;varying vec2 vUv;void main(){float bands=.5+.5*sin(vUv.y*18.-uTime*2.2+vUv.x*4.);float edge=smoothstep(0.,.15,vUv.x)*(1.-smoothstep(.85,1.,vUv.x));gl_FragColor=vec4(mix(uColorA,uColorB,bands*.6),.22+.57*edge);}'
    }));
    const portal=new THREE.Mesh(geo,mat);portal.position.set(0,height/2,0);group.add(portal);this._add(group);
    const update=elapsed=>{uTime.value=elapsed;mat.uniforms.uTime.value=elapsed;};this.animations.push(update);
    return {group,portal,update};
  }
  createMemoryTotem(name='memory_totem',options={}){
    const group=new THREE.Group();group.name=name;const type=options.type==='record'?'record':'cassette',size=finite(options.size,1,.4,2);
    group.scale.setScalar(size);const shell=this.track(new THREE.MeshStandardMaterial({color:type==='record'?0x121316:0x605245,roughness:.46,metalness:.26}));
    const accent=this.track(new THREE.MeshStandardMaterial({color:options.color??0xd2a06e,emissive:options.color??0xd2a06e,emissiveIntensity:.18,roughness:.5}));
    const pedestal=new THREE.Mesh(this.track(new THREE.CylinderGeometry(.38,.48,.85,10)),shell);pedestal.position.y=.425;group.add(pedestal);
    let display;
    if(type==='record'){
      display=new THREE.Mesh(this.track(new THREE.CylinderGeometry(.48,.48,.055,48)),shell);display.rotation.x=Math.PI/2;display.position.y=1.18;group.add(display);
      const label=new THREE.Mesh(this.track(new THREE.CylinderGeometry(.13,.13,.062,24)),accent);display.add(label);
      for(const r of [.22,.31,.4]){const groove=new THREE.Mesh(this.track(new THREE.TorusGeometry(r,.008,6,40)),accent);groove.rotation.x=Math.PI/2;groove.position.y=.034;display.add(groove);}
    }else{
      display=new THREE.Mesh(this.track(new THREE.BoxGeometry(.82,.52,.16)),shell);display.position.y=1.17;group.add(display);
      const label=new THREE.Mesh(this.track(new THREE.BoxGeometry(.69,.19,.018)),accent);label.position.set(0,.105,.091);display.add(label);
      const reelGeo=this.track(new THREE.TorusGeometry(.115,.035,8,24));for(const x of [-.2,.2]){const reel=new THREE.Mesh(reelGeo,accent);reel.position.set(x,-.06,.1);display.add(reel);}
    }
    this._add(group);this.animations.push(t=>{display.position.y=1.18+Math.sin(t*1.8)*.065;display.rotation.z=Math.sin(t*.8)*.1;});
    return {group,display,type};
  }
  createLimestoneMirror(name='limestone_mirror',options={}){
    const group=new THREE.Group();group.name=name;const pixels=new Uint8Array(64*64*4);let state=19271;
    for(let i=0;i<pixels.length;i+=4){state=(state*1664525+1013904223)>>>0;const v=118+(state%56);pixels[i]=v;pixels[i+1]=v-4;pixels[i+2]=v-12;pixels[i+3]=255;}
    const stone=this.track(new THREE.DataTexture(pixels,64,64,THREE.RGBAFormat));stone.colorSpace=THREE.SRGBColorSpace;stone.needsUpdate=true;stone.wrapS=stone.wrapT=THREE.RepeatWrapping;stone.repeat.set(3,3);
    const stoneMat=this.track(new THREE.MeshStandardMaterial({color:0xb3ab9d,map:stone,roughness:.94}));
    const paneMat=this.track(new THREE.MeshStandardMaterial({color:0x17232d,metalness:.71,roughness:.25,emissive:0x304250,emissiveIntensity:.35}));
    const vert=this.track(new THREE.BoxGeometry(.22,2.7,.3)),horiz=this.track(new THREE.BoxGeometry(2.05,.18,.3));
    for(const sign of [-1,1]){const side=new THREE.Mesh(vert,stoneMat);side.position.set(sign,1.35,0);group.add(side);}
    for(const y of [.1,2.6]){const bar=new THREE.Mesh(horiz,stoneMat);bar.position.y=y;group.add(bar);}
    const pane=new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.78,2.3)),paneMat);pane.position.set(0,1.35,-.13);group.add(pane);
    this._add(group);
    const rig=this.createSilhouetteRig(name+'_echo',{height:1.82,color:options.color??0xabe2dd,opacity:.65,debug:options.debug});rig.root.position.set(0,.27,.06);rig.root.scale.x=-1;group.add(rig.root);
    // A scripted mirror echo, not a framebuffer or live physical reflection.
    return {group,rig,pane};
  }
  createDissolvePlane(name='stage_dissolve',options={}){
    const group=new THREE.Group();group.name=name;
    const mat=this.track(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:{value:0},uProgress:{value:finite(options.progress,.12,0,1)},uColor:{value:new THREE.Color(options.color??0x71b8e3)}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float uProgress;uniform float uTime;uniform vec3 uColor;varying vec2 vUv;void main(){vec2 cell=floor(vUv*vec2(48.,32.));float n=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);float field=mix(n,vUv.y,.32);if(field<uProgress)discard;float rim=1.-smoothstep(0.,.075,field-uProgress);float pulse=.77+.13*sin(uTime*1.4+vUv.y*15.);gl_FragColor=vec4(mix(uColor,vec3(.95,.92,.8),rim),(.30+.56*rim)*pulse);}'
    }));
    const mesh=new THREE.Mesh(this.track(new THREE.PlaneGeometry(finite(options.width,3,.5,8),finite(options.height,3,.5,8))),mat);mesh.position.y=finite(options.height,3,.5,8)/2;group.add(mesh);this._add(group);
    this.animations.push(t=>{mat.uniforms.uTime.value=t;});
    return {group,mesh,setProgress:n=>{mat.uniforms.uProgress.value=finite(n,0,0,1);}};
  }
  registerMixer(mixer){
    if(!mixer||this.mixers.has(mixer))return mixer;
    return this.scope.trackMixer(mixer);
  }
  update(dt,{reducedMotion=false}={}){
    if(this.disposed)return;
    const delta=finite(dt,0,0,.1);if(!reducedMotion)this.elapsed+=delta;
    this.scope.updateMixers(reducedMotion?0:delta);
    for(const animate of this.animations)animate(this.elapsed);
  }
  dispose(){
    if(this.disposed)return;this.disposed=true;this.group.removeFromParent();
    try{this.scope.dispose();}finally{this.animations.length=0;this.group.clear();}
  }
  get diagnostics(){return {resources:this.resources.size,mixers:this.mixers.size,objects:this.group.children.length,elapsed:this.elapsed,disposed:this.disposed};}
}
export default SurrealRigBank;

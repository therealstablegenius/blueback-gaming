// Cave expedition traversal prototype: rappel shaft, forced-crawl squeeze, flooded pocket with eel and currents. Reconstructed from a pasted prototype, with the template literals repaired and the three.js import pointed at the shared module.
import * as THREE from './three.module.js';

    // ==========================================
    // 1. SCENE, RENDERER & LIGHTING SETUP
    // ==========================================
    const stage=document.querySelector('#stage');
    const quality=new URLSearchParams(location.search).get('quality')||'auto';
    const high=quality==='high',low=quality==='low'||(!high&&matchMedia('(pointer: coarse)').matches);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090d);
    const dryFogColor = new THREE.Color(0x07090d);
    const waterFogColor = new THREE.Color(0x03262e);
    scene.fog = new THREE.FogExp2(dryFogColor.getHex(), 0.028);

    const camera = new THREE.PerspectiveCamera(65, 1, 0.065, 125);
    const renderer = new THREE.WebGLRenderer({ antialias: high, powerPreference:'high-performance' });
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    // Software-only rendering needs a conservative starting resolution. Local only, no telemetry.
    const gl=renderer.getContext(),debugRenderer=gl.getExtension('WEBGL_debug_renderer_info');
    const software=debugRenderer&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL)||'');
    let renderScale=!high&&software?.78:1;
    stage.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','Rendered cave expedition with explorer and traversal route');
    function resize(){
      const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
      camera.aspect=w/h;camera.fov=THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI*32.5/180)*Math.max(1,.95/camera.aspect))),60,82);camera.updateProjectionMatrix();
      renderer.setPixelRatio(renderScale*Math.min(devicePixelRatio,low?1:1.4,Math.sqrt(1920*1080/(w*h))));renderer.setSize(w,h,false);
    }
    const ambient=new THREE.HemisphereLight(0x8a9cba,0x584b3e,high?1.05:1.65);scene.add(ambient);
    const fill=new THREE.DirectionalLight(0xe9cba5,high?1.25:1.5);fill.position.set(4,9,6);scene.add(fill);
    if(high){
      // Authored synthetic radiance field, not a captured HDRI or scene-correct reflection.
      const w=128,h=64,a=new Float32Array(w*h*4);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,i=(y*w+x)*4,light=3*Math.exp(-((v-.18)**2)/.025),side=.8*Math.pow(Math.abs(Math.cos(u*Math.PI*2)),20)*Math.exp(-((v-.5)**2)/.03);a[i]=.07+light+side;a[i+1]=.10+light*.87+side*.7;a[i+2]=.13+light*.68+side*.5;a[i+3]=1;}
      const env=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.FloatType);env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.LinearSRGBColorSpace;env.needsUpdate=true;scene.environment=env;scene.environmentIntensity=.65;
    }
    const mat=(color,roughness=.8,extras={})=>high?new THREE.MeshStandardMaterial({color,roughness,...extras}):new THREE.MeshLambertMaterial({color,...Object.fromEntries(Object.entries(extras).filter(([k])=>['map','side','vertexColors','emissive','emissiveIntensity','transparent','opacity'].includes(k)))});
    const lerp=(a,b,t)=>a+(b-a)*t;
    const sstep=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function stoneMaps(seed, size) {
  const hash = (x,y) => { let n = Math.imul(x + seed, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  function n(u,v,w,h=w) {
    const x=u*w,y=v*h, ix=Math.floor(x),iy=Math.floor(y), fx=x-ix,fy=y-iy;
    const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy),wrap=(i,m)=>(i%m+m)%m;
    const H=(i,j)=>hash(wrap(i,w),wrap(j,h)+w*17+h*23);
    return lerp(lerp(H(ix,iy),H(ix+1,iy),a),lerp(H(ix,iy+1),H(ix+1,iy+1),a),b);
  }
  const color = new Uint8Array(size*size*4), detail = new Uint8Array(color.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size, macro=n(u,v,5), medium=n(u,v,17), fine=n(u,v,64), grain=n(u,v,128);
    const warp=n(u,v,6,5), strata=n(u+.045*Math.sin(v*6.283),v+.045*(warp-.5),7,29);
    const fissure=sstep(.79,.94,n(u+.035*(medium-.5),v+.035*(macro-.5),23,26)), pits=sstep(.66,.92,n(u,v,47));
    const mineral=sstep(.30,.80,macro*.65+medium*.35);
    const height=.5+(macro-.5)*.18+(medium-.5)*.24+(fine-.5)*.28+(grain-.5)*.10+(strata-.5)*.13-fissure*.15-pits*.11;
    const base=116+macro*22+medium*23+(strata-.5)*18+(fine-.5)*29+(grain-.5)*18-fissure*26-pits*16+mineral*10;
    const k=(y*size+x)*4, byte=v=>Math.round(Math.max(0,Math.min(255,v)));
    color[k]=byte(base*1.04+5*mineral);color[k+1]=byte(base*.98);color[k+2]=byte(base*.88+7*(1-mineral));color[k+3]=255;
    detail[k]=byte(height*255);detail[k+1]=byte(190+48*medium-65*mineral);detail[k+2]=detail[k];detail[k+3]=255;
  }
  function tex(data, srgb) {const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t;}
  return {map:tex(color,true), detail:tex(detail,false)};
}


    const maps=stoneMaps(4017,low?256:512);
    const stone=(color,inside=false,wet=false)=>high?
      new THREE.MeshStandardMaterial({color,map:maps.map,bumpMap:maps.detail,bumpScale:wet?.065:.09,roughnessMap:maps.detail,roughness:wet?.63:1,side:inside?THREE.BackSide:THREE.FrontSide}):
      new THREE.MeshLambertMaterial({color,map:maps.map,side:inside?THREE.BackSide:THREE.FrontSide});
    const rockMat=stone(0xaaa099),crawlMat=stone(0xa99b8b,true),wetMat=stone(0x749c99,true,true);
    function rockBlock(w,h,d,x,y,z){
      // Continuous coordinates preserve the original floor profile and cliff face.
      const g=new THREE.BoxGeometry(w,h,d,Math.ceil(w/(high?.8:1.45)),Math.ceil(h/(high?.7:1.15)),Math.ceil(d/(high?.8:1.45)));
      const pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
      for(let i=0;i<pos.count;i++){
        const px=pos.getX(i)+x,py=pos.getY(i)+y,pz=pos.getZ(i)+z;
        const a=Math.sin(px*2.15+py*1.37+pz*1.79)*Math.sin(pz*2.51-py*2.1+px*.83);
        const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
        const edge=Math.min(Math.abs(nx)>.5?1:w/2-Math.abs(pos.getX(i)),Math.abs(ny)>.5?1:h/2-Math.abs(pos.getY(i)),Math.abs(nz)>.5?1:d/2-Math.abs(pos.getZ(i)));
        const surface=(1+a)*.035*THREE.MathUtils.clamp(edge*4,0,1);
        // Floor tops never rise above the original floor; cliff stays solid.
        pos.setXYZ(i,pos.getX(i)-nx*surface,pos.getY(i)-ny*surface,pos.getZ(i)-nz*surface);
        uv.setXY(i,(Math.abs(nx)>.5?pz:px)/2.8,(Math.abs(ny)>.5?pz:py)/2.8);
      }
      g.computeVertexNormals();const m=new THREE.Mesh(g,rockMat);m.position.set(x,y,z);scene.add(m);return m;
    }
    function roughTube(curve,radius,rings,sides,material){
      const geo=new THREE.TubeGeometry(curve,rings,radius,sides,false),p=geo.attributes.position,uv=geo.attributes.uv,v=new THREE.Vector3();
      for(let i=0;i<=rings;i++){const c=curve.getPointAt(i/rings);
        for(let j=0;j<=sides;j++){const a=j%sides/sides*Math.PI*2,k=i*(sides+1)+j;
          v.fromBufferAttribute(p,k).sub(c);const wave=.5+.27*Math.sin(a*5+i*.43)+.17*Math.sin(a*9-i*.71);
          v.multiplyScalar(1+Math.max(0,wave)*.075);v.add(c);p.setXYZ(k,v.x,v.y,v.z);uv.setXY(k,j/sides*Math.round(2*Math.PI*radius/2.8),i/rings*curve.getLength()/2.8);
        }
      }
      geo.computeVertexNormals();const normals=geo.attributes.normal,b=new THREE.Vector3();
      for(let i=0;i<=rings;i++){const a=i*(sides+1),z=a+sides;v.fromBufferAttribute(normals,a).add(b.fromBufferAttribute(normals,z)).normalize();normals.setXYZ(a,v.x,v.y,v.z);normals.setXYZ(z,v.x,v.y,v.z);}
      const m=new THREE.Mesh(geo,material);scene.add(m);return m;
    }
    // Authored surrounding shaft/chamber, open ends connect to the original traversal.
    function cavernShell(z0,z1,w,bottom,top){
      const rings=Math.ceil(Math.abs(z1-z0)/(high?.65:1.15)),sides=high?40:low?18:26,xyz=[],uv=[],ix=[],col=[];
      for(let i=0;i<=rings;i++){
        const z=lerp(z0,z1,i/rings);
        for(let j=0;j<=sides;j++){
          const a=j/sides*Math.PI*2,c=Math.cos(a),sn=Math.sin(a),q=Math.sin(a*7+i*.41)*.22+Math.sin(a*3-i*.63)*.36;
          const x=c*(w+q+.35*Math.cos(i*.47)),y=Math.max(bottom,(bottom+top)*.5+sn*((top-bottom)*.5+q));
          xyz.push(x,y,z);uv.push(j/sides*Math.round(Math.PI*(w+(top-bottom)*.5)/2.8),i/rings*Math.abs(z1-z0)/2.8);
          const shade=.75+.18*Math.sin(i*.41+a*4)+.1*Math.sin(i*1.2-a*5);col.push(shade,shade,shade*.97);
        }
      }
      for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){let a=i*(sides+1)+j,b=a+sides+1;ix.push(a,b,a+1,b,b+1,a+1);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
      const m=stone(0xa59a89,true);m.vertexColors=true;scene.add(new THREE.Mesh(g,m));
    }
    cavernShell(14,-12,7.8,-1.3,19.0);
    cavernShell(-73,-88,5.5,-1.3,6.0);


    // ==========================================
    // 2. PLAYER (WEREWOLF EXPLORER) & HEADLAMP
    // ==========================================
    const playerGroup = new THREE.Group();
    playerGroup.position.set(0, 12, 3); // Start on upper cliff ledge

    const fur=mat(0x59483c,.94),darkFur=mat(0x352d27,.95),lightFur=mat(0x88725e,.91),rubber=mat(0x272e30,.9),harness=mat(0x314946,.8),webbing=mat(0x9f7751,.9),metal=mat(0x888c89,.42,{metalness:.7}),ivory=mat(0xc9b697,.62);
    const sphereGeo=new THREE.SphereGeometry(1,high?20:low?8:10,high?14:low?6:8),boxGeo=new THREE.BoxGeometry(1,1,1),coneGeo=new THREE.ConeGeometry(1,1,high?12:7);
    function part(parent,g,m,x,y,z,sx,sy,sz){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);parent.add(a);return a;}
    function pivot(parent,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
    const model=pivot(playerGroup,0,0,0),hip=pivot(model,0,.89,0),torso=pivot(hip,0,.04,0),head=pivot(torso,0,.72,-.08);
    part(hip,sphereGeo,darkFur,0,.02,0,.29,.23,.22);
    part(torso,sphereGeo,fur,0,.35,0,.34,.44,.26);
    part(torso,sphereGeo,lightFur,0,.32,-.17,.23,.33,.15);
    // Original expedition pack: padded shell, shallow outer compartment and compression webbing.
    // Keep the entire visual kit inside the previous pack envelope (no collision/rig changes).
    const pack=pivot(torso,0,.32,.22);
    pack.name='expedition-pack';
    const outline=new THREE.Shape();
    outline.moveTo(-.36,-.42);outline.lineTo(.36,-.42);outline.quadraticCurveTo(.42,-.42,.42,-.36);
    outline.lineTo(.42,.36);outline.quadraticCurveTo(.42,.42,.36,.42);
    outline.lineTo(-.36,.42);outline.quadraticCurveTo(-.42,.42,-.42,.36);
    outline.lineTo(-.42,-.36);outline.quadraticCurveTo(-.42,-.42,-.36,-.42);
    const packGeo=new THREE.ExtrudeGeometry(outline,{depth:.84,bevelEnabled:true,bevelThickness:.08,
      bevelSize:.08,bevelSegments:high?2:1,curveSegments:high?3:1,steps:1});
    packGeo.center();packGeo.computeBoundingBox();
    const packSize=packGeo.boundingBox.getSize(new THREE.Vector3());
    packGeo.scale(1/packSize.x,1/packSize.y,1/packSize.z);
    const packFabric=mat(0x50615a,.93),packEdge=mat(0x283c39,.94),packStrap=mat(0x796749,.92);
    part(pack,packGeo,harness,0,0,-.025,.49,.54,.21);
    part(pack,packGeo,packEdge,0,-.074,.068,.405,.30,.114);
    part(pack,packGeo,packFabric,0,-.078,.086,.355,.25,.086);
    part(pack,packGeo,packFabric,0,.182,.037,.426,.142,.165);
    // Low/auto use the existing box batch; high preserves the same authored surface colours.
    for(const side of [-1,1]){
      part(pack,boxGeo,packStrap,side*.179,.035,.106,.035,.43,.026);
      part(pack,boxGeo,metal,side*.179,.09,.121,.053,.043,.018);
    }
    part(pack,boxGeo,packEdge,0,.075,.117,.286,.020,.018); // recessed zipper tape
    part(pack,boxGeo,metal,.105,.063,.126,.023,.04,.008); // pull tab
    part(torso,boxGeo,webbing,0,.08,0,.59,.07,.42);
    for(const side of [-1,1]){
      part(torso,boxGeo,webbing,side*.19,.32,-.23,.07,.58,.04);
      part(torso,boxGeo,metal,side*.25,.10,-.21,.08,.10,.045);
    }
    part(head,sphereGeo,fur,0,0,0,.23,.25,.22);
    part(head,sphereGeo,lightFur,0,-.06,-.20,.16,.125,.245);
    part(head,sphereGeo,darkFur,0,-.035,-.40,.084,.057,.053);
    for(const side of [-1,1]){
      const ear=part(head,coneGeo,darkFur,side*.15,.23,.02,.10,.25,.09);ear.rotation.z=-side*.25;
      part(head,sphereGeo,mat(0x9f7737,.48),side*.114,.05,-.17,.034,.022,.023);
      const fang=part(head,coneGeo,ivory,side*.08,-.14,-.28,.024,.08,.024);fang.rotation.z=Math.PI;
    }
    part(head,boxGeo,rubber,0,.095,-.18,.23,.085,.075);
    part(head,boxGeo,new THREE.MeshBasicMaterial({color:0xffebc6}),0,.095,-.227,.13,.055,.035);
    const legs=[],arms=[];
    for(const side of [-1,1]){
      const thigh=pivot(hip,side*.17,-.09,0),shin=pivot(thigh,0,-.37,0),ankle=pivot(shin,0,-.33,0);
      part(thigh,sphereGeo,fur,0,-.17,0,.13,.235,.145);part(shin,sphereGeo,darkFur,0,-.14,.01,.098,.205,.107);part(ankle,sphereGeo,rubber,0,-.025,-.07,.108,.074,.18);
      const upper=pivot(torso,side*.29,.53,0),fore=pivot(upper,0,-.34,0);
      part(upper,sphereGeo,fur,0,-.14,0,.14,.205,.13);part(fore,sphereGeo,darkFur,0,-.14,0,.105,.19,.105);part(fore,sphereGeo,lightFur,0,-.32,-.025,.085,.11,.085);
      legs.push({thigh,shin,ankle});arms.push({upper,fore});
    }
    const tail=pivot(hip,0,.02,.21);part(tail,sphereGeo,darkFur,0,-.23,.13,.10,.29,.11);
    const rig={model,hip,torso,head,legs,arms,tail,phase:0};
    const poseEuler=new THREE.Euler(),poseTarget=new THREE.Quaternion();
    function poseExplorer(dt,mode,forward,right,sprint){
      const moving=forward!==0||right!==0,blend=1-Math.exp(-18*dt);
      const swim=mode==='swim',crawl=mode==='crawl',rap=mode==='rappel';
      if(moving||swim||rap)rig.phase+=dt*(swim?7:crawl?6:rap?4:sprint?12:8);
      // Rotate body and limbs as a presentation rig. No scaling of simulation root.
      if(moving&&!rap)rig.heading=Math.atan2(-right,forward);
      const yaw=rig.heading??0;
      poseEuler.set(swim?-.95:crawl?-1.05:rap?-.18:0,rap?Math.PI:yaw,0,'YXZ');poseTarget.setFromEuler(poseEuler);model.quaternion.slerp(poseTarget,blend);
      hip.position.y=lerp(hip.position.y,swim?.58:crawl?.42:rap?.93:.89,blend);
      torso.rotation.x=lerp(torso.rotation.x,crawl?-.10:swim?-.10:rap?.18:-.10,blend);
      head.rotation.x=lerp(head.rotation.x,swim?.65:crawl?.73:rap?.18:0,blend);
      for(let i=0;i<2;i++){
        const side=i===0?-1:1,wave=moving||swim?Math.sin(rig.phase+i*Math.PI):0;
        const {thigh,shin,ankle}=legs[i],{upper,fore}=arms[i];
        const target=swim?wave*.36:crawl?-1.05+wave*.38:rap?-.65+wave*.12:wave*(sprint?.62:.40);
        thigh.rotation.x=lerp(thigh.rotation.x,target,blend);
        shin.rotation.x=lerp(shin.rotation.x,swim?.2+Math.abs(wave)*.35:crawl?1.38+Math.max(0,wave)*.25:rap?1.14:.13+Math.max(0,-wave)*.53,blend);
        ankle.rotation.x=lerp(ankle.rotation.x,swim?-.24:-(thigh.rotation.x+shin.rotation.x)*.72,blend);
        upper.rotation.x=lerp(upper.rotation.x,swim?-.90+wave*.8:crawl?-1.37+wave*.40:rap?-2.0:wave*-.43,blend);
        upper.rotation.z=lerp(upper.rotation.z,side*(swim?.52:crawl?.28:.10),blend);
        fore.rotation.x=lerp(fore.rotation.x,swim?-.40:crawl?-.75:rap?-.75:-.13,blend);
      }
      tail.rotation.x=.48;tail.rotation.z=reduced.matches?0:Math.sin(rig.phase*.75)*.16;
    }
    // Headlamp / Glowing Eyes Light
    const headLight = new THREE.PointLight(0xffe5b5, high?24:6, 16,2);
    headLight.position.set(0, 1.4, -0.3);
    playerGroup.add(headLight);

    scene.add(playerGroup);
    // Default tier batches joint-attached parts by shared geometry, without changing articulation.
    const rigBatches=[];
    if(!high){
      const groups=new Map();
      model.traverse(o=>{
        if(!o.isMesh||!o.material.isMeshLambertMaterial)return;
        if(!groups.has(o.geometry))groups.set(o.geometry,[]);
        groups.get(o.geometry).push(o);
      });
      for(const [geo,parts] of groups){
        const inst=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:0xffffff}),parts.length);
        inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);inst.frustumCulled=false;
        parts.forEach((part,i)=>{inst.setColorAt(i,part.material.color);part.visible=false;});
        inst.instanceColor.needsUpdate=true;scene.add(inst);rigBatches.push({parts,inst});
      }
    }
    function updateRigBatches(){
      if(!rigBatches.length)return;
      playerGroup.updateMatrixWorld(true);
      for(const {parts,inst} of rigBatches){
        parts.forEach((part,i)=>inst.setMatrixAt(i,part.matrixWorld));
        inst.instanceMatrix.needsUpdate=true;
      }
    }

    // ==========================================
    // 3. STAGE 1: CLIFF LEDGE & RAPPEL SYSTEM
    // ==========================================
    const crystalMat=mat(0x70dad0,.28,{emissive:0x0c826e,emissiveIntensity:1.0,metalness:.12});

    // Upper Ledge Floor (Y = 12, Z from 6 down to 0)
    const upperLedge=rockBlock(10,1,8,0,11.5,4);

    // Vertical Cliff Face (Y from 12 down to 0 at Z = 0)
    const cliffWall=rockBlock(10,13,2,0,5.5,1);

    // Lower Cavern Landing Floor (Y = 0, Z from 0 to -14)
    const lowerFloor=rockBlock(10,1,16,0,-0.5,-6);

    // Rappel Anchor & Rope
    const anchorPos = new THREE.Vector3(0, 12.1, 0);
    const piton = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.05, 8, 16),
      metal
    );
    piton.position.copy(anchorPos);
    scene.add(piton);
    // Surface marker for the existing anchor. This does not create another trigger.
    const anchorRing=new THREE.Mesh(new THREE.TorusGeometry(.25,.038,6,16),mat(0xe6b969,.55,{emissive:0x62421b,emissiveIntensity:.3}));
    anchorRing.rotation.x=Math.PI/2;anchorRing.position.set(0,12.045,.38);scene.add(anchorRing);
    const bolt=new THREE.Mesh(boxGeo,metal);bolt.scale.set(.19,.08,.28);bolt.position.set(0,12.045,.24);scene.add(bolt);

    const ropeGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
    ropeGeo.translate(0, -0.5, 0);
    const ropeMesh = new THREE.Mesh(
      ropeGeo,
      mat(0xd3a268,.91)
    );
    ropeMesh.position.copy(anchorPos);
    scene.add(ropeMesh);

    const rappel = {
      active: false,
      length: 1.5,
      maxLength: 12.0,
      descentVel: 0,
      swingAngle: 0,
      swingVel: 0,
      wallOffset: 0.65
    };

    // ==========================================
    // 4. STAGE 2: TIGHT CRAWLSPACE (Z: -12 to -34)
    // ==========================================
    const crawlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.3, -12),
      new THREE.Vector3(1.2, 1.2, -18),
      new THREE.Vector3(-1.0, 1.2, -26),
      new THREE.Vector3(0, 1.3, -34)
    ]);
    const crawlRadius = 1.35;
    const crawlTunnel=roughTube(crawlCurve,crawlRadius,high?80:low?35:50,high?32:low?16:22,crawlMat);

    // Floor inside crawlspace
    const crawlFloor=rockBlock(6,1,24,0,-0.5,-23);

    // ==========================================
    // 5. STAGE 3: FLOODED POCKET (Z: -34 to -74)
    // ==========================================
    const dipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.5, -34),
      new THREE.Vector3(0, -1.8, -44),
      new THREE.Vector3(1.5, -3.2, -54),
      new THREE.Vector3(-1.0, -2.0, -64),
      new THREE.Vector3(0, 1.5, -74)
    ]);
    const waterRadius = 3.8;
    const waterTube=roughTube(dipCurve,waterRadius,high?108:low?48:68,high?40:low?18:26,wetMat);
    const waterLevelY=0.0;
    // Low-frequency Fresnel-inspired sheen; no simulated refraction or scene reflections.
    const waterMat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec3 vW;uniform float time;
    void main(){vec2 p=vW.xz;float dist=distance(cameraPosition,vW);
    float a=sin(dot(p,vec2(3.,.62))-time*1.5+sin(p.y*.52)*1.2),b=sin(dot(p,vec2(-1.1,4.2))+time*1.7);
    vec3 N=normalize(vec3(.04*a+.024*b,1.,.025*a-.045*b)),V=normalize(cameraPosition-vW);
    float f=.025+.975*pow(1.-abs(dot(N,V)),5.),spec=pow(max(dot(reflect(-V,N),V),0.),28.)*.24/(1.+dist*.12);
    vec3 col=mix(vec3(.015,.071,.066),vec3(.15,.23,.21),f)+vec3(.97,.84,.62)*spec;
    col=mix(col,vec3(.009,.026,.029),1.-exp(-dist*dist*.0027));gl_FragColor=vec4(col,.29+.50*f);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
    const waterPlane=new THREE.Mesh(new THREE.PlaneGeometry(14,34),waterMat);
    waterPlane.rotation.x=-Math.PI/2;waterPlane.position.set(0,waterLevelY,-54);scene.add(waterPlane);
    // Far Dry Exit Sanctuary (Z: -74 to -86)
    const exitFloor=rockBlock(10,1,14,0,-0.5,-79);

    const goalCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), crystalMat);
    goalCrystal.position.set(0, 1.5, -80);
    scene.add(goalCrystal);
    const gems=new THREE.Group();scene.add(gems);
    const gemGeo=new THREE.CylinderGeometry(.02,.32,1,6,1),gemMat=mat(0x499f97,.36,{emissive:0x084a42,emissiveIntensity:.55,metalness:.15});
    const gDummy=new THREE.Object3D(),gemInst=new THREE.InstancedMesh(gemGeo,gemMat,12);
    for(let i=0;i<12;i++){const theta=i*2.39996,r=.85+(i%3)*.21;gDummy.position.set(Math.cos(theta)*r,.38+(i%4)*.12,-80+Math.sin(theta)*r);gDummy.rotation.set(Math.sin(theta)*.34,theta,Math.cos(theta)*.34);gDummy.scale.set(.65+(i%3)*.22,.75+(i%4)*.25,.65+(i%3)*.22);gDummy.updateMatrix();gemInst.setMatrixAt(i,gDummy.matrix);}gemInst.computeBoundingSphere();gems.add(gemInst);
    // Cave formations grown outside the clear central route, instanced in two zones.
    const rockGeo=new THREE.IcosahedronGeometry(1,low?0:1),detailMat=stone(0x8e8072);
    for(const [z0,z1,y,w] of [[9,-10,0,6.3],[-74,-86,0,4.8]]){
      const formations=new THREE.InstancedMesh(rockGeo,detailMat,24);
      for(let i=0;i<24;i++){const z=lerp(z0,z1,i/23),side=i%2?1:-1;gDummy.position.set(side*(w+.2*Math.sin(i*5)),y+.35+Math.abs(Math.sin(i))*1.3,z);gDummy.scale.set(.45+.3*Math.abs(Math.sin(i*2)),.8+Math.abs(Math.sin(i*7))*1.5,.5+.6*Math.abs(Math.cos(i*3)));gDummy.rotation.set(i*.2,i*.7,side*.12);gDummy.updateMatrix();formations.setMatrixAt(i,gDummy.matrix);}formations.computeBoundingSphere();scene.add(formations);
    }

    const goalLight = new THREE.PointLight(0x6ad8c9, high?40:16, 15,2);
    goalLight.position.copy(goalCrystal.position);
    scene.add(goalLight);

    // Bubbles & Bioluminescent Cave Eel
    const bubbles = [];
    const bGeo = new THREE.SphereGeometry(0.06, 6, 6);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xbef6ff, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      m.visible = false;
      scene.add(m);
      bubbles.push({ mesh: m, speed: 1.5 + Math.random() * 1.5 });
    }

    const eelGroup = new THREE.Group();
    const eelSegs = [];
    for(let i=0;i<7;i++){const segment=new THREE.Object3D();segment.position.z=i*.32;eelGroup.add(segment);eelSegs.push(segment);}
    const eelRings=18,eelSides=low?7:10,eelPos=new Float32Array((eelRings+1)*(eelSides+1)*3),eelColor=new Float32Array(eelPos.length),eelIdx=[];
    for(let i=0;i<=eelRings;i++)for(let j=0;j<=eelSides;j++){
      const k=(i*(eelSides+1)+j)*3,a=j/eelSides*Math.PI*2,band=Math.exp(-Math.pow(Math.sin(a)*4,2))*.55;
      eelColor[k]=.15+band*.2;eelColor[k+1]=.34+band;eelColor[k+2]=.32+band*.73;
    }
    for(let i=0;i<eelRings;i++)for(let j=0;j<eelSides;j++){const a=i*(eelSides+1)+j,b=a+eelSides+1;eelIdx.push(a,a+1,b,b,a+1,b+1);}
    const eelGeo=new THREE.BufferGeometry();eelGeo.setAttribute('position',new THREE.BufferAttribute(eelPos,3).setUsage(THREE.DynamicDrawUsage));eelGeo.setAttribute('color',new THREE.BufferAttribute(eelColor,3));eelGeo.setIndex(eelIdx);
    const eelBody=new THREE.Mesh(eelGeo,mat(0x448f86,.58,{vertexColors:true,emissive:0x02493a,emissiveIntensity:.4}));eelBody.frustumCulled=false;eelGroup.add(eelBody);
    const eyeMat=new THREE.MeshBasicMaterial({color:0x99ffe5});
    const eelEyes=[-1,1].map(side=>part(eelSegs[0],sphereGeo,eyeMat,side*.15,.06,-.06,.04,.04,.04));
    function updateEelVisual(){
      for(let i=0;i<=eelRings;i++){
        const t=i/eelRings,u=t*6,k=Math.min(5,Math.floor(u)),x=lerp(eelSegs[k].position.x,eelSegs[k+1].position.x,u-k),z=t*1.92;
        const radius=(.225*(1-t)**.75+.012)*(i===0?.72:1);
        for(let j=0;j<=eelSides;j++){const a=j/eelSides*Math.PI*2,n=(i*(eelSides+1)+j)*3;eelPos[n]=x+Math.cos(a)*radius;eelPos[n+1]=Math.sin(a)*radius*.68;eelPos[n+2]=z;}
      }
      eelGeo.attributes.position.needsUpdate=true;eelGeo.computeVertexNormals();
    }
    updateEelVisual();
    const eelLight = new THREE.PointLight(0x00ffaa, high?13:8, 9,2);
    eelGroup.add(eelLight);
    scene.add(eelGroup);

    // ==========================================
    // 6. INPUT HANDLING & GAME LOOP
    // ==========================================
    const keys={},keyboardHeld=new Set(),pointerHeld=new Map();
    const controlled=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','Space','ShiftLeft']);
    function syncKey(code){keys[code]=keyboardHeld.has(code)||[...pointerHeld.values()].includes(code);}
    function activate(code){
      if(code==='KeyE'){
        const distAnchor=playerGroup.position.distanceTo(anchorPos);
        if(!rappel.active&&distAnchor<2.6){rappel.active=true;rappel.length=1.5;}
        else if(rappel.active)rappel.active=false;
      }
    }
    window.addEventListener('keydown',e=>{
      if(e.target.closest?.('input,textarea,select')||((e.code==='Space'||e.code==='Enter')&&e.target.closest?.('button,summary,a')))return;
      if(!controlled.has(e.code))return;
      e.preventDefault();const was=!!keys[e.code];keyboardHeld.add(e.code);syncKey(e.code);if(!was)activate(e.code);
    });
    window.addEventListener('keyup',e=>{keyboardHeld.delete(e.code);syncKey(e.code);});
    function clearKeys(){keyboardHeld.clear();pointerHeld.clear();for(const k in keys)keys[k]=false;}
    window.addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});
    for(const b of document.querySelectorAll('[data-code]')){
      const code=b.dataset.code;
      if(code==='KeyE'){b.addEventListener('click',()=>activate(code));continue;}
      b.addEventListener('pointerdown',e=>{e.preventDefault();if(e.pointerType==='mouse'&&e.button!==0)return;pointerHeld.set(e.pointerId,code);b.setPointerCapture(e.pointerId);syncKey(code);});
      const release=e=>{pointerHeld.delete(e.pointerId);syncKey(code);};for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,release);
    }

const modeBadge = document.getElementById('mode-badge');
const promptEl = document.getElementById('prompt');
const o2Wrap = document.getElementById('o2-bar-wrap');
const o2Val = document.getElementById('o2-val');
const o2Fill = document.getElementById('o2-fill');
const state = {
velY: 0,
grounded: true,
oxygen: 100,
stunTimer: 0,
crawlBob: 0,
time: 0
};
const clock = new THREE.Clock();
let lastFrame=0,slowFrames=0,goodFrames=0,frameCount=0;
function adaptResolution(now){
  if(!high&&quality==='auto'&&lastFrame&&now-lastFrame<500){
    const frame=now-lastFrame;
    if(frame>37){slowFrames++;goodFrames=0;}else if(frame<21){goodFrames++;slowFrames=Math.max(0,slowFrames-1);}else{slowFrames=Math.max(0,slowFrames-1);goodFrames=0;}
    if(++frameCount%30===0){
      if(slowFrames>=20&&renderScale>.70){renderScale=Math.max(.70,renderScale*.86);resize();slowFrames=0;}
      else if(goodFrames>=120&&!software&&renderScale<1){renderScale=Math.min(1,renderScale*1.08);resize();goodFrames=0;}
    }
  }
  lastFrame=now;
}
function animate(){
requestAnimationFrame(animate);
adaptResolution(performance.now());
step(Math.min(clock.getDelta(),.05));
}
function step(dt){
state.time += dt;
const forward = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
const right = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
const sprint = !!keys['KeyF'];
const z = playerGroup.position.z;
const inCrawlZone = z <= -12 && z >= -34;
const inWaterPocket = z < -36 && z > -72;
const isUnderwater = inWaterPocket && (playerGroup.position.y + 1.1) < waterLevelY;
// Prompt for Rappelling
const nearAnchor = !rappel.active && playerGroup.position.distanceTo(anchorPos) < 2.6;
promptEl.style.display = nearAnchor || rappel.active ? 'block' : 'none';
promptEl.textContent=rappel.active?'S / ↓ descend · W / ↑ climb · E / Rope detach':'E / Rope to attach';
// --- MODE 1: RAPPELLING ---
if (rappel.active) {
modeBadge.textContent = 'MODE: RAPPELLING';
if (keys['KeyS']) rappel.descentVel = THREE.MathUtils.lerp(rappel.descentVel, 6.0, 6 * dt);
else if (keys['KeyW']) rappel.descentVel = THREE.MathUtils.lerp(rappel.descentVel, -3.5, 6 * dt);
else rappel.descentVel = THREE.MathUtils.lerp(rappel.descentVel, 0, 12 * dt);
rappel.length = THREE.MathUtils.clamp(rappel.length + rappel.descentVel * dt, 1.0, rappel.maxLength);
rappel.swingVel += right * 2.5 * dt - Math.sin(rappel.swingAngle) * 4.5 * dt;
rappel.swingVel *= 0.96;
rappel.swingAngle = THREE.MathUtils.clamp(rappel.swingAngle + rappel.swingVel * dt, -0.6, 0.6);
const targetOffset = keys['Space'] ? 1.8 : 0.65;
rappel.wallOffset = THREE.MathUtils.lerp(rappel.wallOffset, targetOffset, 8 * dt);
playerGroup.position.set(
Math.sin(rappel.swingAngle) * rappel.length,
anchorPos.y - Math.cos(rappel.swingAngle) * rappel.length,
anchorPos.z - rappel.wallOffset
);
// Animation rig handles stance; simulation root scale stays 1.
// Stretch rope to player
const ropeVec = new THREE.Vector3().subVectors(playerGroup.position, anchorPos);
ropeMesh.scale.set(1, ropeVec.length(), 1);
ropeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), ropeVec.normalize());
if (rappel.length >= rappel.maxLength) rappel.active = false;
}
// --- MODE 2: UNDERWATER SWIMMING ---
else if (inWaterPocket && playerGroup.position.y < waterLevelY + 0.3) {
modeBadge.textContent = isUnderwater ? 'MODE: SWIMMING (SUBMERGED)' : 'MODE: SURFACE SWIM';
ropeMesh.scale.set(1, 3, 1);
ropeMesh.quaternion.identity();
if (state.stunTimer > 0) state.stunTimer -= dt;
const speed = state.stunTimer > 0 ? 1.0 : (sprint ? 8.5 : 5.2);
// Current pushback between Z = -48 and -58
const currentPushZ = (z < -48 && z > -58) ? 4.2 : 0;
playerGroup.position.z += (-forward * speed + currentPushZ) * dt;
playerGroup.position.x += right * speed * dt;
if (keys['Space']) state.velY = 4.5;
else if (keys['ShiftLeft']) state.velY = -4.5;
else state.velY = THREE.MathUtils.lerp(state.velY, 0.5, 4 * dt);
playerGroup.position.y += state.velY * dt;
// Swimming posture is a presentation-only pose.
// Clamp inside flooded tunnel
const t = THREE.MathUtils.clamp((-z - 34) / 40, 0, 1);
const centerPt = dipCurve.getPointAt(t);
playerGroup.position.y = THREE.MathUtils.clamp(
playerGroup.position.y,
centerPt.y - waterRadius + 0.6,
centerPt.y + waterRadius - 1.1
);
}
// --- MODE 3: ON FOOT & TIGHT CRAWLSPACE ---
else {
ropeMesh.scale.set(1, 3, 1);
ropeMesh.quaternion.identity();
const isCrawling = inCrawlZone;
modeBadge.textContent = isCrawling ? 'MODE: CRAWLING (TIGHT SQUEEZE)' : 'MODE: ON FOOT';
const moveSpeed = isCrawling ? 2.8 : (sprint ? 8.5 : 5.5);
playerGroup.position.z -= forward * moveSpeed * dt;
playerGroup.position.x += right * moveSpeed * dt;
// Squat posture when crawling
// Crawling uses a lowered articulated rig, not a scaled root.
// Determine ground height by zone
let groundY = 0;
if (z > 0) groundY = 12; // Upper rappel ledge
else if (z <= -34 && z >= -74) {
const t = THREE.MathUtils.clamp((-z - 34) / 40, 0, 1);
groundY = dipCurve.getPointAt(t).y - waterRadius + 0.5;
}
if (!isCrawling && keys['Space'] && state.grounded) {
state.velY = 7.5;
state.grounded = false;
}
state.velY -= 20.0 * dt;
playerGroup.position.y += state.velY * dt;
if (playerGroup.position.y <= groundY) {
playerGroup.position.y = groundY;
state.velY = 0;
state.grounded = true;
}
}
// ==========================================
// 7. UNDERWATER EFFECTS, EEL & OXYGEN HUD
// ==========================================
if (isUnderwater) {
o2Wrap.style.display = 'flex';
state.oxygen = Math.max(0, state.oxygen - 11.0 * dt);
scene.fog.color.lerp(waterFogColor, 6 * dt);
scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.075, 6 * dt);
bubbles.forEach((b) => {
if (!b.mesh.visible && Math.random() < 0.12) {
b.mesh.visible = true;
b.mesh.position.set(
playerGroup.position.x + (Math.random() - 0.5) * 0.3,
playerGroup.position.y + 0.8,
playerGroup.position.z - 0.4
);
}
if (b.mesh.visible) {
b.mesh.position.y += b.speed * dt;
if (b.mesh.position.y >= waterLevelY) b.mesh.visible = false;
}
});
if (state.oxygen <= 0) {
// Respawn at water entry ledge
playerGroup.position.set(0, 1.5, -35);
state.oxygen = 100;
}
} else {
state.oxygen = Math.min(100, state.oxygen + 35.0 * dt);
if (state.oxygen >= 100) o2Wrap.style.display = 'none';
scene.fog.color.lerp(dryFogColor, 6 * dt);
scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.028, 6 * dt);
bubbles.forEach((b) => { b.mesh.visible = false; });
}
o2Val.textContent = `${Math.round(state.oxygen)}%`;
o2Fill.style.width = `${state.oxygen}%`;
o2Fill.style.background = state.oxygen < 25 ? '#ff3344' : '#00e5ff';
// Animate Cave Eel Patrol & Shock Check
const eelAngle = state.time * 1.5;
eelGroup.position.set(Math.sin(eelAngle) * 2.0, -2.5, -54 + Math.cos(eelAngle) * 2.0);
eelGroup.rotation.y = eelAngle + Math.PI / 2;
eelSegs.forEach((s, i) => { s.position.x = Math.sin(state.time * 8 - i * 0.7) * 0.14; });
if(Math.abs(playerGroup.position.z+54)<24)updateEelVisual();
if (playerGroup.position.distanceTo(eelGroup.position) < 1.6 && state.stunTimer <= 0) {
state.stunTimer = 1.0;
state.oxygen = Math.max(0, state.oxygen - 15);
eelLight.color.setHex(0xffff00);
} else if (state.stunTimer <= 0) {
eelLight.color.setHex(0x00ffaa);
}
if(!reduced.matches)goalCrystal.rotation.y += dt * 1.5;
waterMat.uniforms.time.value=reduced.matches?0:state.time;
if (playerGroup.position.z < -76) document.getElementById('done').style.display = 'flex';
// ==========================================
// 8. DYNAMIC CAMERA FOLLOW (ADAPTS TO CRAWL)
// ==========================================
const swimming=inWaterPocket&&playerGroup.position.y<waterLevelY+.3;
poseExplorer(dt,rappel.active?'rappel':swimming?'swim':inCrawlZone?'crawl':'walk',forward,right,sprint);
headLight.position.set(0,swimming?.85:inCrawlZone?.85:1.65,-.85);
updateRigBatches();
let camSwayX=0,camBobY=0;
if(!reduced.matches&&inCrawlZone&&(forward!==0||right!==0)){state.crawlBob+=dt*9;camSwayX=Math.sin(state.crawlBob)*.035;camBobY=Math.abs(Math.cos(state.crawlBob))*.025;}
const pos=playerGroup.position;
const desired=new THREE.Vector3(pos.x+camSwayX,pos.y+2.0+camBobY,pos.z+4.15);
const look=new THREE.Vector3(pos.x,pos.y+1,pos.z-1.35);
if(rappel.active||(pos.y<11.3&&pos.z> -4&&pos.z<=0)){
  // Camera is on the landing side of the cliff, not behind its solid wall.
  desired.set(pos.x+2.5,pos.y+1.5,Math.min(-3.1,pos.z-1.75));look.set(pos.x,pos.y+.7,pos.z-.2);
}else if(inCrawlZone){
  const cz=Math.min(-12.1,pos.z+1.45),u=THREE.MathUtils.clamp((-cz-12)/22,0,1),mid=crawlCurve.getPointAt(u);
  desired.set(THREE.MathUtils.clamp(pos.x+.24+camSwayX,mid.x-.70,mid.x+.70),Math.min(mid.y+.30,Math.max(mid.y-.52,pos.y+.93+camBobY)),cz);
  look.set(pos.x,pos.y+.52,pos.z-1.25);
}else if(inWaterPocket){
  const cz=Math.min(-36.1,pos.z+2.1),u=THREE.MathUtils.clamp((-cz-34)/40,0,1),mid=dipCurve.getPointAt(u);
  desired.set(THREE.MathUtils.clamp(pos.x+.6,mid.x-2.2,mid.x+2.2),THREE.MathUtils.clamp(pos.y+1.3,mid.y-2.5,mid.y+2.4),cz);
  if(isUnderwater)desired.y=Math.min(-.12,desired.y);
  look.set(pos.x,pos.y+.55,pos.z-1.8);
}else if(pos.z<=-72){
  desired.set(pos.x+2.15,pos.y+1.7,Math.min(-74.2,pos.z+1.8));look.set(pos.x,pos.y+.75,pos.z-1.6);
}
const cameraMode=rappel.active?'rappel':inCrawlZone?'crawl':inWaterPocket?'water':pos.z<=-72?'exit':pos.y>11.3?'ledge':'landing';
if(reduced.matches||camera.userData.mode!==cameraMode||camera.position.distanceTo(desired)>10)camera.position.copy(desired);
else camera.position.lerp(desired,Math.min(1,10*dt));
camera.userData.mode=cameraMode;camera.lookAt(look);
renderer.render(scene,camera);
}
resize();new ResizeObserver(resize).observe(stage);window.addEventListener('resize',resize);
animate();

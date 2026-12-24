import {wildlifeLayer} from './wildlife.js';
import * as THREE from '/casino-floor/three.module.js';
import {LiveCity, kcMaterials} from '/casino-floor/kc-live.js';
import {TileStore} from '/casino-floor/kc-grid.js';
import {KcmoEnuTransform} from './geo.js';
export {KC_CREDIT} from '/casino-floor/kc-live.js';

// Ground, roads and building foundations all sample the same triangulation.
// No synthetic hills if a DEM cell is absent. Missing cells get a hatch,
// with the edge elevation extended solely to avoid vertical cliffs.
const N=224, STRIDE=N+1, CELL=8, HALF=CELL*N/2;
function relief(geo,height,base){
  const count=STRIDE*STRIDE, y=new Float32Array(count), valid=new Float32Array(count);
  const queue=new Int32Array(count), visited=new Uint8Array(count);
  let n=0;
  for(let j=0;j<=N;j++) for(let i=0;i<=N;i++){
    const k=i+j*STRIDE, p=geo.toLatLon(i*CELL-HALF,j*CELL-HALF);
    const h=height(p.lat,p.lon);
    if(!Number.isFinite(h))continue;
    y[k]=h-base;valid[k]=1;visited[k]=1;queue[n++]=k;
  }
  const coverage=n/count;
  function copy(k,a){if(!visited[a]){visited[a]=1;y[a]=y[k];queue[n++]=a;}}
  if(n<count)for(let i=0;i<n;i++){
    const k=queue[i];
    if(k%STRIDE!==0)copy(k,k-1);
    if(k%STRIDE!==N)copy(k,k+1);
    if(k>=STRIDE)copy(k,k-STRIDE);
    if(k<count-STRIDE)copy(k,k+STRIDE);
  }
  const geoMesh=new THREE.PlaneGeometry(HALF*2,HALF*2,N,N);
  geoMesh.rotateX(-Math.PI/2);
  for(let k=0;k<count;k++)geoMesh.attributes.position.setY(k,y[k]);
  geoMesh.setAttribute('survey',new THREE.BufferAttribute(valid,1));
  geoMesh.computeVertexNormals();
  const coord=v=>Math.min(N-1e-6,Math.max(0,(v+HALF)/CELL));
  function ground(x,z){
    const u=coord(x),v=coord(z),i=Math.floor(u),j=Math.floor(v),k=i+j*STRIDE;
    const a=u-i,b=v-j;
    return a+b<=1 ? (1-a-b)*y[k]+a*y[k+1]+b*y[k+STRIDE] :
      (a+b-1)*y[k+STRIDE+1]+(1-a)*y[k+STRIDE]+(1-b)*y[k+1];
  }
  // Rasterize footprint shadows into a shared ground decal. This never
  // changes the shared renderer's shadow-map state.
  const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
  const c=sheet.getContext('2d'),stamp=new THREE.CanvasTexture(sheet);
  c.setTransform(512/HALF,0,0,512/HALF,512,512);
  stamp.flipY=false;
  function shadows(tile){
    c.fillStyle='#fff';c.shadowColor='#fff';c.shadowBlur=2;
    for(const b of tile.buildings){
      const dx=(b.h||5)*.83,dz=dx*.55,points=b.pts;
      if(points.length<3)continue;
      c.beginPath();
      points.forEach((p,i)=>i?c.lineTo(p.x+dx,p.z+dz):c.moveTo(p.x+dx,p.z+dz));c.closePath();c.fill();
      for(let i=0;i<points.length;i++){
        const p=points[i],q=points[(i+1)%points.length];
        c.beginPath();c.moveTo(p.x,p.z);c.lineTo(q.x,q.z);c.lineTo(q.x+dx,q.z+dz);c.lineTo(p.x+dx,p.z+dz);c.closePath();c.fill();
      }
    }
    stamp.needsUpdate=true;
  }
  const mat=new THREE.ShaderMaterial({
    uniforms:{ink:{value:stamp},datum:{value:base},haze:{value:new THREE.Color(0x0c1b25)}},
    vertexShader:`
      attribute float survey;
      varying float samples; varying vec3 p; varying vec3 n;
      void main(){
        samples=survey; p=position;n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float samples; varying vec3 p; varying vec3 n;
      uniform float datum; uniform vec3 haze; uniform sampler2D ink;
      float isoline(float q,float w){
        float pix=max(.0001,fwidth(q));
        return (1.-smoothstep(0.,w*pix,abs(fract(q+.5)-.5)))*(1.-smoothstep(.32,.87,pix));
      }
      void main(){
        float h=p.y+datum;
        vec3 col=mix(vec3(.004,.014,.038),vec3(.009,.085,.103),smoothstep(-40.,12.,p.y));
        col=mix(col,vec3(.072,.219,.177),smoothstep(7.,45.,p.y));
        col*=clamp(.56+dot(normalize(n),normalize(vec3(-.7,.36,-.5)))*1.26,.38,1.48);
        float contour=.165*isoline(h/5.,1.05)+.24*isoline(h/25.,1.4);
        col=mix(col,vec3(.36,.81,.61),contour);
        if(samples<.999){
          col=mix(vec3(.006,.016,.026),vec3(.025,.054,.075),isoline((p.x+p.z)/13.,1.15));
        }
        float grid=max(isoline(p.x*.01,1.),isoline(p.z*.01,1.));
        col+=vec3(.016,.031,.041)*grid;
        float fade=smoothstep(500.,890.,max(abs(p.x),abs(p.z)));
        float shadow=texture2D(ink,p.xz/1792.+.5).a;
        col*=1.-.7*shadow;
        float mist=smoothstep(130.,870.,length(p.xz));
        col=mix(col,vec3(.021,.069,.101),.45*mist);
        gl_FragColor=vec4(mix(col,haze,fade),1.);
        #include <colorspace_fragment>
      }`
  });
  return {mesh:new THREE.Mesh(geoMesh,mat),coverage,ground,shadows,stamp};
}

function plate(scene,accent=false,small=false){
  const canvas=document.createElement('canvas');canvas.width=small?96:512;canvas.height=96;
  const ctx=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.SpriteMaterial({map:tex,sizeAttenuation:false,transparent:true,depthTest:false,depthWrite:false,fog:false});
  const sprite=new THREE.Sprite(mat);scene.add(sprite);sprite.renderOrder=10;
  let text='';
  function set(name,position,size){
    if(name!==text){
      text=name;ctx.clearRect(0,0,512,96);
      ctx.fillStyle='rgba(3,17,24,.86)';ctx.fillRect(1,3,canvas.width-2,90);
      ctx.fillStyle=accent?'#ffb053':'#59eecc';if(!small)ctx.fillRect(0,3,9,90);
      ctx.fillStyle=accent?'#ffd296':'#dbfff9';
      ctx.font=small?'bold 67px Arial, sans-serif':'bold 53px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(name,canvas.width/2,50,canvas.width-32);tex.needsUpdate=true;
    }
    sprite.visible=true;sprite.position.copy(position);sprite.scale.set(size,size*96/canvas.width,1);
  }
  return {set,sprite,dispose(){tex.dispose();mat.dispose();}};
}

export function atlas(renderer,{lat,lon,elevation},height){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(49,1,.7,3500);
  scene.background=new THREE.Color(0x0c1b25);
  scene.fog=new THREE.Fog(0x0c1b25,750,1600);
  const key=new THREE.DirectionalLight(0xffdda1,2.88);
  key.position.set(-700,475,-320);
  scene.add(new THREE.HemisphereLight(0xade9ff,0x537fa7,1.42),key);
  const h0=height(lat,lon),base=Number.isFinite(h0)?h0:Number.isFinite(elevation)?elevation:0;
  const frame=new KcmoEnuTransform({latDeg:lat,lonDeg:lon,altM:base});
  const geo={
    toMeters(latitude,longitude){
      const [x,,z]=frame.gpsToLocal(latitude,longitude,base);
      return {x,z};
    },
    toLatLon(x,z){
      const {latDeg,lonDeg}=frame.localToGps(x,0,z);
      return {lat:latDeg,lon:lonDeg};
    }
  };
  const {mesh,ground,coverage,shadows,stamp}=relief(geo,height,base);
  scene.add(mesh);
  const controller=new AbortController();
  const store=new TileStore(geo.toMeters,{parallel:3,keep:9,
    fetcher:url=>fetch(url,{signal:controller.signal})});
  const materials=kcMaterials({value:.42});
  materials.road.color.setHex(0x15263a);
  materials.walk.color.setHex(0x60888e);
  materials.line.color.setHex(0xffcb69);
  materials.brick.color.setHex(0xb48468);
  materials.stone.color.setHex(0x9ab2b9);
  materials.glass.color.setHex(0x64b3be);
  for(const k of ['flat','roof']){
    materials[k].vertexColors=false;
    materials[k].color.setHex(k==='roof'?0x6487a0:0x96b9bd);
  }
  for(const k of ['road','walk','line','white']){
    const m=materials[k];
    m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=k==='road'?-2:k==='walk'?-1:-4;
  }
  const marks=new THREE.Group();
  scene.add(marks);
  const pointsMat=new THREE.PointsMaterial({color:0xffdfa7,size:2.6,sizeAttenuation:false,depthWrite:false,transparent:true,opacity:.83});
  const center=new THREE.Vector3();
  const roadSites=[];
  let dirty=true,disposed=false;
  const city=new LiveCity(scene,geo,{
    materials,store,ring:1,step:7,lift:.36,detail:false,
    options:t=>({detail:Math.hypot(t.origin.x,t.origin.z)<315}),
    prepare(tile){
      // LiveCity normally fills empty addresses with decorative houses. Here
      // retain measured outlines only. Render DOT address points separately.
      tile.buildings=tile.buildings.filter(b=>!b.made);
      tile.height=ground;
    },
    onTile(tile){
      dirty=true;shadows(tile);
      if(tile.addresses.length){
        const xyz=[];
        for(const a of tile.addresses)xyz.push(a.x,ground(a.x,a.z)+.98,a.z);
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
        marks.add(new THREE.Points(g,pointsMat));
      }
      for(const s of tile.streets){
        if(!s.name||s.cls>3||s.name==='Service road')continue;
        for(let i=1;i<s.pts.length;i++){
          const a=s.pts[i-1],b=s.pts[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
          const len=Math.hypot(a.x-b.x,a.z-b.z);
          if(len<10)continue;
          roadSites.push({name:s.name,priority:Math.hypot(x,z)-(s.arterial?65:0)-Math.min(50,len/2),
            position:new THREE.Vector3(x,ground(x,z)+4,z)});
        }
      }
    }
  });
  const flagHeight=Number.isFinite(elevation)&&Number.isFinite(h0)?Math.max(0,elevation-h0):0;
  const pin=new THREE.Group();scene.add(pin);
  function overlay(geo,color,opacity=1){
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,opacity,transparent:true,depthTest:false,depthWrite:false,fog:false}));
    m.renderOrder=5;pin.add(m);return m;
  }
  const halo=overlay(new THREE.RingGeometry(.023,.026,48),0xffbd57,.9);
  halo.rotation.x=-Math.PI*.5;
  const pulse=overlay(new THREE.RingGeometry(.035,.037,56),0xff9b3a,.7);
  pulse.rotation.x=-Math.PI*.5;
  const beam=overlay(new THREE.CylinderGeometry(.00145,.00145,1,8),0xffdf9d,.91);
  const beacon=overlay(new THREE.OctahedronGeometry(.016),0xffa439);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(beacon.geometry),new THREE.LineBasicMaterial({color:0xfff6d1,depthTest:false,depthWrite:false,fog:false,transparent:true}));
  edge.renderOrder=6;beacon.add(edge);
  const north=overlay(new THREE.ConeGeometry(.008,.024,4),0x78ebdf);
  north.rotation.x=-Math.PI*.5;
  const northPlate=plate(scene,false,true), northPoint=new THREE.Vector3();
  const cards=Array.from({length:5},()=>plate(scene));
  const addressCard=plate(scene,true);
  const projected=new THREE.Vector3(),temp=new THREE.Vector3();
  let status='',nearest='',address=null;
  let partial=false;
  function collect(){
    dirty=false;
    const spot=city.locate(0,0);
    nearest=spot.street==='OFF STREET'?'':spot.street;
    address=city.addresses(0,0,75).find(a=>a.d>10)||null;
    partial=[...city.live.values()].some(t=>t.tile.missing.length);
    roadSites.sort((a,b)=>a.priority-b.priority);
  }
  function info(){
    if(dirty)collect();
    const loaded=city.live.size;
    const survey=!coverage?'No elevation data':(!Number.isFinite(h0)||coverage<.999)?'Partial terrain':'5 m contours';
    const tileState=store.jobs.size?'Loading blocks':loaded<city.want.size||partial?'Partial blocks':'';
    const counts=loaded?city.count.buildings+' buildings · '+city.count.addresses+' addresses':'';
    status=[nearest||survey,counts,tileState,nearest&&survey!=='5 m contours'?survey:''].filter(Boolean).join(' · ');
    return status;
  }
  function labelMap(range,aspect){
    const occupied=[{x:0,y:.07},{x:projected.copy(northPoint).project(camera).x,y:projected.y}];
    const used=new Set();
    const max=aspect<.74?2:aspect<1.2?3:5;
    const size=Math.min(.27*aspect,125/Math.max(330,renderer.domElement.clientHeight));
    const w=size*2.2/aspect;
    function fits(vec){
      const p=projected.copy(vec).project(camera);
      if(p.z>1||p.z< -1||Math.abs(p.x)>1-w*.55||p.y<-.62||p.y>.63)return false;
      for(const other of occupied)if(Math.abs(p.x-other.x)<w*1.18&&Math.abs(p.y-other.y)<.137)return false;
      occupied.push({x:p.x,y:p.y});return true;
    }
    addressCard.sprite.visible=false;
    if(address&&range<275){
      temp.set(address.x,ground(address.x,address.z)+9,address.z);
      if(fits(temp))addressCard.set(address.text,temp,size);
    }
    let index=0;
    for(const q of roadSites){
      if(index===max)break;
      if(used.has(q.name)||!fits(q.position))continue;
      used.add(q.name);cards[index++].set(q.name,q.position,size);
    }
    for(;index<cards.length;index++)cards[index].sprite.visible=false;
  }
  // The estate uses a scissored viewport with its own HUD.
  const wildlife=renderer.domElement===document.getElementById('view')?
    wildlifeLayer(scene,ground,document.querySelector('#atlas .maphead')):null;
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function draw(aspect,angle=0,range=460){
    if(disposed)return;
    city.update(0,0);
    if(dirty)collect();
    const time=reduce?0:performance.now()*.001;
    const radius=Math.max(125,Math.min(950,range));
    const tilt=.69+.26*Math.min(1,radius/800);
    camera.position.set(radius*Math.cos(tilt)*Math.sin(angle),radius*Math.sin(tilt)+ground(0,0),
      radius*Math.cos(tilt)*Math.cos(angle));
    center.set(0,ground(0,0),0);
    const shift=wildlife?.update(time,radius,renderer.domElement.clientHeight);
    if(shift){camera.position.add(shift);center.add(shift);}
    camera.aspect=aspect;camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    scene.fog.near=radius*.93;scene.fog.far=radius*1.27+204;
    pin.position.set(0,ground(0,0),0);pin.scale.setScalar(radius);
    const top=Math.max(.075,flagHeight/radius);
    beam.position.y=top*.5;beam.scale.y=top;
    beacon.position.y=top;beacon.rotation.y=time*1.3;
    pulse.scale.setScalar(.74+.86*(time*.65%1));
    pulse.material.opacity=.86*(1-time*.65%1);
    north.position.set(0,.01,-.144);
    north.position.set(center.x/radius,(center.y-ground(0,0))/radius+.01,center.z/radius-.144);
    northPoint.set(center.x,center.y+.011*radius,center.z-.18*radius);
    northPlate.set('N',northPoint,20/Math.max(330,renderer.domElement.clientHeight));
    marks.visible=radius<560;
    pointsMat.opacity=Math.max(0,Math.min(.84,(560-radius)/250));
    labelMap(radius,aspect);
    renderer.render(scene,camera);
  }
  function dispose(){
    if(disposed)return;disposed=true;
    wildlife?.dispose();controller.abort();store.focus(-20,-20,0);
    for(const [key,e] of city.live)city.drop(key,e);
    city.ready.length=0;store.tiles.clear();
    cards.forEach(p=>p.dispose());addressCard.dispose();northPlate.dispose();
    pin.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    marks.children.forEach(o=>o.geometry.dispose());pointsMat.dispose();
    stamp.dispose();mesh.geometry.dispose();mesh.material.dispose();
    for(const m of Object.values(materials))m.dispose();
    scene.clear();
  }
  city.update(0,0);
  return {draw,info,dispose};
}

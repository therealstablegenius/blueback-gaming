// Each 8 km square is centered on the fictional act pin. +X east, +Y north.
// Z is a source scene attribute. Only the shared DEM positions map markers.
import * as THREE from '/casino-floor/three.module.js';
const colors=['#ffb46a','#ddf07b','#7ee9cc','#f394cc','#e6ba8e','#ffa983','#e6a1ff','#abc5ff','#84d3ff','#9ff9aa','#e4df77','#acff6a'];
const directions=['N','NE','E','SE','S','SW','W','NW'];
let loaded;
export function readPool(data){
  if(data?.version!==2||data?.types?.length!==12||data.rows?.length!==3000)throw Error('Invalid wildlife pool');
  const counts=new Uint16Array(data.types.length);
  const rows=data.rows.map((v,i)=>{
    if(v.length!==15||!v.every(Number.isFinite))throw Error('Invalid wildlife row');
    const [type,biome,x,north,sourceZ,yaw,scale,base,roughness,melanin,wetness,sfx,pitch,radius,cooldown]=v;
    const a=data.types[type],voice=Object.values(a.audio_events)[sfx];
    if(!voice||!a.biome[biome]||Math.max(Math.abs(x),Math.abs(north))>4000)throw Error('Invalid wildlife metadata');
    counts[type]++;
    return {id:'ENT_'+String(i+1).padStart(4,'0'),type,x,z:-north,sourceZ,yaw,scale,
      color:a.pbr_variants.base_colors[base],roughness,melanin,wetness,voice,pitch,radius,cooldown,
      name:a.species,biome:a.biome[biome],tier:i<150?'ACTIVE_NEAR':i<800?'IMP_MID':'SIM_FAR',
      distance:Math.hypot(x,north),bearing:directions[(Math.round(Math.atan2(x,north)*4/Math.PI)+8)%8]};
  });
  return {rows:rows.sort((a,b)=>a.distance-b.distance),types:data.types,counts};
}
function pool(){
  if(!loaded)loaded=fetch(new URL('./wildlife.json',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('Wildlife offline');
    return r.json();
  }).then(readPool).catch(e=>{loaded=null;throw e;});
  return loaded;
}

export function wildlifeLayer(scene,ground,host){
  if(!host)return null;
  const panel=document.createElement('div');panel.className='wildlife-panel';
  panel.innerHTML=`<div class="wildlife-row">
      <button type="button" aria-pressed="true" aria-controls="fauna-choice">Wildlife on</button>
      <select id="fauna-choice" aria-label="Focus nearest species" disabled><option value="-1">Loading…</option></select>
    </div>
    <div class="wildlife-reading" role="status">Fictional positions relative to this act</div>
    <div class="wildlife-inset"><canvas width="288" height="288" aria-label="8 km fictional wildlife field, north up"></canvas><span>8 km field · N ↑</span></div>`;
  host.append(panel);
  const button=panel.querySelector('button'),filter=panel.querySelector('select'),reading=panel.querySelector('.wildlife-reading');
  const box=panel.querySelector('.wildlife-inset'),canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d');
  const group=new THREE.Group();scene.add(group);
  const glyph=document.createElement('canvas');glyph.width=glyph.height=96;
  const tex=new THREE.CanvasTexture(glyph);tex.colorSpace=THREE.SRGBColorSpace;
  const selected=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,fog:false,sizeAttenuation:false}));
  selected.renderOrder=12;selected.visible=false;group.add(selected);
  const halo=new THREE.Mesh(new THREE.RingGeometry(.83,1,32),new THREE.MeshBasicMaterial({color:0xffeabd,transparent:true,opacity:.8,depthTest:false,depthWrite:false,fog:false}));
  halo.rotation.x=-Math.PI*.5;halo.renderOrder=11;halo.visible=false;group.add(halo);
  let data=null,points=null,focus=null,enabled=true,disposed=false,pan=null;
  const target=new THREE.Vector3();
  function overview(matches){
    ctx.fillStyle='#06111a';ctx.fillRect(0,0,288,288);
    ctx.strokeStyle='#38616a';ctx.lineWidth=1;
    for(let i=0;i<=288;i+=36){ctx.strokeRect(i,0,0,288);ctx.strokeRect(0,i,288,0);}
    ctx.globalAlpha=matches.length>1000?.65:.98;
    for(const row of matches){
      ctx.fillStyle=colors[row.type];
      ctx.fillRect(143+row.x*.036,143+row.z*.036,2.5,2.5);
    }
    ctx.globalAlpha=1;ctx.lineWidth=2;ctx.strokeStyle='#80fff1';ctx.strokeRect(112,112,64,64);
    ctx.strokeStyle='#fff9de';ctx.beginPath();ctx.arc(144+focus.x*.036,144+focus.z*.036,6,0,2*Math.PI);ctx.stroke();
    ctx.fillStyle='#ffb457';ctx.fillRect(141,141,6,6);
  }
  function badge(animal){
    const g=glyph.getContext('2d');
    g.clearRect(0,0,96,96);
    g.fillStyle='#09121f';g.strokeStyle=colors[animal.type];g.lineWidth=7;
    g.beginPath();g.arc(48,48,42,0,2*Math.PI);g.fill();g.stroke();
    g.fillStyle=colors[animal.type];g.lineCap='round';g.lineWidth=8;
    const family=data.types[animal.type].class;
    if(family==='Reptile'){
      g.beginPath();g.moveTo(29,69);g.bezierCurveTo(91,53,6,42,56,28);g.stroke();
      g.beginPath();g.ellipse(60,28,11,8,-.25,0,2*Math.PI);g.fill();
    }else if(family==='Bird'){
      g.beginPath();g.moveTo(20,36);g.quadraticCurveTo(38,36,48,59);g.quadraticCurveTo(57,36,76,36);g.stroke();
    }else{
      for(const [x,y,r] of [[26,44,6],[39,31,7],[57,31,7],[70,44,6],[48,59,16]]){
        g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
      }
    }
    tex.needsUpdate=true;
  }
  function choose(){
    if(!data||disposed)return;
    const type=Number(filter.value);
    const matches=type<0?data.rows:data.rows.filter(r=>r.type===type);
    focus=matches[0];pan=type<0?null:focus;
    const positions=[],tints=[];
    for(const r of matches){
      if(Math.max(Math.abs(r.x),Math.abs(r.z))>888)continue;
      positions.push(r.x,ground(r.x,r.z)+3,r.z);
      const c=new THREE.Color(colors[r.type]);tints.push(c.r,c.g,c.b);
    }
    if(points){points.geometry.dispose();points.material.dispose();group.remove(points);}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
    const m=new THREE.PointsMaterial({size:6*Math.min(2,window.devicePixelRatio||1),sizeAttenuation:false,vertexColors:true,depthWrite:false,depthTest:false,fog:false,transparent:true});
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nfloat r=length(gl_PointCoord-.5); if(r>.49)discard; diffuseColor.rgb*=1.-.86*smoothstep(.30,.39,r);');
    };
    points=new THREE.Points(g,m);points.renderOrder=7;group.add(points);
    selected.position.set(focus.x,ground(focus.x,focus.z)+5,focus.z);
    halo.position.copy(selected.position);selected.visible=halo.visible=true;
    badge(focus);overview(matches);
    reading.textContent='Fictional · Nearest to act pin · '+focus.name+' '+Math.round(focus.distance)+' m '+focus.bearing;
    reading.title=focus.id+' · '+focus.biome+' · '+focus.tier+' · '+Math.round(focus.yaw)+'°';
  }
  button.onclick=()=>{
    enabled=!enabled;group.visible=enabled;
    filter.hidden=reading.hidden=box.hidden=!enabled;
    button.textContent=enabled?'Wildlife on':'Wildlife off';
    button.setAttribute('aria-pressed',String(enabled));
  };
  filter.onchange=choose;
  pool().then(result=>{
    if(disposed)return;
    data=result;
    filter.replaceChildren(new Option('All 3,000','-1'));
    data.types.forEach((t,i)=>filter.add(new Option(t.species+' · '+data.counts[i],String(i))));
    filter.disabled=false;choose();
  }).catch(()=>{
    if(disposed)return;
    filter.replaceChildren(new Option('Offline','-1'));
    reading.textContent='Wildlife unavailable. Reopen the map to retry.';
  });
  return {
    update(time,range,height){
      if(!enabled||!focus)return null;
      selected.scale.setScalar(25/Math.max(360,height));
      halo.scale.setScalar(range*(.025+.006*Math.sin(time*3)));
      if(!pan)return null;
      return target.set(pan.x,ground(pan.x,pan.z)-ground(0,0),pan.z);
    },
    dispose(){
      disposed=true;button.onclick=null;filter.onchange=null;
      panel.remove();scene.remove(group);group.clear();
      points?.geometry.dispose();points?.material.dispose();
      tex.dispose();selected.material.dispose();halo.geometry.dispose();halo.material.dispose();
    }
  };
}

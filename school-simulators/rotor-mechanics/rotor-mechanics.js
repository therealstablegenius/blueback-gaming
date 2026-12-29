import * as THREE from './three.module.js';
import * as api from './rotor-mechanics-core.js';
function startWorkshop(THREE,api){
  const $=id=>document.getElementById(id), c=$("model"), reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let state=api.createState(), lastW=0, lastH=0, renderer, scene, camera, blades=[], rods=[], plate, shaft, raf=0, last=null, ready=false, destroyed=false, linkageFault=false, observer, view="oblique", utterance=null, inspected=new Set(), collectiveSeen=false, cyclicSeen=false;
  const colors=[0xa3dcff,0xffd17c,0xb8f995,0xf6a4d4], deg=v=>v*180/Math.PI, display=v=>`${v.toFixed(1)}°`;
  const stageStatus=t=>{$("renderStatus").textContent=t;};
  function invalidate(){if(!raf&&!destroyed&&!document.hidden)raf=requestAnimationFrame(frame);}
  function stop(){api.setPlaying(state,false);last=null;$("play").textContent="Rotate slowly";$("play").setAttribute("aria-pressed","false");invalidate();}
  function updateControls(){
    for(const [id,v] of [["collective",state.collective],["cyclicX",state.x],["cyclicZ",state.z]]){
      $(id).value=String(Math.round(100*v));$(id+"Value").textContent=`${Math.round(100*v)}%`;
    }
    const phase=deg(api.phase(state));$("phase").value=String(Math.round(phase));$("phaseValue").textContent=display(phase);
  }
  function readControls(){
    api.setControls(state,{collective:Number($("collective").value)/100,x:Number($("cyclicX").value)/100,z:Number($("cyclicZ").value)/100});
    if(state.collective>=.8)collectiveSeen=true;
    if(Math.hypot(state.x,state.z)>=.5)cyclicSeen=true;
    updateControls();invalidate();
  }
  function updateCheck(k){
    if(cyclicSeen&&Math.hypot(state.x,state.z)>=.5)inspected.add(Math.floor(k.phase/(Math.PI/2))%4);
    const complete=collectiveSeen&&cyclicSeen&&inspected.size===4;
    const m=complete?"Inspection complete: collective and cyclic response viewed through four disc quadrants.":`Inspect the motion: collective ${collectiveSeen?"observed":"not yet raised"} · cyclic ${cyclicSeen?"observed":"not yet applied"} · ${inspected.size}/4 disc quadrants.`;
    if($("taskStatus").textContent!==m)$("taskStatus").textContent=m;
  }
  function build(){
    renderer=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:false,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
    scene=new THREE.Scene();scene.background=new THREE.Color(0x101d2a);
    camera=new THREE.PerspectiveCamera(46,1,.1,70);
    scene.add(new THREE.HemisphereLight(0xf1f7ff,0x42546a,2.2));
    const key=new THREE.DirectionalLight(0xffe4c0,3);key.position.set(5,9,5);scene.add(key);
    const fill=new THREE.DirectionalLight(0x9bd6ff,1.4);fill.position.set(-5,4,-4);scene.add(fill);
    const mat=(color,metalness=.3,roughness=.42)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
    const steel=mat(0xa9b7c4,.65,.32),dark=mat(0x273645,.35,.6),blue=mat(0x249bcc,.45,.36),rubber=mat(0x17222e,.05,.78),base=mat(0x354758,.25,.65);
    function mesh(g,m,parent,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;}
    mesh(new THREE.CylinderGeometry(1.18,1.32,.22,48),base,scene,0,.11,0);
    mesh(new THREE.CylinderGeometry(.38,.58,.46,32),dark,scene,0,.44,0);
    mesh(new THREE.CylinderGeometry(.105,.105,api.HUB,24),steel,scene,0,api.HUB/2,0);
    const grid=new THREE.GridHelper(12,24,0x476179,0x294354);grid.position.y=.005;scene.add(grid);
    shaft=new THREE.Group();shaft.position.y=api.HUB;scene.add(shaft);
    mesh(new THREE.CylinderGeometry(.42,.42,.23,32),steel,shaft);
    mesh(new THREE.CylinderGeometry(.23,.23,.28,24),dark,shaft,0,.13,0);
    plate=new THREE.Group();scene.add(plate);
    for(const [radius,tube,m,y] of [[api.RING,.075,blue,0],[.42,.045,steel,-.10]]){
      const ring=mesh(new THREE.TorusGeometry(radius,tube,12,64),m,plate,0,y,0);ring.rotation.x=-Math.PI/2;
    }
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      const spoke=mesh(new THREE.BoxGeometry(.08,.09,.49),steel,plate,Math.sin(a)*.26,-.045,Math.cos(a)*.26);spoke.rotation.y=a;
      const pivot=new THREE.Group();pivot.rotation.y=a;shaft.add(pivot);
      const grip=mesh(new THREE.CylinderGeometry(.12,.12,.62,18),steel,pivot,0,0,.43);grip.rotation.x=Math.PI/2;
      const pitch=new THREE.Group();pivot.add(pitch);blades.push(pitch);
      const color=mat(colors[i],.28,.48);
      // Original generic tapered blade cross-section. Local +Z is the span/pitch axis.
      const shape=new THREE.Shape();shape.moveTo(-.16,-.015);shape.quadraticCurveTo(-.2,.06,0,.055);shape.quadraticCurveTo(.13,.035,.17,-.012);shape.quadraticCurveTo(0,-.035,-.16,-.015);
      mesh(new THREE.ExtrudeGeometry(shape,{depth:3.62,bevelEnabled:false,curveSegments:8}),color,pitch,0,0,.73);
      mesh(new THREE.BoxGeometry(.37,.09,.24),dark,pitch,0,0,.65);
      mesh(new THREE.BoxGeometry(.045,.065,.30),color,pitch,0,0,4.34);
      mesh(new THREE.BoxGeometry(api.ARM,.07,.075),steel,pitch,api.ARM/2,0,api.RING);
      mesh(new THREE.SphereGeometry(.088,16,12),color,pitch,api.ARM,0,api.RING);
      const rod=mesh(new THREE.CylinderGeometry(.027,.027,api.LINK,12),color,scene);
      const joint=mesh(new THREE.SphereGeometry(.08,14,10),rubber,scene);
      rods.push({rod,joint});
    }
    ready=true;stageStatus("3D assembly ready. Use the controls and camera views.");
  }
  const up=new THREE.Vector3(0,1,0),scratch=new THREE.Vector3(),end=new THREE.Vector3(),dir=new THREE.Vector3(),basis=new THREE.Matrix4(),ex=new THREE.Vector3(),ey=new THREE.Vector3(),ez=new THREE.Vector3();
  function draw(k){
    if(!ready)return;
    shaft.rotation.y=k.phase;plate.position.fromArray(k.center);
    basis.makeBasis(ex.fromArray(k.ex),ey.fromArray(k.normal),ez.fromArray(k.ez));plate.quaternion.setFromRotationMatrix(basis);
    k.blades.forEach((b,i)=>{
      blades[i].rotation.z=b.pitch;
      const {rod,joint}=rods[i];scratch.fromArray(b.plate);end.fromArray(b.horn);joint.position.copy(scratch);
      dir.subVectors(end,scratch);rod.position.copy(scratch).addScaledVector(dir,.5);rod.quaternion.setFromUnitVectors(up,dir.normalize());
    });
    const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
    if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lastW=w;lastH=h;}
    // Fit the full original model in portrait and landscape.
    const radius=5.0,d=radius/(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect));
    if(view==="top"){camera.position.set(0,1.5+d,.001);camera.up.set(0,0,-1);}
    else if(view==="side"){camera.position.set(d,2.25,.001);camera.up.set(0,1,0);}
    else {camera.position.set(.63*d,1.5+.62*d,.63*d);camera.up.set(0,1,0);}
    camera.lookAt(0,1.5,0);renderer.render(scene,camera);
  }
  function frame(now){
    raf=0;if(destroyed||document.hidden)return;
    if(state.playing){if(last!==null)api.advance(state,(now-last)/1000);last=now;}
    let k;
    try{k=api.kinematics(state);}catch{
      linkageFault=true;api.setPlaying(state,false);last=null;$("play").textContent="Rotate slowly";$("play").setAttribute("aria-pressed","false");
      for(let i=0;i<4;i++){$("a"+i).textContent="—";$("p"+i).textContent="—";}
      $("mean").textContent="—";stageStatus("Linkage outside the model range. Reset or adjust the controls.");return;
    }
    if(linkageFault){linkageFault=false;stageStatus(ready?"3D assembly ready. Use the controls and camera views.":"3D unavailable. Use the numerical controls and read the explanation.");}
    updateControls();
    let mean=0;for(let i=0;i<4;i++){const b=k.blades[i];$("a"+i).textContent=display(deg(b.azimuth));$("p"+i).textContent=display(deg(b.pitch));mean+=b.pitch;}
    $("mean").textContent=display(deg(mean/4));updateCheck(k);
    try{draw(k);}catch{ready=false;stageStatus("3D rendering unavailable. The numerical inspection controls still work.");stop();}
    if(state.playing)invalidate();
  }
  function applyMotionPreference(){if(reduced.matches){stop();$("play").disabled=true;$("motionNote").textContent="Reduced motion: use manual angle and step controls.";}else{$("play").disabled=false;$("motionNote").textContent="Motion starts only on request. Manual stepping is always available.";}}
  for(const id of ["collective","cyclicX","cyclicZ"])$(id).addEventListener("input",readControls);
  $("phase").addEventListener("input",()=>{const val=Number($("phase").value);stop();api.setPhase(state,val*Math.PI/180);invalidate();});
  $("prev").addEventListener("click",()=>{stop();api.setPhase(state,api.phase(state)-Math.PI/12);invalidate();});
  $("next").addEventListener("click",()=>{stop();api.setPhase(state,api.phase(state)+Math.PI/12);invalidate();});
  $("play").addEventListener("click",()=>{if(state.playing){stop();return;}if(reduced.matches)return;api.setPlaying(state,true);last=null;$("play").textContent="Pause";$("play").setAttribute("aria-pressed","true");invalidate();});
  $("reset").addEventListener("click",()=>{stop();state=api.createState();collectiveSeen=cyclicSeen=false;inspected.clear();updateControls();invalidate();});
  for(const [id,v] of [["perspective","oblique"],["overhead","top"],["side","side"]])$(id).addEventListener("click",()=>{view=v;invalidate();});
  reduced.addEventListener("change",applyMotionPreference);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stop();if(raf)cancelAnimationFrame(raf);raf=0;}else invalidate();});
  window.addEventListener("blur",stop);
  c.addEventListener("webglcontextlost",e=>{e.preventDefault();ready=false;stop();stageStatus("3D context interrupted. Manual numerical controls remain available.");});
  c.addEventListener("webglcontextrestored",()=>{ready=Boolean(renderer);stageStatus("3D context restored; inspect the paused model.");invalidate();});
  $("narrate").addEventListener("click",()=>{
    if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window)){$("audioStatus").textContent="Narration not available. Read the explanation above.";return;}
    if(utterance)return;
    const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith("en"));
    if(!voice){$("audioStatus").textContent="No local English voice is available. Read the explanation above.";return;}
    const u=new SpeechSynthesisUtterance("Raise collective to change all four blade pitches equally. Apply cyclic to tilt the swashplate. Rotate the rotor slowly or step through its angle to observe opposite blade pitch changes. The pitch links retain a fixed length as the blade horns pivot. This is an illustrative mechanism model, not a flight training qualification.");
    utterance=u;u.voice=voice;u.onend=u.onerror=()=>{utterance=null;$("narrate").disabled=false;$("audioStatus").textContent="";};$("narrate").disabled=true;$("audioStatus").textContent="Reading explanation…";try{speechSynthesis.speak(u);}catch{u.onerror();}
  });
  window.addEventListener("pagehide",e=>{
    stop();if(utterance&&speechSynthesis.speaking)speechSynthesis.cancel();
    if(e.persisted)return;destroyed=true;if(raf)cancelAnimationFrame(raf);if(observer)observer.disconnect();reduced.removeEventListener("change",applyMotionPreference);
    const resources=new Set();scene?.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);});for(const r of resources)r.dispose();renderer?.dispose();
  });
  window.addEventListener("pageshow",()=>invalidate());
  try{build();}catch{ready=false;stageStatus("3D unavailable. Use the numerical controls and read the explanation.");}
  if("ResizeObserver" in window){observer=new ResizeObserver(invalidate);observer.observe(c);}else window.addEventListener("resize",invalidate);
  applyMotionPreference();updateControls();invalidate();
}
startWorkshop(THREE,api);

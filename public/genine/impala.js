// Original game geometry, metres. The front of the coupe points along local +Z.
// Sections describe the shoulder, waist, flared wheel openings and a low roof.
// Tire dimensions are those of the authored model, not manufacturer specifications.
export const TIRE_RADIUS = .287 + .066;
// 1965 Chevrolet SS brochure: 119-inch wheelbase and 62.5/62.4-inch
// front/rear treads. Dimensional reference only; original game geometry.
export const IMPALA_AXLES=Object.freeze([-1.46,-1.46+119*.0254]);
export const IMPALA_TRACKS=Object.freeze([62.4*.0254,62.5*.0254]);
export function buildImpala(T) {
  const car=new T.Group();
  car.name='Genine · 1965 Impala SS';
  const tau=Math.PI*2, V=(...xyz)=>new T.Vector3(...xyz);
  const canvas=(w,h,paint)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  };
  // A tiny, local panorama of softboxes and the night skyline. Only the car
  // samples it, so the finish stays legible on the darkest stretch of road.
  const env=canvas(512,256,c=>{
    const sky=c.createLinearGradient(0,0,0,256);
    for(const [at,color] of [[0,'#243140'],[.23,'#55667a'],[.4,'#99b9cd'],[.48,'#13202b'],[.54,'#030708'],[.61,'#33414d'],[1,'#080a0d']])sky.addColorStop(at,color);
    c.fillStyle=sky;c.fillRect(0,0,512,256);
    for(let i=0;i<70;i++){
      const x=i*7.5,h=(i*91%34)+5;
      c.fillStyle='#0b131c';c.fillRect(x,127-h,7,h);
      c.fillStyle=i%7?'#b8cedb':'#ffc090';c.fillRect(x,126-h,2,i%5?3:16);
    }
    for(const [x,y,w,h] of [[20,48,7,69],[65,87,60,4],[235,20,13,102],[305,58,157,6],[468,42,11,98],[10,141,390,5],[129,42,70,4]]){
      c.fillStyle=x===468?'#ffce97':'#ffffff';c.fillRect(x,y,w,h);
    }
  });
  // Single-sample reflection avoids convolving the panorama on mobile at launch.
  env.wrapS=T.RepeatWrapping;
  const surface=(color,metalness,roughness,envMapIntensity=1)=>new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{sky:{value:env},base:{value:new T.Color(color)},metal:{value:metalness},rough:{value:roughness},power:{value:envMapIntensity}},
    vertexShader:`
      varying vec3 viewNormal, eye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.0);
        viewNormal=normalMatrix*normal;
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 viewNormal, eye;
      uniform vec3 base;
      uniform sampler2D sky;
      uniform float power, metal, rough;
      void main(){
        vec3 v=normalize(eye);
        vec3 n=normalize(viewNormal);
        if(dot(v,n)<0.0)n=-n;
        // The procedural sky represents a fixed world, not a camera-mounted
        // backdrop. Inverse view rotation maps view-space vectors to world space.
        // The view matrix is rigid, so its rotation inverse is its transpose.
        vec3 worldNormal=vec3(dot(viewMatrix[0].xyz,n),dot(viewMatrix[1].xyz,n),dot(viewMatrix[2].xyz,n));
        vec3 reflectedView=reflect(-v,n);
        vec3 reflected=vec3(dot(viewMatrix[0].xyz,reflectedView),dot(viewMatrix[1].xyz,reflectedView),dot(viewMatrix[2].xyz,reflectedView));
        vec2 uv=vec2(atan(reflected.z,reflected.x)*0.159155+0.5,asin(clamp(reflected.y,-1.0,1.0))*0.31831+0.5);
        vec3 env=texture2D(sky,uv,rough*4.0).rgb;
        float edge=pow(1.0-clamp(dot(v,n),0.0,1.0),4.0);
        vec3 f=mix(vec3(.046),base,metal);
        float key=clamp(dot(worldNormal,normalize(vec3(.38,.82,.45))),0.,1.);
        vec3 light=base*(.26+key*.84)*(1.-metal*.79);
        light+=power*env*mix(f,vec3(.52),edge)*(1.0-rough*.65);
        light+=pow(max(dot(reflected,normalize(vec3(-.5,.59,.66))),0.),80.)*.36*(1.-rough);
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const solid=color=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide});
  const paint=surface(0x0c141b,.42,.155,1.21),chrome=surface(0xd8dce0,.89,.16,1.42);
  const glass=surface(0x101c20,.24,.105,1.65),rubber=surface(0x0b0c0f,0,.91,.07);
  const inset=surface(0x202329,.58,.38,.4),steel=surface(0x71757a,.75,.3,1.2);
  const ruby=solid(0xac0815),red=solid(0xff241c),hot=solid(0xff8d61),head=solid(0xfff3c8), gold=solid(0xffb047);
  // Combine static pieces by material. Only the wheels and the light spill move.
  const groups=new Map();
  function add(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,parent=car){
    if(!groups.has(parent))groups.set(parent,new Map());
    const batch=groups.get(parent);
    if(!batch.has(m))batch.set(m,[]);
    if(!geo.attributes.normal)geo.computeVertexNormals();
    if(geo.index)geo=geo.toNonIndexed();
    geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
    batch.get(m).push(geo);
  }
  const box=(m,x,y,z,w,h,d,...rot)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,...rot);
  const tube=(m,points,r=.009,steps=24)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),steps,r,6,false),m);
  const disk=(m,x,y,z,r,d,side=0,parent=car)=>add(new T.CylinderGeometry(r,r,d,36),m,x,y,z,side?0:Math.PI/2,0,side?Math.PI/2:0,parent);
  const ring=(m,x,y,z,r,t,side=0,parent=car)=>add(new T.TorusGeometry(r,t,8,36),m,x,y,z,0,side?Math.PI/2:0,0,parent);
  function skin(m,rows){
    const verts=[],idx=[],n=rows[0].length;
    for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
      verts.push(...rows[i][j]);
      if(i&&j){const k=i*n+j;idx.push(k-n-1,k-1,k,k-n-1,k,k-n);}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);add(g,m);
  }
  const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i));
  const flare=z=>Math.exp(-(((z+1.47)/.84)**2));
  const waist=z=>.948+.041*flare(z)+.026*Math.exp(-(((z-1.55)/.86)**2))-.035*Math.max(0,Math.abs(z)-2.3);
  const belt=z=>.928+.079*flare(z)-.035*Math.max(0,z-1.9);
  const axles=IMPALA_AXLES;
  const skirt=z=>{
    const dz=Math.min(...axles.map(a=>Math.abs(z-a)));
    return dz<.427?.335+.404*Math.sqrt(Math.max(0,1-(dz/.427)**2)):.267+.10*Math.max(0,Math.abs(z)-2);
  };
  const stations=range(177,f=>-2.65+5.28*f);
  // Mirror two banks of continuous fender sections. The raised rear hip flows
  // uninterrupted into the door and the crease just below the headlamps.
  for(const s of [-1,1]){
    skin(paint,stations.map(z=>{
      const w=waist(z),h=belt(z),bottom=skirt(z),a=.75+.046*flare(z);
      return [[0,h+.032],[.68,h+.017],[w-.103,h+.012],[w-.049,h],[w-.016,h-.025],
        [w-.004,h-.066],[w,a+.015],[w+.006,a],[w-.004,a-.014],[w-.024,bottom+.03],[w-.052,bottom],[w-.139,bottom]]
        .map(([x,y])=>[s*x,y,z]);
    }));
    tube(chrome,range(20,f=>{const z=f*5.25-2.64;return [s*(waist(z)+.01),.75+.046*flare(z),z];}),.009);
    tube(chrome,[[s*.916,.285,-1],[s*.915,.282,.15],[s*.926,.285,1.116]],.018);
    for(const a of axles)tube(chrome,range(33,f=>{
      const z=a+.427*Math.cos(Math.PI*f);return [s*(waist(z)-.019),.332+.405*Math.sin(Math.PI*f),z];
    }),.012,32);
    for(const z of [-.66,.96])tube(rubber,[[s*(waist(z)-.021),.30,z],[s*waist(z),.74,z+.006],[s*(waist(z)-.03),belt(z)-.015,z-.03]],.005,8);
    box(chrome,s*.965,.865,-.491,.04,.028,.18);
    disk(chrome,s*.96,.813,-.52,.022,.035,1);
    tube(chrome,[[s*.885,.95,.705],[s*.965,1.007,.71],[s*1.045,1.045,.71]],.017,8);
    disk(chrome,s*1.048,1.064,.71,.084,.046);
    disk(glass,s*1.048,1.064,.683,.072,.008);
    for(const z of [-2.04,1.12])box(chrome,s*.967,.834,z,.015,.022,.128);
  }
  box(rubber,0,.43,0,1.59,.39,5.18);
  // Curved backlight and wraparound windshield, sloping C-pillars, pillarless
  // side windows with a single slim joint and small vent windows.
  const panes=[[-1.746,1.018,.774],[-1.35,1.199,.732],[-1.008,1.351,.677],[-.89,1.386,.652],
    [-.68,1.405,.658],[-.19,1.409,.662],[.285,1.391,.652],[.383,1.362,.669],[.789,1.093,.778],[.932,.965,.84]];
  function roofrow([z,h,w]){
    return range(21,f=>{const a=2*f-1;return [a*w,h+.037*(1-a*a),z+.091*Math.sign(-z)*(a*a)];});
  }
  for(const [from,to,m] of [[0,2,glass],[2,7,paint],[7,9,glass]]){
    skin(m,panes.slice(from,to+1).map(roofrow));
    for(const i of [from,to])tube(chrome,roofrow(panes[i]),.012);
  }
  for(const s of [-1,1]){
    const edge=panes.map(v=>roofrow(v)[s<0?0:20]);
    const lower=panes.map(([z],i)=>[s*(.859+.018*flare(z)),belt(z)+.003,edge[i][2]]);
    const sideRows=edge.map((top,i)=>[lower[i],top]);
    skin(paint,sideRows.slice(0,2));skin(glass,sideRows.slice(1,8));skin(paint,sideRows.slice(7));
    tube(chrome,edge,.013);tube(chrome,lower,.011);
    for(const i of [1,5,7])tube(chrome,sideRows[i],i===5?.008:.016,3);
    tube(chrome,[[s*.865,.945,.654],[s*.749,1.265,.536]],.011,4);
    
    
  }
  // Front grille, paired headlamps, kick-up bumpers and ribbed tail panel.
  for(const s of [-1,1]){
    box(paint,0,.625,s*2.62,1.85,.552,.084);
    box(inset,0,.759,s*2.667,1.861,.29,.045);
    for(let i=0;i<10;i++)box(s<0?steel:chrome,0,.64+i*.026,s*2.692,1.843,.007,.011);
    for(const y of [.615,.909])box(chrome,0,y,s*2.682,1.881,.022,.033);
    for(const x of [-.928,.928])box(chrome,x,.757,s*2.686,.023,.296,.038);
    const bumper=[[-1.01,2.445],[-1.005,2.661],[-.889,2.723],[-.55,2.742],[0,2.757],[.55,2.742],[.889,2.723],[1.005,2.661],[1.01,2.445]];
    skin(chrome,bumper.map(([x,z])=>[[.334,-.13],[.353,-.064],[.474,-.002],[.514,-.004],[.538,-.037],[.562,.006],[.592,-.011],[.612,-.132]].map(([y,d])=>[x,y,s*(z+d)])));
    for(const x of [-.34,.34])box(chrome,x,.454,s*2.745,.04,.222,.074,.22*s);
    for(const x of [.613,.831]){
      disk(chrome,x*s,.765,2.705,.106,.046);disk(head,x*s,.765,2.734,.085,.027);
      ring(chrome,x*s,.765,2.751,.094,.01);
    }
    box(gold,.66*s,.434,2.747,.23,.045,.021);
    disk(chrome,s*.648,.284,-2.639,.05,.19);
    disk(rubber,s*.648,.284,-2.743,.042,.02);
    for(const x of [.444,.636,.828]){
      disk(inset,x*s,.765,-2.707,.094,.041);
      ring(chrome,x*s,.765,-2.734,.084,.011);
      disk(ruby,x*s,.765,-2.741,.077,.034);
      ring(red,x*s,.765,-2.762,.057,.013);
      disk(red,x*s,.765,-2.766,.043,.008);
      disk(hot,x*s,.765,-2.773,.026,.005);
    }
  }
  for(const s of [-1,1]){
    box(chrome,0,.796,s*2.716,.324,.017,.022);
    box(ruby,0,.797,s*2.731,.287,.009,.015);
    disk(chrome,0,.796,s*2.741,.043,.017);
    disk(inset,0,.796,s*2.755,.034,.013);
  }
  const wheels=[];
  for(const side of [-1,1])for(const [index,z] of axles.entries()){
    const pivot=new T.Group();car.add(pivot);pivot.position.set(side*IMPALA_TRACKS[index]/2,TIRE_RADIUS,z);
    pivot.name="Genine wheel";pivot.userData.axle=index===0?'rear':'front';pivot.userData.side=side<0?'left':'right';wheels.push(pivot);
    const rim=(m,d,r,t)=>ring(m,d*side,0,0,r,t,1,pivot);
    const hub=(m,d,r,t)=>disk(m,d*side,0,0,r,t,1,pivot);
    hub(rubber,0,.343,.207);rim(rubber,.06,.287,.066);rim(rubber,-.06,.287,.066);
    hub(steel,.101,.241,.039);hub(inset,.126,.204,.015);
    rim(chrome,.124,.231,.013);rim(chrome,.129,.198,.009);rim(steel,.126,.159,.009);
    for(let i=0;i<5;i++){
      const a=tau*i/5;
      box(chrome,side*.14,.118*Math.cos(a),.118*Math.sin(a),.027,.17,.041,a,0,0,pivot);
      box(steel,side*.154,.119*Math.cos(a),.119*Math.sin(a),.01,.118,.014,a,0,0,pivot);
      disk(chrome,side*.169,.053*Math.cos(a),.053*Math.sin(a),.009,.02,1,pivot);
    }
    hub(chrome,.152,.069,.042);hub(inset,.178,.04,.019);hub(ruby,.188,.026,.008);
  }
  for(const [parent,batch] of groups)for(const [m,geos] of batch){
    const geo=new T.BufferGeometry();
    for(const key of ['position','normal']){
      const packed=new Float32Array(geos.reduce((n,g)=>n+g.attributes[key].array.length,0));
      let index=0;
      for(const g of geos){const a=g.attributes[key].array;packed.set(a,index);index+=a.length;}
      geo.setAttribute(key,new T.BufferAttribute(packed,3));
    }
    parent.add(new T.Mesh(geo,m));
  }
  const tag=canvas(384,176,c=>{
    c.fillStyle='#0b1019';c.fillRect(0,0,384,176);c.lineWidth=10;c.strokeStyle='#d9cbb1';c.strokeRect(4,4,376,168);
    c.textAlign='center';c.fillStyle='#ffde93';c.font='bold 27px sans-serif';c.fillText('MISSOURI    •    1965',192,41);
    c.font='bold 92px serif';c.fillText('GENINE',192,135);
  });
  const plate=new T.Mesh(new T.PlaneGeometry(.411,.178),new T.MeshBasicMaterial({map:tag,toneMapped:false}));
  plate.position.set(0,.456,-2.777);plate.rotation.y=Math.PI;car.add(plate);
  const gradient=canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff');g.addColorStop(.32,'#ffffff80');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const wash=new T.MeshBasicMaterial({map:gradient,color:0xff1608,depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false});
  const lamp=new T.SpriteMaterial({map:gradient,transparent:true,depthWrite:false,color:0xff1007,blending:T.AdditiveBlending,toneMapped:false});
  function pool(m,x,z,w,l,y){
    const plane=new T.Mesh(new T.PlaneGeometry(w,l),m);plane.rotation.x=-Math.PI/2;plane.position.set(x,y,z);car.add(plane);
  }
  pool(new T.MeshBasicMaterial({map:gradient,transparent:true,depthWrite:false,color:0x010204,opacity:.98}),0,0,3.85,8,.039);
  for(const s of [-1,1]){
    pool(wash,.68*s,-3.03,1.23,3.35,.054);
    const flare=new T.Sprite(lamp);flare.scale.set(.91,.53,1);flare.position.set(.645*s,.762,-2.804);car.add(flare);
  }
  return {car,update(run){
    for(const w of wheels)w.rotation.x=run.z/TIRE_RADIUS;
    const braking=run.braking&&run.phase==='drive';
    lamp.opacity=braking?.93:.45;wash.opacity=braking?.67:.29;hot.color.setHex(braking?0xffead1:0xff855b);
  }};
}

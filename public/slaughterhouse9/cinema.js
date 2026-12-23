import {T,TAU,smooth,ivory,orange,aqua,scarlet,steel,iron,black,group,light,workshop} from './hangar-kit.js';
const STRIDE=13;
export function helicopter(w,id,f){
  const {scene,box,drum,tube,orb,ring,glow,batch}=w;
  const root=group(scene),body=group(root,0,1.44,0);
  const accent=id?0xa6c5cc:0xff9c32, coat=id?0x435765:0xe87318;
  const o=id*STRIDE, st=f.kernel.state;
  const pad=group(scene,st[o],0,st[o+2]);
  drum(pad,iron,0,-.49,0,7.32,.97);
  ring(pad,accent,0,.01,0,6,.11,true).rotation.x=Math.PI/2;
  box(pad,ivory,0,.02,0,3,.015,.48);
  for(const side of [-1,1]) box(pad,ivory,side*1.46,.02,0,.5,.015,4.6);
  for(let i=0;i<12;i++){
    const x=Math.sin(i*TAU/12)*6.78,z=Math.cos(i*TAU/12)*6.78;
    drum(pad,aqua,x,.03,z,.09,.12,true);
    if(!id) glow(pad,aqua,x,.2,z,1.4);
  }
  batch(pad);
  const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({
    transparent:true,opacity:.38,color:black,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(-.2,.042,.74);
  shadow.scale.set(1.79,3.27,1);pad.add(shadow);
  // Fuselage, tinted canopy, cabin doors and flotation skids.
  orb(body,coat,0,0,-.15,1.18,1.16,2.69);
  orb(body,black,0,-.51,-.16,1.08,.68,2.21);
  orb(body,0x1e4257,0,.19,-1.19,1.14,1.03,1.87);
  tube(body,black,[0,.03,-3.04],[0,1.12,-1.86],.046);
  for(const side of [-1,1]){
    const s=side;
    box(body,coat,s*1.015,.06,-.02,.21,1.38,1.84);
    box(body,0x102334,s*1.13,.31,-.16,.07,.65,1.4);
    box(body,accent,s*1.18,-.09,-.06,.05,.08,1.66);
    box(body,black,s*1.19,.34,.18,.028,.62,.04);
    box(body,ivory,s*1.14,-.27,.33,.045,.056,.22);
    tube(body,steel,[s*1.05,-.06,-1.60],[s*.62,.98,-1.59],.047);
    tube(body,iron,[s*.62,.98,-1.59],[0,1.12,-1.86],.047);
    tube(body,black,[s*.71,-.41,1.68],[s*.97,.23,.8],.076);
    tube(body,steel,[s*.75,-.51,1.59],[s*1.27,-.42,.57],.04);
    tube(body,iron,[s*.53,.89,-.62],[s*.53,.89,1.33],.4);
    tube(body,steel,[s*.53,.88,1.2],[s*.53,.91,1.62],.31);
    tube(body,black,[s*.53,.91,1.57],[s*.53,.91,1.66],.25);
    for(const z of [-1.07,1.02])
      tube(body,steel,[s*.72,-.67,z],[s*1.12,-1.36,z],.066);
    tube(body,iron,[s*1.12,-1.36,-1.85],[s*1.12,-1.36,1.99],.079);
    tube(body,iron,[s*1.12,-1.36,-1.85],[s*1.12,-1.16,-2.28],.079);
    orb(body,s>0?aqua:scarlet,s*1.16,.73,.5,.064,.064,.064,true);
  }
  tube(body,coat,[0,.13,1.3],[0,.73,7.8],.67,false,true);
  box(body,accent,0,1.17,6.69,.15,2.12,.67).rotation.x=.32;
  box(body,iron,0,.72,5.72,2.9,.1,.52);
  box(body,ivory,0,1.72,6.86,.166,.18,.7,true);
  orb(body,scarlet,0,2.2,7.02,.1,.09,.1,true);
  const beacon=glow(body,scarlet,0,2.26,7.02,2);
  drum(body,iron,0,1.35,0,.17,.83);
  drum(body,steel,0,1.67,0,.3,.16);
  batch(body);
  const rotor=group(root,0,3.18,0),tail=group(root,.18,2.51,6.82);
  for(let i=0;i<4;i++){
    const a=i*TAU/4;
    const hub=group(rotor); hub.rotation.y=a;
    box(hub,black,3.1,0,0,5.96,.044,.218);
    box(hub,accent,5.95,.008,0,.29,.045,.22);
    const blade=group(tail); blade.rotation.x=a;
    box(blade,iron,0,.59,0,.044,1.05,.13);
  }
  batch(rotor);batch(tail);
  const blur=new T.Mesh(new T.RingGeometry(1.3,6.05,40),new T.MeshBasicMaterial({
    transparent:true,opacity:0,color:0x091421,depthWrite:false,side:T.DoubleSide
  }));
  blur.rotation.x=Math.PI/2;blur.position.y=3.175;root.add(blur);
  return ()=>{
    root.position.set(st[o],st[o+1],st[o+2]);
    root.quaternion.set(st[o+7],st[o+8],st[o+9],st[o+6]);
    const t=Math.max(0,f.t-id*.43);
    rotor.rotation.y=id*.6+28*(t-(1-Math.exp(-t*2.8))/2.8);
    tail.rotation.x=-rotor.rotation.y*2.2;
    beacon.visible=(t%1.3)<.33;
    blur.material.opacity=.093*smooth(t/1.5);
    shadow.material.opacity=.38*(1-smooth(t/3));
  };
}

// The rescue uses the same lead aircraft as the hangar. It can be skipped
// at any time, so a low frame rate never delays the next checkpoint.
export function departure(renderer){
  const w=workshop(renderer),{scene,camera,box,peak,glow,orb,batch}=w;
  scene.background=new T.Color(0x3d5067);
  scene.fog=new T.FogExp2(0x6d7486,.013);
  scene.add(new T.HemisphereLight(0xffdcbc,0x746077,1.88));
  light(scene,0xffac62,4,-2,6,4);
  light(scene,0x9edbff,2,4,3,-5);
  const hills=group(scene);
  box(hills,0x122431,0,-1.6,0,360,3,360);
  for(let j=0;j<70;j++){
    const a=j*2.4,d=45+(j%11)*6;
    peak(hills,j%2?0x253448:0x324358,d*Math.sin(a),-2,d*Math.cos(a),13+j%18,14+(j*7)%34);
  }
  for(let j=0;j<125;j++){
    const a=j*2.4,d=19+(j%19)*1.9;
    if(d*Math.cos(a)>7)continue;
    peak(hills,j%2?0x152830:0x203640,d*Math.sin(a),1.5,d*Math.cos(a),.85+(j%3)*.33,4+j%6);
  }
  batch(hills);
  orb(scene,0xffbe75,-24,26,-62,6,6,6,true);glow(scene,0xff8046,-24,26,-62,66,66,.8);
  for(const x of [5,-5]){
    glow(scene,scarlet,x,.4,-4,6);
    glow(scene,orange,x,.3,-4,1.4,3);
  }
  const st=new Float64Array(STRIDE), f={kernel:{state:st},t:0};
  const drawHeli=helicopter(w,0,f),start=performance.now();
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {dispose:w.dispose,draw(aspect){
    const t=reduced?2.1:Math.min(10,(performance.now()-start)*.001);
    const u=smooth((t-1.8)/8.2),yaw=-1.23+1.25*smooth(t/6),bank=-.21*Math.sin(u*Math.PI);
    st[0]=4.5*u;st[1]=.14+6*smooth(t/3.5)+13*u;st[2]=-43*u;
    st[6]=Math.cos(yaw/2)*Math.cos(bank/2);st[7]=Math.sin(yaw/2)*Math.sin(bank/2);
    st[8]=Math.sin(yaw/2)*Math.cos(bank/2);st[9]=Math.cos(yaw/2)*Math.sin(bank/2);
    f.t=reduced?t:(performance.now()-start)*.001+1.1;
    drawHeli();
    const portrait=aspect<.85;
    camera.position.set(4,3+st[1]*.65,portrait?24:12);
    camera.lookAt(st[0]-(portrait?0:4.9),st[1]+(portrait?-4.5:1.6),st[2]);
    w.render(aspect);
  }};
}

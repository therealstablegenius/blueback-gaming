// Original stylized Blueback models, rendered using the already shipped Three.js r170.
// All sizes are fictional arena units. No real-world component dimensions or weapon schematics.
import * as T from '../casino-floor/three.module.js';
const palettes={
 'lumen-pulse':[0x36515f,0x8feafa],'aegis-field':[0x28466c,0x79d7f2],
 iris:[0x3c5960,0x81e8ed],echo:[0x352b52,0xb58af2],whisper:[0x7d6b42,0xf2c46f],
 mender:[0xbfcfd0,0x78d3ad],harbor:[0x28575d,0x71e9e5],glimpse:[0x534840,0xffc974],
 glyph:[0xd5cbb2,0xffae69],supply:[0x39796e,0xe8cf88],lifeline:[0x3c5f4b,0x9be6aa],cairn:[0x5a665b,0xe1bc72],wren:[0x63766c,0x80e0c0],
 zephyr:[0x64737c,0x8dd9f1],silt:[0x536f72,0xffbd71],mosaic:[0x57605c,0x9be4ab],
 'veil-vest':[0x34495a,0x8fd6d2],'dune-mask':[0xb59e7c,0x83dbe5],medsling:[0x2f7070,0xb7edda],
 float:[0xf48b40,0xffe5a5],'relay-tower':[0x3a686b,0xb1e9d6],storybox:[0x485879,0x9ad8fa],
 'field-grid':[0x566976,0xf3bf72],shelter:[0x839c92,0xe6d79b],
 lightbridge:[0x596a74,0x8ce2ec],triage:[0xd9d9c9,0x73d4ab],
 'trace-gloves':[0x384854,0x9fe9d5],'sable-kit':[0x3c5168,0x9de7ff],
 'bridge-guard':[0x435d68,0x82e8ed],caretaker:[0xe0ddd2,0xf2b36d],
 roadrunner:[0x9b8061,0x94dbbe],tideway:[0x648b91,0xe4b877],
 breakwater:[0x546b82,0xa6dddf],bluehaven:[0x527e88,0xf5c475]
};
export const MODEL_IDS=Object.freeze(Object.keys(palettes));
const vehicleIds=new Set(['cairn','wren','zephyr','silt','mosaic','roadrunner','tideway','breakwater','bluehaven']);
const std=(color,roughness,metalness,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
const mesh=(g,geometry,material,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m
};
const b=(g,m,w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
const c=(g,m,r1,r2,h,n,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>mesh(g,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z,rx,ry,rz);
const ring=(g,m,r,t,n,x=0,y=0,z=0,rx=Math.PI/2,radial=6)=>mesh(g,new T.TorusGeometry(r,t,radial,n),m,x,y,z,rx);
const shape=(g,m,points,depth,x=0,y=0,z=0)=>{
 const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,steps:1});geo.rotateX(-Math.PI/2);geo.translate(0,-depth/2,0);
 return mesh(g,geo,m,x,y,z)
};
// Front-facing low-poly silhouette extrusion for original wearable equipment.
function plate(g,m,points,depth,x=0,y=0,z=0){
 const outline=new T.Shape();points.forEach(([px,py],i)=>i?outline.lineTo(px,py):outline.moveTo(px,py));outline.closePath();
 const geo=new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,steps:1});geo.translate(0,0,-depth/2);
 return mesh(g,geo,m,x,y,z);
}
function utility(id,high,m){
 const g=new T.Group(),n=high?20:8,{shell,dark,edge,light,glass}=m;
 if(id==='lumen-pulse'){
   // Decorative display of the issued fictional pulse effect: a levitating
   // light prism over an open ceramic plinth. No weapon components.
   c(g,dark,.53,.62,.16,6,0,.13);
   c(g,shell,.48,.53,.17,6,0,.29);
   c(g,edge,.39,.41,.06,6,0,.405);
   const pulse=new T.Group();pulse.position.y=.80;g.add(pulse);g.userData.lumenPrism=pulse;
   mesh(pulse,new T.OctahedronGeometry(.30,0),light,0,0,0,0,0,Math.PI/12);
   ring(g,edge,.38,.032,high?20:8,0,.63);
   for(let i=0;i<3;i++){
     const a=i*Math.PI*2/3;
     b(g,shell,.13,.38,.14,Math.sin(a)*.42,.55,Math.cos(a)*.42,0,a);
     if(high)b(g,light,.105,.043,.15,Math.sin(a)*.42,.77,Math.cos(a)*.42,0,a);
   }
 }else if(id==='aegis-field'){
   // Locker-scale representation of the blue arena shield, not an actual
   // wearable device. The rotating orbital hoops simply visualize protection.
   c(g,dark,.44,.56,.16,8,0,.11);
   c(g,shell,.36,.44,.13,8,0,.255);
   c(g,edge,.24,.29,.09,8,0,.365);
   const field=new T.Group();field.position.y=.91;g.add(field);g.userData.aegisOrbit=field;
   mesh(field,new T.IcosahedronGeometry(.34,high?1:0),glass);
   // Reduced tier retains all three hoops, centerline radii and motion;
   // only the tube cross-section is simplified (the 12-sided orbit stays).
   const orbitTube=high?6:3;
   ring(field,light,.52,.025,high?32:12,0,0,0,Math.PI/2,orbitTube);
   ring(field,light,.52,.025,high?32:12,0,0,0,0,orbitTube);
   const hoop=ring(field,edge,.52,.025,high?32:12,0,0,0,Math.PI/2,orbitTube);
   hoop.rotation.y=Math.PI/2;hoop.rotation.x=0;
   if(high){
     for(const x of [-.52,.52])mesh(field,new T.OctahedronGeometry(.065,0),light,x,0,0);
     mesh(field,new T.OctahedronGeometry(.065,0),light,0,.52,0);
   }
 }else if(id==='iris'){
   // A suspended cyan compass crystal framed by an original ceramic cradle.
   // Its rotating arrow is an abstract arena-objective visualization.
   c(g,dark,.42,.48,.13,6,0,.11);
   c(g,shell,.42,.38,.16,6,0,.255).name='iris-cradle';
   for(const sign of [-1,1]){
     plate(g,shell,[[sign*.23,.30],[sign*.46,.30],[sign*.48,.93],[sign*.39,1.15],[sign*.31,.94]],.17);
     b(g,edge,.08,.08,.20,sign*.41,.92);
   }
   const pointer=new T.Group();pointer.position.y=.83;g.add(pointer);g.userData.irisPointer=pointer;
   const prism=mesh(pointer,new T.OctahedronGeometry(.32,0),glass);prism.scale.set(.65,1.25,.65);prism.name='iris-prism';
   plate(pointer,light,[[-.11,-.08],[.11,-.08],[0,.18]],.075,0,0,.21).name='iris-pointer';
   if(high){
     ring(pointer,edge,.27,.024,12,0,-.14);
     for(const x of [-.34,.34])b(g,light,.075,.09,.035,x,.46,.10);
     ring(g,edge,.36,.021,12,0,.34);
   }
 }else if(id==='echo'){
   // Original violet phase-sculpture: a split crystal on a faceted plinth,
   // with an ornamental orbit describing an imaginary protective effect.
   c(g,dark,.46,.53,.14,6,0,.10).name='echo-plinth';
   c(g,shell,.40,.46,.17,6,0,.255);
   c(g,edge,.32,.35,.055,6,0,.365);
   const orbit=new T.Group();orbit.position.y=.86;g.add(orbit);g.userData.echoOrbit=orbit;
   const shard=mesh(orbit,new T.OctahedronGeometry(.37,0),shell,-.09,0,0,0,0,-.32);
   shard.scale.set(.65,1.16,.72);shard.name='echo-shard';
   const reflection=mesh(orbit,new T.OctahedronGeometry(.25,0),light,.17,.22,.015,0,0,.40);
   reflection.scale.set(.56,1.10,.68);
   ring(orbit,edge,.48,.023,high?24:8,0,0,0,0).name='echo-orbit';
   if(high){
     ring(orbit,light,.46,.018,16,0,0,0,Math.PI/3);
     for(const sign of [-1,1])b(g,light,.13,.035,.038,sign*.22,.27,.355);
     for(let i=0;i<3;i++)mesh(orbit,new T.OctahedronGeometry(.052,0),light,Math.cos(i*2.094)*.48,Math.sin(i*2.094)*.48,0);
   }
 }else if(id==='whisper'){
   // Gold pebble-shaped fictional team-relay token, with a smooth-looking
   // faceted inlay and rotating emblem. No real communication components.
   const outline=[[-.60,.22],[-.73,.35],[-.73,.57],[-.60,.70],[.60,.70],[.73,.57],[.73,.35],[.60,.22]];
   plate(g,shell,outline,.39).name='whisper-bead';
   plate(g,dark,outline.map(([x,y])=>[x*.89,.46+(y-.46)*.81]),.065,0,0,.21);
   plate(g,edge,[[-.47,.34],[-.54,.46],[-.47,.58],[-.10,.58],[-.03,.46],[-.10,.34]],.06,0,0,.25).name='whisper-inlay';
   const token=new T.Group();token.position.set(.31,.46,.27);g.add(token);g.userData.whisperToken=token;
   const emblem=mesh(token,new T.OctahedronGeometry(.15,0),light);emblem.scale.set(1,1,.42);emblem.name='whisper-token';
   for(const x of [-.60,.60])b(g,edge,.065,.14,.33,x,.46);
   if(high){
     ring(token,edge,.185,.017,16,0,0,0,0);
     for(const x of [-.36,-.22])b(g,light,.07,.04,.025,x,.46,.287);
     for(const x of [-.54,.54])b(g,dark,.095,.025,.25,x,.72);
   }
 }else if(id==='mender'){
   // Ivory relief capsule with an inset green leaf seal and paired side
   // grips. This is an imaginary restoration icon, not medical hardware.
   const outline=[[-.41,.13],[-.48,.30],[-.48,.85],[-.32,1.08],[.32,1.08],[.48,.85],[.48,.30],[.41,.13]];
   plate(g,shell,outline,.46).name='mender-shell';
   plate(g,dark,[[-.31,.39],[-.36,.48],[-.36,.78],[-.25,.92],[.25,.92],[.36,.78],[.36,.48],[.31,.39]],.055,0,0,.246);
   plate(g,edge,[[-.34,.13],[-.42,.28],[.42,.28],[.34,.13]],.47).name='mender-lid';
   const leaf=new T.Group();leaf.position.set(0,.64,.287);g.add(leaf);g.userData.menderLeaf=leaf;
   const emblem=mesh(leaf,new T.OctahedronGeometry(.16,0),light,-.075,.06,0,0,0,.48);
   emblem.scale.set(.56,1.24,.38);emblem.name='mender-leaf';
   const small=mesh(leaf,new T.OctahedronGeometry(.12,0),light,.11,-.045,0,0,0,-.52);
   small.scale.set(.58,1.14,.38);
   for(const x of [-.49,.49])b(g,edge,.11,.31,.33,x,.51);
   if(high){
     ring(leaf,edge,.24,.022,18,0,0,0,0);
     for(const x of [-.24,.24])b(g,light,.11,.035,.035,x,.95,.25);
     for(const x of [-.25,.25])b(g,dark,.12,.10,.035,x,.36,.25);
     for(const x of [-.24,.24])b(g,edge,.12,.055,.22,x,1.11);
   }
 }else if(id==='harbor'){
   // Upright hexagonal field lens with layered teal glass and a projected
   // protective symbol. This is decorative fantasy art, not device hardware.
   const hex=[[-.49,.42],[-.49,.89],[0,1.20],[.49,.89],[.49,.42],[0,.13]];
   plate(g,shell,hex,.15,0,0,0).name='harbor-frame';
   const inner=hex.map(([x,y])=>[x*.80,.665+(y-.665)*.80]);
   plate(g,edge,inner,.075,0,0,.09);
   plate(g,glass,inner.map(([x,y])=>[x*.88,.665+(y-.665)*.88]),.09,0,0,.16).name='harbor-facet';
   b(g,dark,.56,.13,.34,0,.13,-.045);
   const emblem=new T.Group();emblem.position.set(0,.665,.225);g.add(emblem);g.userData.harborEmblem=emblem;
   const jewel=mesh(emblem,new T.OctahedronGeometry(.19,0),light,0,0,.035);jewel.scale.set(1,1,.32);jewel.name='harbor-emblem';
   ring(emblem,edge,.26,.019,high?16:8,0,0,.045,0);
   if(high){
     for(const sign of [-1,1])for(const y of [.49,.83])b(g,light,.047,.095,.04,sign*.40,y,.11);
     b(g,edge,.38,.04,.06,0,.25,-.11);
   }
 }else if(id==='glimpse'){
   // Amber archive-viewing tile with a wide, faceted case and rotating
   // fictional scene glyph. No real cameras, access systems or signals.
   const contour=[[-.68,.14],[-.78,.25],[-.78,.56],[-.67,.69],[.67,.69],[.78,.56],[.78,.25],[.68,.14]];
   plate(g,shell,contour,.30).name='glimpse-shell';
   plate(g,dark,contour.map(([x,y])=>[x*.91,.415+(y-.415)*.85]),.065,0,0,.16);
   b(g,glass,.70,.35,.045,-.21,.415,.21);
   const optic=c(g,edge,.17,.19,.07,high?16:8,.46,.415,.23,Math.PI/2);optic.name='glimpse-optic';
   c(g,light,.105,.105,.04,high?12:6,.46,.415,.28,Math.PI/2);
   const glyph=new T.Group();glyph.position.set(-.21,.415,.25);g.add(glyph);g.userData.glimpseGlyph=glyph;
   mesh(glyph,new T.OctahedronGeometry(.13,0),light).name='glimpse-glyph';
   if(high){
     ring(g,edge,.20,.022,16,.46,.415,.28,0);
     for(const x of [-.61,.61])b(g,edge,.05,.17,.065,x,.415,-.17);
     for(const x of [-.22,0,.22])b(g,light,.09,.035,.045,x,.19,.17);
   }
 }else if(id==='glyph'){
   // Original ceramic archive medallion: stepped hex shell, rotating emblem disc.
   c(g,dark,.47,.55,.16,6,0,.13);c(g,shell,.51,.51,.2,6,0,.29);
   c(g,edge,.425,.425,.045,n,0,.415);
   const dial=new T.Group();dial.position.y=.47;g.add(dial);g.userData.glyphDial=dial;
   c(dial,dark,.36,.36,.06,n);
   c(dial,light,.062,.062,.045,high?12:6,0,.05,.22);
   b(dial,light,.15,.045,.04,-.19,.05,-.10,0,.32);
   b(dial,light,.15,.045,.04,-.19,.05,-.145,0,-.32);
   mesh(dial,new T.OctahedronGeometry(.095,0),light,.19,.05,-.13,0,0,.65);
   b(g,light,.06,.065,.14,0,.49,.46);
   if(high){
     ring(g,edge,.43,.025,n,0,.45);
     for(let i=0;i<6;i++)b(g,dark,.045,.045,.075,Math.sin(i*Math.PI/3)*.46,.377,Math.cos(i*Math.PI/3)*.46,0,i*Math.PI/3);
   }
 }else if(id==='supply'){
   // Original interlocking relief cases. The animated seal is a decorative game light.
   b(g,dark,1.16,.14,.78,0,.15);
   b(g,shell,1.05,.53,.71,0,.49);
   b(g,edge,1.12,.09,.76,0,.79);
   b(g,shell,.88,.26,.6,0,.97);
   b(g,dark,.73,.05,.46,0,1.125);
   b(g,light,.29,.11,.035,0,.56,.367);
   const seal=new T.Group();seal.position.set(0,1.145,0);g.add(seal);g.userData.supplySeal=seal;
   c(seal,light,.1,.15,.09,high?16:6);
   if(high){
     for(const x of [-.39,.39])for(const z of [-.345,.345])b(g,edge,.12,.43,.065,x,.48,z);
     for(const x of [-.53,.53])b(g,dark,.08,.14,.36,x,.65);
     ring(seal,edge,.2,.028,n,0,.045);
     for(const x of [-.21,.21])b(g,light,.08,.025,.18,x,1.12);
   }
 }else if(id==='veil-vest'){
   // Original civilian-relief display: layered soft-shell silhouette, a
   // sculpted back with the same fictional teal identity, and chamfered
   // pouches. Purely visual; no protection rating or real armor specification.
   const outline=[[-.46,.12],[-.54,.57],[-.38,1.08],[-.22,1.22],[-.13,.94],[.13,.94],[.22,1.22],[.38,1.08],[.54,.57],[.46,.12]];
   plate(g,shell,outline,.13,0,0,.17).name='veil-front-shell';
   plate(g,dark,outline,.13,0,0,-.17).name='veil-rear-shell';
   for(const x of [-.34,.34]){
     b(g,dark,.23,.2,.42,x,.49);b(g,shell,.15,.12,.4,x*.79,1.105,0,0,0,-x*.4);
   }
   const yoke=[[-.35,.4],[-.43,.8],[-.22,.9],[.22,.9],[.43,.8],[.35,.4]];
   const inlay=[[-.30,.45],[-.36,.75],[-.18,.84],[.18,.84],[.36,.75],[.30,.45]];
   const leaf=[[-.13,.69],[0,.63],[.13,.69],[.17,.77],[0,.73],[-.17,.77]];
   for(const side of [-1,1]){
     const face=side===1?'front':'rear';
     plate(g,edge,yoke,.045,0,0,side*.26).name='veil-'+face+'-yoke';
     plate(g,shell,inlay,.055,0,0,side*.30).name='veil-'+face+'-inlay';
     plate(g,light,leaf,.028,0,0,side*.35).name='veil-'+face+'-leaf';
   }
   if(high){
     const pouch=[[-.15,-.09],[-.15,.07],[-.10,.12],[.10,.12],[.15,.07],[.15,-.09],[.10,-.12],[-.10,-.12]];
     for(const x of [-.2,.2]){
       plate(g,dark,pouch,.13,x,.28,.29).name='veil-rounded-pouch';
       b(g,edge,.22,.042,.04,x,.35,.37);
       b(g,shell,.09,.12,.035,x,.57,.345);
     }
     for(const z of [-.245,.245])b(g,edge,.62,.035,.045,0,.17,z);
     for(const x of [-.22,.22])b(g,dark,.07,.22,.055,x,.28,-.29);
   }
 }else if(id==='dune-mask'){
   // Sand ceramic hood with a faceted rim, blue optical face and a rear
   // identification emblem. Cosmetic game art, not a respirator design.
   const hood=new T.SphereGeometry(.53,high?20:10,high?12:6);
   const body=mesh(g,hood,shell,0,.65,0);body.scale.set(.94,1.14,.88);
   body.name='dune-ceramic-crown';
   plate(g,edge,[[-.46,.79],[-.36,1.045],[.36,1.045],[.46,.79],[.36,.50],[-.36,.50]],.115,0,0,.405).name='dune-visor-rim';
   plate(g,dark,[[-.43,.79],[-.34,1.02],[.34,1.02],[.43,.79],[.34,.52],[-.34,.52]],.10,0,0,.44).name='dune-visor-bezel';
   plate(g,glass,[[-.36,.8],[-.28,.96],[.28,.96],[.36,.8],[.27,.61],[-.27,.61]],.07,0,0,.515).name='dune-optical-face';
   plate(g,light,[[-.20,.86],[-.14,.91],[.14,.91],[.20,.86],[.14,.875],[-.14,.875]],.022,0,0,.56).name='dune-visor-mark';
   c(g,dark,.29,.21,.16,high?12:6,0,.14).name='dune-collar';
   // Build the rear plate outside the rounded shell so its emblem remains
   // visible in the 180-degree inspection pose in both detail tiers.
   plate(g,dark,[[-.23,.67],[-.14,.86],[.14,.86],[.23,.67],[.14,.49],[-.14,.49]],.10,0,0,-.448).name='dune-rear-panel';
   plate(g,light,[[-.12,.73],[0,.79],[.12,.73],[0,.58]],.022,0,0,-.51).name='dune-rear-emblem';
   if(high){for(const x of [-.43,.43]){
     c(g,edge,.11,.11,.055,12,x,.71,.02,0,0,Math.PI/2);
     b(g,edge,.10,.14,.035,x*.78,.51,.455);
   }b(g,shell,.56,.08,.11,0,.99,.37);
     for(const x of [-.25,.25])b(g,edge,.055,.21,.045,x,.67,-.39,0,x*.8);}
 }else if(id==='medsling'){
   // Original padded rescue cradle with side grips and a luminous registration tab.
   const deck=[[-.36,-.88],[-.43,-.6],[-.38,.82],[-.23,1.02],[.23,1.02],[.38,.82],[.43,-.6],[.36,-.88]];
   shape(g,dark,deck,.12,0,.21);
   shape(g,shell,[[-.28,-.73],[-.31,-.54],[-.29,.74],[-.18,.85],[.18,.85],[.29,.74],[.31,-.54],[.28,-.73]],.16,0,.34);
   for(const x of [-.44,.44])b(g,edge,.085,.1,1.74,x,.27);
   for(const z of [-.96,.96])b(g,edge,.5,.09,.1,0,.26,z);
   const tab=b(g,light,.32,.025,.12,0,.435,-.52);tab.name='medsling-registration';g.userData.medslingTab=tab;
   if(high){for(const x of [-.45,.45])for(const z of [-.52,.52])b(g,dark,.14,.12,.25,x,.32,z);
     for(const z of [-.3,.08,.46])b(g,edge,.59,.035,.085,0,.435,z);}
 }else if(id==='float'){
   // Original orange petal flotation-game token. Its illuminated locator
   // is decorative; it is not a physical flotation device design.
   const center=new T.Group();g.add(center);
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2,petal=mesh(center,new T.SphereGeometry(.33,high?14:8,high?8:4),shell,Math.cos(a)*.48,.3,Math.sin(a)*.48,0,-a);
     petal.scale.set(1.32,.6,.9);
     if(high)b(g,edge,.17,.035,.09,Math.cos(a)*.63,.51,Math.sin(a)*.63,0,-a);
   }
   ring(g,dark,.42,.085,high?16:8,0,.3);
   c(g,edge,.14,.16,.09,high?12:6,0,.41);
   const beacon=new T.Group();beacon.position.y=.5;g.add(beacon);g.userData.floatBeacon=beacon;
   mesh(beacon,new T.OctahedronGeometry(.13,0),light,0,.13);
   if(high)ring(beacon,edge,.18,.022,12,0,.02);
 }else if(id==='relay-tower'){
   // Fictional collapsible relief-network station. Rotating halo is visual
   // flair, not a communications-system or signal construction diagram.
   c(g,dark,.25,.43,.13,6,0,.1);c(g,shell,.29,.36,.29,6,0,.31);
   for(let i=0;i<3;i++){
     const a=i*Math.PI*2/3;
     b(g,edge,.11,.11,.64,Math.sin(a)*.39,.14,Math.cos(a)*.39,0,a);
   }
   c(g,edge,.06,.11,.85,high?12:6,0,.84);
   c(g,shell,.22,.16,.23,6,0,1.31);
   const crown=new T.Group();crown.position.y=1.49;g.add(crown);g.userData.relayCrown=crown;
   ring(crown,light,.27,.035,high?16:8);
   b(crown,shell,.16,.13,.15,.2,.06,0);
   if(high){for(let i=0;i<3;i++)b(crown,edge,.07,.065,.21,Math.sin(i*2.094)*.3,.045,Math.cos(i*2.094)*.3,0,i*2.094);
     for(const x of [-.15,.15])b(g,light,.055,.15,.035,x,.31,.295);}
 }else if(id==='storybox'){
   // Fictional story archive console: a rounded-off silhouette, open display
   // and a decorative circular record glyph. No real terminal electronics.
   b(g,dark,1.18,.15,.8,0,.13);b(g,shell,1.06,.25,.72,0,.32);
   b(g,edge,1.0,.055,.65,0,.47);
   const screen=new T.Group();screen.position.set(0,.54,-.32);screen.rotation.x=-.14;g.add(screen);
   plate(screen,shell,[[-.56,0],[-.56,.68],[-.46,.76],[.46,.76],[.56,.68],[.56,0]],.12);
   b(screen,glass,.91,.56,.055,0,.41,.08);
   const dial=new T.Group();dial.position.set(.22,.42,.13);screen.add(dial);g.userData.storyDial=dial;
   ring(dial,light,.13,.018,high?16:8,0,0,0,0);
   b(dial,light,.1,.035,.035,.065,0,0);
   b(g,light,.25,.028,.1,-.28,.514,.14);
   if(high){for(const z of [-.21,.01,.23])b(g,dark,.2,.028,.055,.29,.511,z);
     for(const y of [.26,.39,.52])b(screen,light,.24,.027,.025,-.22,y,.12);
     for(const x of [-.39,.39])c(g,edge,.065,.065,.21,12,x,.53,-.32,0,0,Math.PI/2);}
 }else if(id==='field-grid'){
   // Fictional energy tokens in a transport cradle; no battery construction.
   b(g,dark,1.18,.15,.91,0,.14);
   for(const x of [-.34,.34])b(g,edge,.12,.1,.75,x,.235);
   for(const x of [-.28,.28]){
     plate(g,shell,[[-.22,0],[-.22,.66],[-.12,.75],[.12,.75],[.22,.66],[.22,0]],.6,x,.24);
     b(g,dark,.34,.35,.025,x,.64,.315);b(g,light,.2,.08,.04,x,.70,.337);
     if(high){for(const z of [-.24,.24])b(g,edge,.38,.055,.07,x,.405,z);
       b(g,edge,.2,.055,.27,x,1.01);}
   }
   const core=new T.Group();core.position.y=1.14;g.add(core);g.userData.fieldCore=core;
   mesh(core,new T.OctahedronGeometry(.13,0),light);
   if(high)ring(core,edge,.2,.023,12,0,0,0,0);
 }else if(id==='shelter'){
   // Open-sided stylized aid pavilion; purely environmental concept art.
   b(g,dark,1.5,.1,1.8,0,.11);
   for(const x of [-.66,.66])for(const z of [-.72,.72])b(g,edge,.08,.79,.08,x,.55,z);
   for(const sign of [-1,1])b(g,shell,.79,.085,1.88,sign*.35,1.12,0,0,0,-sign*.33);
   b(g,light,.1,.08,1.9,0,1.267);
   b(g,shell,1.29,.48,.055,0,.53,-.77);
   if(high){for(const z of [-.82,0,.82])for(const sign of [-1,1])b(g,edge,.79,.075,.045,sign*.35,1.19,z,0,0,-sign*.33);
     for(const x of [-.66,.66])b(g,dark,.16,.07,1.59,x,.065);}
 }else if(id==='lightbridge'){
   // Original impossible-light relief span: chamfered graphite floating tiles,
   // luminous ceramic inlays and a decorative traveling status crystal.
   // This is a static inspection sculpture, not a buildable bridge design.
   const tile=[[-.45,-.34],[.45,-.34],[.53,-.25],[.53,.25],[.45,.34],[-.45,.34],[-.53,.25],[-.53,-.25]];
   const inset=tile.map(([x,z])=>[x*.82,z*.82]);
   const leaf=[[-.115,-.09],[0,-.17],[.115,-.09],[.055,.045],[0,.16],[-.055,.045]];
   for(let i=0;i<3;i++){
     const z=(i-1)*.76;
     shape(g,dark,tile,.17,0,.15,z).name='lightbridge-shell-'+i;
     shape(g,shell,inset,.075,0,.275,z).name='lightbridge-inset-'+i;
     shape(g,light,leaf,.035,0,.332,z).name='lightbridge-leaf-'+i;
     if(high){
       for(const x of [-.43,.43])b(g,edge,.052,.045,.37,x,.272,z);
       b(g,glass,.44,.022,.045,0,.326,z+.235);
     }
   }
   // Symmetric edge ribbons and ceramic endcaps retain identity in the
   // reduced tier. The light crystal depicts purely imaginary energy.
   b(g,light,.047,.06,2.14,-.565,.16).name='lightbridge-port';
   b(g,light,.047,.06,2.14,.565,.16).name='lightbridge-starboard';
   for(const sign of [-1,1]){
     shape(g,edge,[[-.45,-.08],[.45,-.08],[.53,0],[.45,.08],[-.45,.08],[-.53,0]],.09,0,.17,sign*1.15);
     if(high)b(g,light,.34,.026,.055,0,.233,sign*1.15);
   }
   const pulse=new T.Group();pulse.position.set(.565,.42,0);pulse.name='lightbridge-status';
   g.add(pulse);g.userData.lightbridgePulse=pulse;
   const crystal=mesh(pulse,new T.OctahedronGeometry(.095,0),light);crystal.scale.set(.63,1,.63);
 }else if(id==='triage'){
   // Compact fictional relief kiosk, not medical equipment or a clinic plan.
   b(g,dark,1.35,.12,1.45,0,.11);
   b(g,shell,1.21,.92,1.25,0,.64);
   b(g,edge,1.33,.12,1.36,0,1.14);
   b(g,dark,.69,.69,.07,0,.53,.65);
   b(g,glass,.61,.29,.07,0,.74,.70);
   b(g,shell,.81,.07,.43,0,1.04,.8,Math.PI*.08);
   for(const x of [-.52,.52])b(g,light,.085,.75,.045,x,.64,.667);
   const marker=new T.Group();marker.position.set(0,1.33,0);g.add(marker);g.userData.triageMarker=marker;
   mesh(marker,new T.OctahedronGeometry(.17,0),light);
   if(high){ring(marker,edge,.24,.026,16);
     for(const x of [-.62,.62]){b(g,glass,.055,.30,.55,x,.76,-.13);b(g,edge,.052,.045,.61,x,.54,-.13);}
     b(g,light,.38,.055,.04,0,.32,.71);b(g,edge,.59,.08,.05,0,.18,-.65);}
 }else if(id==='trace-gloves'){
   // Mirrored relief-inspection mitts. Soft dark palms, ceramic dorsal
   // inlays and fictional luminous leaf badges are purely cosmetic.
   for(const sign of [-1,1]){
     const glove=new T.Group(),side=sign<0?'left':'right';glove.name='trace-'+side;
     glove.position.set(sign*.36,.06,0);glove.scale.x=sign;g.add(glove);
     const silhouette=[[-.22,0],[.22,0],[.25,.38],[.32,.51],[.26,.63],[.15,.53],[.14,.88],[.06,.98],[-.07,.95],[-.22,.74],[-.26,.36]];
     plate(glove,shell,silhouette,.25).name='trace-shell';
     b(glove,dark,.44,.18,.31,0,.12).name='trace-cuff';
     plate(glove,edge,[[-.19,.28],[.18,.28],[.17,.54],[0,.67],[-.18,.58]],.045,0,0,.14).name='trace-dorsal-inlay';
     plate(glove,dark,[[-.19,.29],[.17,.29],[.18,.56],[.03,.74],[-.17,.62]],.05,0,0,-.135).name='trace-palm-inlay';
     const leaf=[[-.10,.44],[0,.56],[.10,.44],[0,.35]];
     plate(glove,light,leaf,.035,0,0,.18).name='trace-front-leaf';
     plate(glove,light,leaf,.035,0,0,-.18).name='trace-rear-leaf';
     if(high){
       for(const x of [-.12,0,.12])b(glove,dark,.042,.12,.07,x,.76,.14);
       b(glove,edge,.32,.035,.055,0,.17,.17);
       b(glove,edge,.32,.035,.055,0,.17,-.17);
     }
   }
 }else if(id==='sable-kit'){
   // Original relief support pack: layered ceramic case and illuminated
   // fictional status gem. No weapon parts, internals or functioning specs.
   const outline=[[-.42,.11],[-.55,.28],[-.51,.8],[-.33,1.05],[.33,1.05],[.51,.8],[.55,.28],[.42,.11]];
   plate(g,shell,outline,.5).name='sable-shell';
   b(g,dark,.76,.1,.56,0,.16).name='sable-base';
   b(g,dark,.76,.12,.55,0,1.02).name='sable-crown';
   const rim=[[-.43,.45],[-.34,.37],[.34,.37],[.43,.45],[.43,.76],[.33,.86],[-.33,.86],[-.43,.76]];
   plate(g,edge,rim,.075,0,0,.28).name='sable-front-bezel';
   plate(g,dark,rim,.08,0,0,-.28).name='sable-rear-bezel';
   const token=new T.Group();token.position.set(0,.62,.36);g.add(token);g.userData.sableToken=token;
   mesh(token,new T.OctahedronGeometry(.16,0),light).name='sable-front-gem';
   plate(g,light,[[-.13,.62],[0,.77],[.13,.62],[0,.49]],.04,0,0,-.35).name='sable-rear-glyph';
   for(const x of [-.48,.48])b(g,dark,.12,.43,.37,x,.61);
   if(high){
     for(const x of [-.29,.29])b(g,light,.08,.21,.045,x,.62,.33);
     ring(g,edge,.22,.026,16,0,.62,.34,0);
     b(g,edge,.31,.09,.19,0,1.11);
     for(const x of [-.27,.27])b(g,edge,.075,.38,.05,x,.62,-.35);
   }
 }else if(id==='bridge-guard'){
   // Oversized escort prop with a luminous fictional field motif.
   // Purely cosmetic shield silhouette; no ballistic or material specification.
   const outline=[[-.52,.17],[-.67,.47],[-.61,1.23],[-.35,1.47],[.35,1.47],[.61,1.23],[.67,.47],[.52,.17],[0,.02]];
   plate(g,dark,outline,.16).name='bridge-guard-frame';
   plate(g,shell,outline.map(([x,y])=>[x*.9,.07+y*.91]),.18,0,0,.1).name='bridge-guard-shell';
   plate(g,glass,[[-.4,.91],[-.27,1.26],[.27,1.26],[.4,.91],[0,.74]],.055,0,0,.23).name='bridge-guard-lens';
   const core=b(g,light,.07,.49,.045,0,.49,.22);core.name='bridge-guard-core';
   g.userData.bridgeGuardCore=core;
   for(const x of [-.24,.24])b(g,edge,.1,.52,.14,x,.63,-.15,0,0,x*.4);
   if(high){for(const x of [-.48,.48])for(const y of [.45,1.04])b(g,light,.065,.18,.04,x,y,.22);
     b(g,edge,.38,.045,.04,0,1.33,.22);}
 }else if(id==='caretaker'){
   // White/orange relief pack with soft straps, pouches and an animated
   // decorative wayfinding marker. Not medical equipment or instructions.
   plate(g,shell,[[-.44,.13],[-.5,.38],[-.5,1.02],[-.35,1.18],[.35,1.18],[.5,1.02],[.5,.38],[.44,.13]],.58).name='caretaker-shell';
   b(g,dark,.76,.12,.63,0,.19);
   b(g,edge,.79,.42,.14,0,.55,.34);
   b(g,light,.34,.075,.045,0,.87,.32).name='caretaker-status';
   for(const x of [-.29,.29]){
     b(g,dark,.115,.75,.1,x,.68,-.35,0,0,-x*.3);
     b(g,edge,.18,.32,.47,x*1.8,.44);
   }
   const marker=new T.Group();marker.name='caretaker-marker';marker.position.set(0,1.27,0);g.add(marker);g.userData.caretakerMarker=marker;
   mesh(marker,new T.OctahedronGeometry(.12,0),light).name='caretaker-marker-light';
   if(high){ring(marker,edge,.19,.022,12);
     for(const x of [-.21,.21])b(g,dark,.24,.13,.055,x,.42,.42);
     b(g,edge,.37,.07,.2,0,1.2);}
 }else if(id==='lifeline'){
   // Forest-green rescue wayfinding lantern. The arrow and glow are purely
   // fictional arena symbols, not a real locator or navigation device.
   c(g,dark,.27,.40,.14,6,0,.10);
   for(let i=0;i<3;i++){
     const a=i*Math.PI*2/3;
     const foot=b(g,shell,.14,.12,.37,Math.sin(a)*.31,.12,Math.cos(a)*.31,0,a);
     if(i===0)foot.name='lifeline-foot';
   }
   c(g,shell,.19,.25,.45,6,0,.40);
   c(g,edge,.29,.20,.09,6,0,.675);
   const lamp=mesh(g,new T.OctahedronGeometry(.34,0),light,0,1.00);
   lamp.scale.set(.77,1.05,.77);lamp.name='lifeline-lamp';
   const pointer=new T.Group();pointer.position.y=1.39;g.add(pointer);g.userData.lifelineArrow=pointer;
   plate(pointer,light,[[-.24,-.055],[.055,-.055],[.055,-.14],[.27,0],[.055,.14],[.055,.055],[-.24,.055]],.07).name='lifeline-arrow';
   if(high){
     ring(g,edge,.31,.026,18,0,.89);
     for(let i=0;i<3;i++){
       const a=i*Math.PI*2/3;
       b(g,edge,.05,.32,.05,Math.sin(a)*.28,.91,Math.cos(a)*.28,0,a);
     }
     for(let i=0;i<3;i++){
       const a=i*Math.PI*2/3;
       b(g,light,.08,.028,.055,Math.sin(a)*.35,.19,Math.cos(a)*.35,0,a);
     }
   }
 }
 return g;
}
function vehicle(id,high,m){
 const g=new T.Group(),{shell,dark,edge,light,glass}=m,n=high?14:8;
 if(id==='cairn'||id==='mosaic'){
   const rover=id==='mosaic',w=rover?1.3:2.0,d=rover?2.0:3.5,h=rover?.62:1.2;
   b(g,dark,w,.34,d,0,.45);b(g,shell,w,h,d*.89,0,.68+h/2);b(g,edge,w*.87,.12,d*.82,0,.78+h);
   for(const x of [-w*.53,w*.53])for(const z of [-d*.31,0,d*.31]){c(g,dark,.38,.38,.28,n,x,.4,z,0,0,Math.PI/2);if(high)c(g,edge,.19,.19,.30,n,x,.4,z,0,0,Math.PI/2)}
   b(g,glass,w*.75,.24,.07,0,.8+h-.28,d*.45);b(g,light,w*.72,.075,.08,0,.75,d*.46);
   if(rover){c(g,edge,.09,.09,.32,8,0,1.47);c(g,light,.2,.2,.14,8,0,1.68)}else if(high){for(const x of [-w*.36,w*.36])b(g,edge,.23,.75,.06,x,.9,-d*.45)}
 }else if(id==='wren'){
   b(g,shell,1.38,1.18,2.9,0,1.15);b(g,glass,1.18,.66,.12,0,1.37,1.5,Math.PI/9);b(g,shell,.36,.38,2.7,0,1.17,-2.35);
   for(const x of [-.73,.73]){b(g,dark,.12,.13,2.6,x,.13);b(g,edge,.1,.5,.1,x,.45,.77);b(g,edge,.1,.5,.1,x,.45,-.77)}
   c(g,edge,.11,.11,.38,8,0,1.9);const rotor=new T.Group();rotor.position.y=2.15;g.add(rotor);b(rotor,dark,5.4,.065,.14);b(rotor,dark,.14,.065,5.4);if(high)b(rotor,light,.5,.075,.15,2.35);
   g.userData.rotor=rotor; b(g,edge,.1,.66,.6,0,1.5,-3.55);
 }else if(id==='zephyr'){
   shape(g,shell,[[0,-2.7],[.55,-.8],[.62,1.9],[-.62,1.9],[-.55,-.8]],.45,0,.48); // +Z facing
   shape(g,edge,[[-2.3,1.4],[-.45,-1.1],[.45,-1.1],[2.3,1.4],[.45,1.0],[-.45,1.0]],.12,0,.62);
   b(g,glass,.48,.22,.82,0,.84,.6);for(const x of [-.38,.38])b(g,shell,.13,.64,.7,x,1.02,-1.2,0,0,x*.3);
   b(g,light,.45,.075,.1,0,.5,-1.95);if(high){b(g,dark,.16,.05,1.5,0,.26,.43);for(const x of [-1.5,1.5])b(g,light,.14,.06,.1,x,.71,-.65)}
 }else if(id==='roadrunner'){
   // Preserve the original sand/green open observation rover identity.
   // -Z is the game-facing direction. All details are decorative game art;
   // neither the chassis nor the marker models real reconnaissance equipment.
   b(g,dark,1.55,.25,2.5,0,.52).name='roadrunner-chassis';
   shape(g,shell,[[-.68,1.18],[.68,1.18],[.58,-.82],[.35,-1.28],[-.35,-1.28],[-.58,-.82]],.36,0,.73).name='roadrunner-hull';
   b(g,glass,.91,.32,.1,0,1.22,-.35,-Math.PI*.12).name='roadrunner-forward-glass';
   b(g,dark,.76,.45,.56,0,1.0,.2).name='roadrunner-seat';
   for(const x of [-.62,.62])b(g,edge,.09,.78,.09,x,1.25,.44,0,0,x*.2).name='roadrunner-rollbar-support';
   b(g,edge,1.36,.09,.1,0,1.66,.44).name='roadrunner-rollbar';
   g.userData.wheels=[];g.userData.spin=[];g.userData.survey=[];
   for(const x of [-.82,.82])for(const z of [-.77,.77]){
     const wheel=new T.Group();wheel.name='roadrunner-wheel';wheel.position.set(x,.39,z);g.add(wheel);
     c(wheel,dark,.39,.39,.28,high?18:5,0,0,0,0,0,Math.PI/2);
     if(high)c(wheel,edge,.19,.19,.30,18,0,0,0,0,0,Math.PI/2);
     if(high)b(wheel,light,.035,.27,.068,Math.sign(x)*.16,.12,0).name='roadrunner-wheel-accent';
     else mesh(wheel,new T.PlaneGeometry(.068,.27),light,Math.sign(x)*.15,.12,0,0,Math.sign(x)*Math.PI/2).name='roadrunner-wheel-accent';
     g.userData.wheels.push(wheel);
   }
   b(g,light,.66,.07,.075,0,.91,-1.18).name='roadrunner-front-marker';
   if(high){b(g,edge,1.12,.08,.1,0,.61,1.27);b(g,shell,.61,.12,.44,0,1.42,.81);}
   const marker=new T.Group();marker.name='roadrunner-survey-emblem';marker.position.set(0,1.74,.47);g.add(marker);
   mesh(marker,new T.OctahedronGeometry(.18,0),light,0,.07,0,0,0,Math.PI/12);
   g.userData.survey.push(marker);
 }else if(id==='tideway'){
   // Preserve the prototype's sealed teal hull and amber edge accents.
   // A surface-course-only fantasy relief carrier: all details are decorative.
   shape(g,dark,high?[[0,-1.9],[.95,-1.48],[1.04,.9],[.68,1.72],[-.68,1.72],[-1.04,.9],[-.95,-1.48]]:[[0,-1.9],[1.04,-.8],[.68,1.72],[-.68,1.72],[-1.04,-.8]],.5,0,.46).name='tideway-keel';
   shape(g,shell,high?[[0,-1.72],[.83,-1.31],[.94,.85],[.6,1.58],[-.6,1.58],[-.94,.85],[-.83,-1.31]]:[[0,-1.72],[.94,-.7],[.6,1.58],[-.6,1.58],[-.94,-.7]],.47,0,.93).name='tideway-hull';
   b(g,shell,1.38,.61,1.69,0,1.47,-.15).name='tideway-cabin';
   b(g,glass,1.13,.33,.075,0,1.61,.71,Math.PI*.12).name='tideway-forward-glass';
   b(g,edge,1.48,.11,1.8,0,1.83,-.15).name='tideway-roof';
   for(const [side,x] of [['left',-1.02],['right',1.02]]){
     b(g,dark,.25,.38,2.34,x,.49,-.02).name='tideway-'+side+'-float';
     (high?b(g,light,.055,.11,1.08,Math.sign(x)*1.16,.57,-.3):mesh(g,new T.PlaneGeometry(1.08,.11),light,Math.sign(x)*1.146,.57,-.3,0,Math.sign(x)*Math.PI/2)).name='tideway-'+side+'-band';
     if(high){
       for(const z of [-.76,.32])b(g,edge,.15,.15,.35,x,.77,z);
       b(g,glass,.075,.29,1.10,x*.69,1.57,-.19).name='tideway-'+side+'-window';
       b(g,edge,.075,.08,1.82,x*.91,.97,-.07);
       b(g,shell,.075,.23,.32,x*.91,.89,0);
     }
   }
   (high?b(g,shell,1.05,.22,.48,0,1.23,-1.19):mesh(g,new T.PlaneGeometry(1.05,.48),shell,0,1.166,-1.19,-Math.PI/2)).name='tideway-relief-deck';
   if(high){
     b(g,light,.39,.045,.11,0,1.12,1.61);
     for(const x of [-.28,.28]){
       b(g,edge,.45,.27,.35,x,1.46,-1.19).name='tideway-relief-case';
     }
   }
   const lantern=new T.Group();lantern.name='tideway-shoreline-beacon';lantern.position.set(0,1.87,.34);g.add(lantern);
   mesh(lantern,new T.OctahedronGeometry(.16,0),light,0,.12,.08,0,0,Math.PI/12);
   if(high)c(lantern,edge,.10,.13,.14,12,0,.03);
   g.userData.spin=[];g.userData.wheels=[];g.userData.survey=[lantern];
   // Rotate the prototype's +Z bow toward the operation's -Z heading.
   g.rotation.y=Math.PI;g.scale.setScalar(1.35);g.position.y=-.60;
 }else if(id==='breakwater'){
   // Original slate/cyan harbor relief ship: retain the broad deck and
   // forward cabin, with stylized cargo bays and a sweeping game lantern.
   // Art only: no real vessel equipment, capacities or procedures.
   shape(g,shell,[[0,-2.54],[1.14,-1.65],[1.22,1.75],[.84,2.18],[-.84,2.18],[-1.22,1.75],[-1.14,-1.65]],.72,0,.43).name='breakwater-hull';
   b(g,edge,2.11,.13,3.72,0,.87,.03).name='breakwater-deck';
   b(g,shell,1.64,.68,1.09,0,1.24,1.13).name='breakwater-bridge';
   b(g,glass,1.42,.23,.08,0,1.48,1.71).name='breakwater-forward-glass';
   b(g,edge,1.78,.085,1.17,0,1.63,1.13).name='breakwater-roof';
   if(high){
     b(g,dark,1.86,.07,2.03,0,.99,-.69).name='breakwater-work-deck';
     for(const x of [-.5,.5]){
       b(g,shell,.64,.36,.7,x,1.17,-.62).name='breakwater-cargo-bay';
       b(g,light,.42,.05,.07,x,1.38,-.62);
       b(g,glass,.055,.23,.68,Math.sign(x)*.84,1.48,1.13);
       c(g,edge,.10,.10,.075,16,Math.sign(x)*1.06,.72,-.9,0,0,Math.PI/2).name='breakwater-trim';
       b(g,light,.085,.06,1.91,Math.sign(x)*.94,1.01,-.65);
       for(const z of [-1.39,.3,1.45])b(g,edge,.065,.27,.065,Math.sign(x)*.99,1.12,z);
     }
     b(g,dark,.23,.20,.31,0,1.8,1.12);
     c(g,edge,.065,.11,.34,14,0,1.91,1.12);
   }else{
     b(g,dark,1.86,.07,2.03,0,.99,-.69).name='breakwater-work-deck';
     b(g,shell,1.42,.36,.72,0,1.17,-.62).name='breakwater-cargo-bay';
     b(g,edge,.12,.45,.12,0,1.86,1.12);
   }
   const lantern=new T.Group();lantern.name='breakwater-harbor-lantern';lantern.position.set(0,2.14,1.12);g.add(lantern);
   // The asymmetric bright insert makes the animation visible at both tiers.
   mesh(lantern,new T.OctahedronGeometry(.19,0),light,0,.06,.10,0,0,Math.PI/12);
   g.userData.spin=[];g.userData.wheels=[];g.userData.survey=[lantern];
   g.rotation.y=Math.PI;g.scale.setScalar(1.45);g.position.y=-.65;
 }else if(id==='bluehaven'){
   // Promote the existing prototype to one canonical operation/locker
   // silhouette. Preserve its teal hull, deck cases and amber survey flag.
   // All shapes are cosmetic fictional game art, not vessel plans.
   shape(g,shell,[[0,-2.29],[.91,-1.56],[1.0,1.73],[.64,2.01],[-.64,2.01],[-1,1.73],[-.91,-1.56]],.66,0,.41).name='bluehaven-hull';
   b(g,edge,1.72,.11,3.39,0,.8,.13).name='bluehaven-deck';
   b(g,dark,1.43,.075,1.81,0,.91,-.71).name='bluehaven-work-deck';
   b(g,shell,1.34,.83,1.13,0,1.29,1.05).name='bluehaven-bridge';
   // Front-facing window corrected for the game's -Z forward convention.
   b(g,glass,1.17,.27,.08,0,1.57,1.64).name='bluehaven-forward-glass';
   b(g,edge,1.49,.12,1.22,0,1.75,1.05).name='bluehaven-roof';
   if(high){
     for(const x of [-.52,.52]){
       b(g,shell,.43,.38,.82,x,1.14,-.95).name='bluehaven-relief-case';
       b(g,light,.31,.05,.10,x,1.36,-.95);
       b(g,glass,.055,.24,.69,Math.sign(x)*.69,1.57,1.05).name='bluehaven-side-glass';
       b(g,edge,.055,.09,1.8,Math.sign(x)*.81,1.13,-.71).name='bluehaven-deck-rail';
       for(const z of [-1.39,-.15,1.47])b(g,edge,.065,.21,.065,Math.sign(x)*.81,1.02,z);
       c(g,edge,.105,.105,.045,16,Math.sign(x)*.68,1.19,1.34,0,0,Math.PI/2).name='bluehaven-decorative-port';
     }
     b(g,light,1.42,.075,.09,0,.92,-1.62);
     c(g,edge,.045,.075,.49,12,0,2.05,1.06);
   }else{
     b(g,shell,1.42,.30,.82,0,1.10,-.95).name='bluehaven-relief-case';
     b(g,edge,.09,.49,.09,0,2.05,1.06);
   }
   const flag=new T.Group();flag.name='bluehaven-survey-pennant';flag.position.set(0,2.32,1.06);g.add(flag);g.userData.havenFlag=flag;
   plate(flag,light,[[0,0],[.35,.08],[0,.18]],.045);
   // Original prototype pointed +Z; rotate the entire art and seat it at the
   // existing surface-course waterline. The two details share this transform.
   g.rotation.y=Math.PI;g.scale.setScalar(1.45);g.position.y=-.65;
 }else if(id==='silt'){
   shape(g,shell,[[0,-2.1],[.92,-.83],[.94,1.7],[-.94,1.7],[-.92,-.83]],.67,0,.42);
   b(g,dark,1.30,.17,2.65,0,.79,-.05);b(g,shell,1.10,.6,.94,0,1.03,.25);b(g,glass,1.0,.32,.08,0,1.26,.76);
   for(const x of [-.96,.96]){b(g,edge,.10,.14,2.45,x,.86,-.05);if(high)for(const z of [-.92,.5])b(g,edge,.09,.26,.09,x,1.02,z)}
   b(g,light,.36,.12,.12,0,.94,-1.27);
 }
 return g;
}
function assetMaterials(id){
 const [base,accent]=palettes[id];
 const soft=['veil-vest','medsling','float','shelter','trace-gloves','caretaker'].includes(id);
 return {shell:std(base,soft?.76:.48,soft?.08:.46),dark:std(0x202a2d,.81,.15),edge:std(0xadb8b9,.35,.75),light:std(accent,.37,.24,{emissive:accent,emissiveIntensity:.65}),glass:std(0x426975,.18,.35)};
}
// Build one actual tier; the mobility renderer owns its resources and clock.
// No duplicate geometry registry or extra LOD/context is allocated.
export function createTidewayTier(detail){return vehicle('tideway',detail!=='reduced',assetMaterials('tideway'));}
export function createBreakwaterTier(detail){return vehicle('breakwater',detail!=='reduced',assetMaterials('breakwater'));}
export function createRoadrunnerTier(detail){return vehicle('roadrunner',detail!=='reduced',assetMaterials('roadrunner'));}
export function createBluehavenTier(detail){
 const g=vehicle('bluehaven',detail!=='reduced',assetMaterials('bluehaven'));
 g.userData.spin=[];g.userData.wheels=[];g.userData.survey=[g.userData.havenFlag];
 return g;
}
export function createAssetModel(id){
 if(!MODEL_IDS.includes(id))return null;
 const materials=assetMaterials(id);
 const lod=new T.LOD(),build=high=>(vehicleIds.has(id)?vehicle:utility)(id,high,materials);
 const near=build(true),far=build(false);lod.addLevel(near,0);lod.addLevel(far,vehicleIds.has(id)?70:58,.15);
 lod.userData={id,materials,near,far};return lod;
}
export function animateAsset(model,time){
 if(!model)return;
 for(const level of [model.userData.near,model.userData.far]){
   if(level.userData.lumenPrism){level.userData.lumenPrism.rotation.y=time*1.6;level.userData.lumenPrism.position.y=.80+.035*Math.sin(time*3);}
   if(level.userData.aegisOrbit)level.userData.aegisOrbit.rotation.y=time*.85;
   if(level.userData.rotor)level.userData.rotor.rotation.y=time*7;
   if(level.userData.sableToken)level.userData.sableToken.rotation.z=time*.9;
   if(level.userData.lightbridgePulse){level.userData.lightbridgePulse.position.z=.48*Math.sin(time*1.4);level.userData.lightbridgePulse.rotation.y=time*1.1;}
   if(level.userData.bridgeGuardCore)level.userData.bridgeGuardCore.scale.y=1+.10*Math.sin(time*3);
   if(level.userData.caretakerMarker)level.userData.caretakerMarker.rotation.y=time*1.25;
   if(level.userData.wheels)for(const wheel of level.userData.wheels)wheel.rotation.x=-time*2.2;
   if(level.userData.survey&&['roadrunner','breakwater','tideway'].includes(model.userData.id))for(const marker of level.userData.survey)marker.rotation.y=Math.sin(time*1.4)*.55;
   if(level.userData.havenFlag)level.userData.havenFlag.rotation.y=time*1.1;
   if(level.userData.glyphDial)level.userData.glyphDial.rotation.y=time*1.8;
   if(level.userData.echoOrbit)level.userData.echoOrbit.rotation.y=time*1.25;
   if(level.userData.whisperToken)level.userData.whisperToken.rotation.z=time*.9;
   if(level.userData.menderLeaf)level.userData.menderLeaf.rotation.z=time;
   if(level.userData.lifelineArrow)level.userData.lifelineArrow.rotation.y=time*1.15;
   if(level.userData.irisPointer)level.userData.irisPointer.rotation.y=time*1.35;
   if(level.userData.harborEmblem)level.userData.harborEmblem.rotation.z=time*.8;
   if(level.userData.glimpseGlyph)level.userData.glimpseGlyph.rotation.z=time*1.1;
   if(level.userData.medslingTab)level.userData.medslingTab.scale.x=1+.10*Math.sin(time*3);
   if(level.userData.floatBeacon){level.userData.floatBeacon.position.y=.5+.035*Math.sin(time*3);level.userData.floatBeacon.rotation.y=time*1.2;}
   if(level.userData.relayCrown)level.userData.relayCrown.rotation.y=time*1.4;
   if(level.userData.storyDial)level.userData.storyDial.rotation.z=time*1.35;
   if(level.userData.fieldCore){level.userData.fieldCore.position.y=1.14+.045*Math.sin(time*3);level.userData.fieldCore.rotation.y=time*1.5;}
   if(level.userData.triageMarker){level.userData.triageMarker.position.y=1.33+.035*Math.sin(time*2);level.userData.triageMarker.rotation.y=time*1.2;}
   if(level.userData.supplySeal){level.userData.supplySeal.position.y=1.145+.055*Math.sin(time*5);level.userData.supplySeal.rotation.y=time*2;}
 }
}
export function disposeAsset(model){
 if(!model)return;
 model.removeFromParent();model.traverse(o=>o.geometry?.dispose());
 for(const m of Object.values(model.userData.materials))m.dispose();
}
export function modelTriangleBudget(model){
 const count=g=>{let triangles=0,meshes=0;g.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});return {triangles,meshes}};
 return {near:count(model.userData.near),far:count(model.userData.far)};
}

export function setAssetLOD(model,low){
 model.autoUpdate=false;model.levels[0].object.visible=!low;model.levels[1].object.visible=!!low;
}


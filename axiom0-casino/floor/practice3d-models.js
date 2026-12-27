import * as THREE from './three.module.js';
import {solo} from './motor-pool.js';
import {buildInspectionRig,buildDumpRig} from './cdl-rig-view.js';
const c={steel:0x869cab,dark:0x273846,blue:0x288aa6,white:0xd5dce1,teal:0x5ed5bf,orange:0xe9a84d,red:0xc14f4b,wood:0x9b745a,glass:0x325266};
function m(color,metalness=0){return new THREE.MeshStandardMaterial({color,roughness:.55,metalness});}
export function box(g,w,h,d,x,y,z,color=c.steel){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m(color));a.position.set(x,y,z);g.add(a);return a;}
function ell(g,x,y,z,rx,ry,rz,color){let a=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),m(color));a.position.set(x,y,z);a.scale.set(rx,ry,rz);g.add(a);return a;}
function cyl(g,rt,rb,h,x,y,z,color=c.steel,axis='y'){let a=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24),m(color,.18));a.position.set(x,y,z);if(axis==='x')a.rotation.z=Math.PI/2;if(axis==='z')a.rotation.x=Math.PI/2;g.add(a);return a;}
function tor(g,r,t,x,y,z,color=c.steel,axis='z'){let a=new THREE.Mesh(new THREE.TorusGeometry(r,t,10,28),m(color));a.position.set(x,y,z);if(axis==='y')a.rotation.x=-Math.PI/2;if(axis==='x')a.rotation.y=Math.PI/2;g.add(a);return a;}
function rod(g,a,b,r,color=c.steel){let p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p);let o=cyl(g,r,r,d.length(),0,0,0,color);o.position.copy(p.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
function sized(g,source,length,rotate=true){let b=new THREE.Box3().setFromObject(source),s=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());let p=new THREE.Group();p.add(source);source.position.sub(new THREE.Vector3(center.x,b.min.y,center.z));p.scale.setScalar(length/Math.max(s.x,s.z,s.y));if(rotate)p.rotation.y=Math.PI;g.add(p);return p;}
const tire=(g,x,y,z,axis='x',r=.55)=>{cyl(g,r,r,.32,x,y,z,c.dark,axis);cyl(g,r*.57,r*.57,.37,x,y,z,c.steel,axis);};
function table(g,w=2.4,d=1.6){box(g,w,.14,d,0,1.15,0,c.white);for(let x of [-w*.42,w*.42])for(let z of [-d*.38,d*.38])box(g,.13,1.1,.13,x,.55,z,c.steel);}
// Explicit sample markers for the fictional wind inspection exercise. They
// carry no real equipment status or operational authority. Text is solid
// geometry so it stays readable without textures or network dependencies.
function windHold(g){
 const words=[['1001','1001','1111','1001','1001'],['0110','1001','1001','1001','0110'],['1000','1000','1000','1000','1111'],['1110','1001','1001','1001','1110']];
 for(const side of [-1,1]){
  const faceZ=side>0?.26:-.025,letterZ=side>0?.29:-.055;
  box(g,1.36,.83,.025,0,1.75,faceZ,c.red);
  for(let i=0;i<words.length;i++)for(let row=0;row<5;row++){
   const pattern=words[i][row];let col=0;
   while(col<4){
    if(pattern[col]!=='1'){col++;continue;}
    let end=col+1;while(end<4&&pattern[end]==='1')end++;
    const x=side*(-.57+i*.30+(col+end)*.03);
    box(g,(end-col)*.06,.058,.02,x,1.75+(2-row)*.062,letterZ,c.white);
    col=end;
   }
  }
 }
}
export function model(o){let g=new THREE.Group(),name=o.model;
 switch(name){
 case 'target':{let a=tor(g,.85,.065,0,.08,0,c.teal,'y');a.material.emissive.setHex(0x0c514a);box(g,1.1,.03,1.1,0,.018,0,0x2d7567);break;}
 case 'plane':sized(g,solo('plane',0x347fa0,{detail:true,shadow:false}),4);
  if(o.trafficRadius){
   const boundary=new THREE.Mesh(new THREE.RingGeometry(o.trafficRadius-.065,o.trafficRadius,64),new THREE.MeshBasicMaterial({color:c.teal,side:THREE.DoubleSide,transparent:true,opacity:.75}));
   boundary.rotation.x=-Math.PI/2;boundary.position.y=.035;g.add(boundary);
  }
  break;
 case 'car':sized(g,solo('sedan',0x347fa0,{detail:true,shadow:false}),3);break;
 case 'truck':sized(g,buildInspectionRig('single','blue'),5.6);break;
 case 'dump':sized(g,buildDumpRig(),4.4);break;
 case 'heli':ell(g,0,.8,0,.7,.7,1.1,c.blue);ell(g,0,.93,-.5,.64,.44,.65,c.glass);rod(g,[0,.85,.5],[0,1.2,2.3],.14,c.blue);box(g,.12,.8,.35,0,1.5,2.2,c.blue);cyl(g,.11,.11,.5,0,1.5,0,c.steel);let rotor=new THREE.Group();rotor.position.y=1.8;box(rotor,.14,.04,4.1,0,0,0,c.dark);box(rotor,4.1,.04,.14,0,0,0,c.dark);g.add(rotor);g.userData.rotor=rotor;for(let x of [-.55,.55]){rod(g,[x,.06,-.9],[x,.06,.9],.06,c.steel);rod(g,[x,.06,.4],[x*.6,.55,.4],.06,c.steel);}break;
 case 'tug':case 'ship':case 'riverboat':{let l=name==='tug'?3:name==='ship'?5:4;ell(g,0,.5,0,.8,.5,l/2,c.dark);box(g,1.5,.25,l*.8,0,.75,0,c.red);box(g,1.25,1.05,l*.48,0,1.35,l*.05,c.white);box(g,1.28,.4,l*.42,0,1.7,l*.05,c.glass);cyl(g,.12,.17,.6,.38,2.05,.4,c.dark);if(name!=='tug')for(let i=0;i<3;i++)box(g,1.1,.6,.68,0,1.1,-l*.3+i*.73,[c.orange,c.blue,c.teal][i]);break;}
 case 'forklift':box(g,1.2,.65,1.8,0,.65,.15,c.orange);box(g,.75,.3,.7,0,1.05,.2,c.dark);for(let x of [-.5,.5]){for(let z of [-.67,.65])tire(g,x,.3,z,'x',.31);box(g,.09,1.75,.1,x,1.55,-.65,c.dark);box(g,.1,.08,1.0,x,.18,-1.13,c.steel);box(g,.08,1.35,.08,x,1.56,.65,c.dark);}box(g,1.1,.09,1.55,0,2.2,0,c.dark);break;
 case 'swimmer':ell(g,0,.22,0,.37,.18,.8,c.blue);ell(g,0,.28,-.8,.25,.23,.27,0xc58b6c);for(let x of [-1,1]){rod(g,[x*.25,.24,-.3],[x*.65,.18,-1],.115,0xc58b6c);rod(g,[x*.17,.17,.55],[x*.22,.1,1.25],.115,c.blue);}break;
 case 'wheel':tire(g,0,.85,0,'z',.85);for(let j=0;j<8;j++){let a=j*Math.PI/4;cyl(g,.05,.05,.075,.34*Math.cos(a),.85+.34*Math.sin(a),-.22,c.white,'z');}break;
 case 'lamp':box(g,1.35,.7,.45,0,.35,0,c.dark);box(g,1.14,.51,.075,0,.35,-.25,0xe28b69);break;
 case 'hose':for(let i=0;i<18;i++){let a=i*Math.PI/9;rod(g,[Math.cos(a)*.75,.18+Math.sin(a)*.12,Math.sin(a)*.75],[Math.cos(a+Math.PI/9)*.75,.18+Math.sin(a+Math.PI/9)*.12,Math.sin(a+Math.PI/9)*.75],.115,c.dark);}cyl(g,.17,.17,.38,.75,.2,0,c.steel,'z');break;
 case 'coupling':cyl(g,.8,.8,.15,0,.35,0,c.steel);box(g,.24,.45,1.4,0,.65,0,c.dark);tor(g,.26,.08,0,.52,-.57,c.orange,'y');break;
 case 'cone':cyl(g,.035,.46,.9,0,.45,0,c.orange);box(g,.95,.08,.95,0,.04,0,c.dark);cyl(g,.21,.27,.16,0,.55,0,c.white);break;
 case 'buoy':ell(g,0,.36,0,.46,.36,.46,c.orange);cyl(g,.11,.2,.5,0,.78,0,c.red);break;
 case 'barrier':box(g,2.0,.55,.47,0,.28,0,c.orange);for(let x of [-.65,0,.65])box(g,.23,.34,.49,x,.31,0,c.white);break;
 case 'pile':for(let i=0;i<18;i++)ell(g,Math.sin(i*2.4)*(.3+(i%3)*.34),.15+(i%4)*.09,Math.cos(i*2.4)*.7,.28,.24,.28,0x9d8465);break;
 case 'folder':box(g,1.35,.12,.93,0,.12,0,c.wood);box(g,.5,.12,.18,-.33,.12,-.52,c.wood);box(g,1.12,.06,.77,0,.21,0,c.white);for(let i=0;i<4;i++)box(g,.8,.008,.025,0,.248,-.22+i*.13,c.steel);break;
 case 'crate':box(g,1.2,1.0,1.1,0,.62,0,c.wood);for(let z of [-.57,.57])for(let y of [.29,.94])box(g,1.27,.13,.1,0,y,z,c.dark);for(let x of [-.45,.45])box(g,.18,.15,1.35,x,.075,0,c.wood);break;
 case 'bucket':cyl(g,.6,.41,.75,0,.42,0,c.blue);tor(g,.59,.035,0,.81,0,c.steel,'y');cyl(g,.52,.52,.025,0,.77,0,c.glass);break;
 case 'monitor':case 'console':case 'panel':case 'server':{if(name==='server'){box(g,1.2,2.4,.85,0,1.2,0,c.dark);for(let i=0;i<7;i++){box(g,1.04,.24,.04,0,.3+i*.29,-.45,c.steel);box(g,.15,.07,.06,.37,.3+i*.29,-.49,c.teal);}}else{table(g,2.1,1.2);box(g,1.55,1.04,.16,0,1.75,.15,c.dark);box(g,1.35,.83,.035,0,1.75,.05,c.glass);for(let i=0;i<5;i++)box(g,.15,.03,.045,-.5+i*.24,1.48+i*.11,.018,c.teal);box(g,1.05,.055,.37,0,1.25,-.35,c.dark);}break;}
 case 'barber':cyl(g,.64,.75,.18,0,.09,0,c.steel);cyl(g,.13,.13,.75,0,.5,0,c.steel);box(g,1.0,.22,.9,0,.98,0,c.dark);box(g,1.0,1.2,.22,0,1.54,.38,c.dark);ell(g,0,1.52,0,.46,.55,.32,c.white);ell(g,0,2.26,-.1,.36,.45,.33,0xb98362);let hair=ell(g,0,2.48,-.1,.37,.27,.34,0x2b2523);g.userData.hair=hair;for(let x of [-.57,.57])box(g,.18,.13,.7,x,1.31,0,c.dark);break;
 case 'fold':for(let i=0;i<3;i++)box(g,1.1,.1,.77,0,.07+i*.105,0,c.white);break;
 case 'clipper':box(g,.42,.28,1.18,0,.14,0,c.dark);box(g,.55,.12,.25,0,.16,-.62,c.steel);for(let j=0;j<8;j++)box(g,.035,.06,.2,-.23+j*.065,.23,-.76,c.white);break;
 case 'comb':box(g,1.4,.09,.2,0,.09,0,c.dark);for(let j=0;j<15;j++)box(g,.047,.07,.45,-.65+j*.092,.07,-.26,c.dark);break;
 case 'engine':case 'enginepart':{let r=name==='engine'?1.38:.7,l=name==='engine'?2.5:1;for(let i=0;i<3;i++){tor(g,r,.12,0,r,i*l/3-l/3,c.steel);cyl(g,r*.85,r*.85,.16,0,r,i*l/3-l/3,c.dark,'z');}let fan=new THREE.Group();fan.position.set(0,r,-l*.45);for(let j=0;j<12;j++){let a=j*Math.PI/6,b=box(fan,.13,r*.7,.1,Math.sin(a)*r*.43,Math.cos(a)*r*.43,0,c.steel);b.rotation.z=-a;}cyl(fan,r*.24,r*.24,.35,0,0,0,c.blue,'z');g.add(fan);g.userData.fan=fan;break;}
 case 'blade':box(g,.76,.13,2.1,0,.24,0,c.white);box(g,.34,.34,.4,0,.2,1.05,c.steel);break;
 case 'turbine':{cyl(g,.25,.65,5,0,2.5,0,c.white);box(g,1.05,.78,1.7,0,5.15,.25,c.white);let rotor=new THREE.Group();rotor.position.set(0,5.15,-.72);for(let i=0;i<3;i++){let a=i*Math.PI*2/3;let b=box(rotor,.28,2.65,.12,Math.sin(a)*1.43,Math.cos(a)*1.43,0,c.white);b.rotation.z=-a;}g.add(rotor);g.userData.fan=rotor;break;}
 case 'rack':for(let x of [-1.3,1.3])for(let z of [-.5,.5])box(g,.1,3,.1,x,1.5,z,c.orange);for(let y of [.3,1.3,2.3]){box(g,2.8,.1,1.2,0,y,0,c.steel);for(let x of [-.7,.7])box(g,.8,.62,.83,x,y+.36,0,c.wood);}break;
 case 'anvil':box(g,1.3,.4,.75,0,.2,0,c.dark);box(g,.65,.6,.64,0,.7,0,c.dark);box(g,1.65,.3,.8,0,1.12,0,c.steel);cyl(g,0,.33,.8,-1.16,1.1,0,c.steel,'x');break;
 case 'sign':box(g,.12,.14,1.05,0,.07,0,c.dark);box(g,.12,1.5,.12,0,.8,0,c.steel);box(g,1.2,.76,.08,0,1.65,0,c.orange);box(g,.92,.12,.09,0,1.65,-.02,c.dark);break;
 case 'scaffold':for(let x of [-1.5,1.5])for(let z of [-.8,.8])rod(g,[x,0,z],[x,3.8,z],.07,c.orange);for(let y of [1.1,2.4,3.7])box(g,3.2,.09,1.8,0,y,0,c.steel);for(let z of [-.8,.8])rod(g,[-1.5,.2,z],[1.5,3.7,z],.065,c.steel);break;
 case 'animal':ell(g,0,1.15,0,.76,.63,1.25,0x947350);ell(g,0,1.46,-1.12,.4,.51,.49,0xb18a62);for(let x of [-.45,.45])for(let z of [-.65,.68])rod(g,[x,1.02,z],[x,.08,z],.11,0x84603f);for(let x of [-.28,.28])ell(g,x,1.93,-1.1,.14,.34,.12,0x9c7753);break;
 case 'heart':ell(g,-.28,.96,0,.57,.83,.5,c.red);ell(g,.24,1.03,0,.58,.74,.51,0xa73e46);rod(g,[.04,1.38,.1],[.04,1.89,.1],.17,0x9d3d43);rod(g,[-.32,1.42,-.2],[-.38,1.85,-.28],.14,0x5479a9);g.userData.beat=true;break;
 case 'lungs':for(let x of [-.51,.51])ell(g,x,.92,0,.46,.87,.36,0xca8f87);rod(g,[0,1.95,0],[0,1.23,0],.13,c.white);for(let x of [-.48,.48])rod(g,[0,1.25,0],[x,.94,0],.09,c.white);break;
 case 'brain':for(let j=0;j<18;j++){let a=j*Math.PI*2/18;ell(g,Math.cos(a)*.46,.68+(j%3)*.16,Math.sin(a)*.37,.27,.28,.29,0xd79f90);}ell(g,0,.8,0,.5,.55,.5,0xba807b);break;
 case 'bone':rod(g,[0,.25,0],[0,1.5,0],.16,c.white);for(let y of [.2,1.55])for(let x of [-.13,.13])ell(g,x,y,0,.23,.22,.22,c.white);break;
 case 'torso':ell(g,0,1.6,0,.85,1.2,.42,0xb79783);ell(g,0,3.02,0,.42,.55,.36,0xc5a48c);for(let x of [-.9,.9])rod(g,[x*.75,2.3,0],[x,1.05,0],.19,0xc5a48c);ell(g,-.22,1.95,-.38,.3,.46,.16,c.red);for(let x of [-.45,.45])ell(g,x,1.82,-.32,.29,.6,.17,0xc88784);break;
 case 'table':table(g,2.7,1.5);box(g,2.5,.16,1.37,0,1.29,0,c.blue);break;
 case 'probe':rod(g,[0,.17,.75],[0,.17,-.8],.07,c.steel);cyl(g,.18,.18,.55,0,.17,.65,c.dark,'z');break;
 case 'ring':tor(g,.5,.1,0,.12,0,c.orange,'y');break;
 case 'tower':box(g,1.4,4.5,1.4,0,2.25,0,c.steel);box(g,2.15,.8,2.15,0,4.6,0,c.glass);box(g,2.2,.15,2.2,0,5.08,0,c.white);break;
 case 'hangar':case 'building':box(g,4,2.7,3.1,0,1.35,0,c.steel);box(g,3.4,1.95,.08,0,1,-1.6,c.dark);box(g,4.2,.15,3.25,0,2.76,0,c.white);break;
 case 'part':rod(g,[0,.23,-.68],[0,.23,.68],.18,c.steel);cyl(g,.37,.37,.16,0,.23,-.62,c.dark,'z');cyl(g,.37,.37,.16,0,.23,.62,c.dark,'z');break;
 case 'cube':box(g,1.0,.9,1.0,0,.45,0,c.blue);box(g,.77,.04,.77,0,.93,0,c.teal);break;
 default:throw Error('Unknown training model: '+name);
 }
 if(o.fault){
  if(o.visualFault==='cdl-sidewall'){
   // Classroom tire: visualization on each sidewall (radius .85, hub
   // radius .4845, face z=±.16). Stylized model-unit overlay, not a real
   // defect measurement or evidence of vehicle roadworthiness.
   for(const side of [-1,1]){
    const z=side*.175,points=[[.58,.68,z],[.65,.76,z],[.64,.85,z],[.69,.96,z],[.58,1.03,z]];
    for(let i=1;i<points.length;i++)rod(g,points[i-1],points[i],.028,c.red).material.emissive.setHex(0x8f120d);
   }
  }else if(o.visualFault==='cdl-hose-split'){
   // Sample ring at z=.75 has center y=.30 and radius .115. Keep the
   // marker over its upper surface, not on the workshop floor.
   const points=[[-.15,.425,.72],[-.075,.425,.79],[0,.425,.75],[.075,.425,.71],[.15,.425,.78]];
   for(let i=1;i<points.length;i++)rod(g,points[i-1],points[i],.025,c.red).material.emissive.setHex(0x8f120d);
  }else if(o.visualFault==='wind-hold')windHold(g);
  else if(o.visualFault==='wind-blade-crack'){
   // The blade sample top is y=.305. The previous generic floor marker
   // was occluded by that blade surface even from overhead.
   const points=[[-.30,.33,.28],[-.12,.33,.39],[0,.33,.35],[.15,.33,.49],[.30,.33,.41]];
   for(let i=1;i<points.length;i++)rod(g,points[i-1],points[i],.022,c.red).material.emissive.setHex(0x8f120d);
  }else{const mark=box(g,.14,.025,.6,0,.04,-.72,c.red);mark.rotation.y=.47;const a=rod(g,[-.34,.18,-.45],[.32,.18,-.45],.033,c.red);a.material.emissive.setHex(0x8f120d);}
 }
 return g;
}
export function environment(room){let g=new THREE.Group(),interior=!['airfield','road','harbor','pool','energy','construction','zoo','city'].includes(room),floor=room==='pool'||room==='harbor'?0x306b83:interior?0x81919b:room==='airfield'||room==='energy'||room==='zoo'?0x68866a:0x53616a;box(g,30,.18,30,0,-.1,0,floor);
 if(room==='airfield'||room==='road'||room==='city'){box(g,7,.025,27,0,.01,0,0x3a4855);for(let z=-12;z<13;z+=4)box(g,.14,.03,2,0,.03,z,0xe2e7e4);}
 if(room==='pool'){for(let x of [-10,-5,0,5,10])box(g,.07,.025,26,x,.02,0,0xd4b65a);for(let x of [-14,14])box(g,1.4,.22,29,x,.03,0,c.white);}
 if(room==='harbor'){box(g,5,.3,28,13,0,0,c.wood);box(g,27,.3,4,0,0,-13,c.wood);for(let z=-11;z<13;z+=4)cyl(g,.17,.17,.6,10.5,.3,z,c.dark);}
 if(interior){box(g,30,3.6,.22,0,1.8,-15,0x9eb3ba);box(g,.22,3.6,30,-15,1.8,0,0xb4c5ca);for(let x=-12;x<=12;x+=6)box(g,4,.95,.06,x,2.45,-14.87,0x586f7e);if(room==='court'){table(g,5,2);g.children.slice(-5).forEach(a=>a.position.z-=12);}if(room==='salon')for(let x of [-9,0,9]){box(g,2.8,2.1,.09,x,2,-14.8,0xb8dae3);box(g,3,.15,.75,x,1,-14.4,c.wood);}if(room==='medical')for(let x of [-11,11])box(g,2.3,1.9,1.5,x,.95,-10,c.white);if(room==='finance')for(let x of [-9,-3,3,9]){box(g,4,1.6,.09,x,2.15,-14.8,c.dark);for(let i=0;i<5;i++)box(g,.35,.2+i*.16,.06,x-1.6+i*.65,1.5+i*.08,-14.72,c.teal);}}
 if(room==='zoo'||room==='construction')for(let i=-12;i<13;i+=3){box(g,.08,1.6,.08,i,.8,-13,c.dark);box(g,3,.07,.08,i,1.2,-13,c.steel);}
 g.add(new THREE.GridHelper(28,28,0x91adb2,0x8198a2));return g;}

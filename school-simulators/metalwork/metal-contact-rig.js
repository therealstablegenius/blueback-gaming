// Original Blueback cold-prop geometry. Invented scene metres, no operating dimensions.
// Separate sample faces from the narrower supports, so the visible contact gap
// is the same as the numerical sample gap throughout approach and retraction.
export const CONTACT_RIG=Object.freeze({sourceX:-.55,sampleWidth:.9,supportWidth:.86,
 benchY:.22,benchHeight:.20,sampleY:.55,sampleHeight:.26,
 fixedSeamY:.39,sledDepth:.79,railTop:.3925,railZ:.46,railWidth:.12});
const benchTop=CONTACT_RIG.benchY+CONTACT_RIG.benchHeight/2;
const sampleBottom=CONTACT_RIG.sampleY-CONTACT_RIG.sampleHeight/2;
const mid=(a,b)=>(a+b)/2;
export function buildContactBench(THREE,parent,{dark,rail}){
 const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;};
 const bench=box(4.1,CONTACT_RIG.benchHeight,1.28,0,CONTACT_RIG.benchY,0,dark);
 const rails=[],bolts=[];
 bench.name='contact-bench';
 const boltMaterial=new THREE.MeshStandardMaterial({color:0xb0b9ba,roughness:.52,metalness:.5});
 for(const z of [-CONTACT_RIG.railZ,CONTACT_RIG.railZ]){
  const guide=box(3.75,CONTACT_RIG.railTop-benchTop,CONTACT_RIG.railWidth,0,mid(benchTop,CONTACT_RIG.railTop),z,rail);
  guide.name='contact-guide';rails.push(guide);
  for(const x of [-1.75,-1.15,-.55,.05,.65,1.25,1.75]){
   const bolt=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.025,8),boltMaterial);
   bolt.position.set(x,CONTACT_RIG.railTop+.025/2,z);parent.add(bolt);bolts.push(bolt);
  }
 }
 return {bench,rails,bolts};
}
export const receiverCenter=gap=>CONTACT_RIG.sourceX+CONTACT_RIG.sampleWidth+gap;
export function buildContactRig(THREE,parent,gap,{steel,sourceStrip,receiverStrip,rail,dark}){
 const mat=(color,roughness=.55,metalness=.16)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 function box(parent,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
function bevelBlock(parent,w,h,d,x,y,z,material){
 const b=.025,sh=new THREE.Shape();sh.moveTo(-w/2+b,-d/2+b);sh.lineTo(w/2-b,-d/2+b);sh.lineTo(w/2-b,d/2-b);sh.lineTo(-w/2+b,d/2-b);sh.closePath();
 const geo=new THREE.ExtrudeGeometry(sh,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,steps:1});
 geo.center();geo.rotateX(-Math.PI/2);geo.computeBoundingBox();const size=geo.boundingBox.getSize(new THREE.Vector3());geo.scale(w/size.x,h/size.y,d/size.z);
 const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o;
}
function sample(parent,x,steel,strip,rail){
 const g=new THREE.Group();g.position.set(x,0,0);parent.add(g);
 const body=bevelBlock(g,CONTACT_RIG.sampleWidth,CONTACT_RIG.sampleHeight,.72,0,CONTACT_RIG.sampleY,0,steel);
 box(g,.70,.045,.52,0,.70,0,mat(0xabb6b7,.39,.4));
 // Original nonweapon decorative motif: shallow rounded disc and four corner studs.
 const disk=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.025,32),mat(0x4c656a,.48,.4));disk.position.set(0,.74,0);g.add(disk);
 for(const x of [-.27,.27])for(const z of [-.21,.21]){const n=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.025,12),rail);n.position.set(x,.74,z);g.add(n);}
 box(g,.64,.11,.022,0,.56,.372,strip);return {group:g,body};
}

 const w=CONTACT_RIG.supportWidth,x=CONTACT_RIG.sourceX;
 const fixedLower=box(parent,w,CONTACT_RIG.fixedSeamY-benchTop,CONTACT_RIG.sledDepth,x,mid(benchTop,CONTACT_RIG.fixedSeamY),0,rail);
 const fixedUpper=box(parent,w,sampleBottom-CONTACT_RIG.fixedSeamY,.77,x,mid(CONTACT_RIG.fixedSeamY,sampleBottom),0,dark);
 const source=sample(parent,x,steel,sourceStrip,rail);
 const received=sample(parent,receiverCenter(gap),steel,receiverStrip,rail);
 const movingSupport=box(received.group,w,sampleBottom-benchTop,CONTACT_RIG.sledDepth,0,mid(benchTop,sampleBottom),0,rail);
 source.body.name='cold-source-body';received.body.name='cold-receiver-body';
 fixedLower.name='fixed-lower-support';fixedUpper.name='fixed-upper-support';movingSupport.name='moving-support';
 return {source:source.group,receiver:received.group,sourceBody:source.body,receiverBody:received.body,fixedLower,fixedUpper,movingSupport};
}

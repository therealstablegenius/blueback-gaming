// Original Blueback desk assembly. Dimensions are model units, not an engineering load rating.
import * as THREE from './three.module.js';
export function addDeskSupport(desk, original, keyboardDeck) {
  // The original console model supplies its tabletop and matching steel leg material.
  const top=original.children.find(o=>o.geometry?.parameters?.width===2.1&&o.geometry.parameters.height===.14&&o.geometry.parameters.depth===1.2);
  const leg=original.children.find(o=>o.geometry?.parameters?.width===.13&&o.geometry.parameters.height===1.1&&o.geometry.parameters.depth===.13);
  if(!top||!leg)throw Error('Original console support geometry missing');
  const tp=top.geometry.parameters, kp=keyboardDeck.geometry.parameters, lp=leg.geometry.parameters;
  const front=keyboardDeck.position.z-kp.depth/2, seam=top.position.z-tp.depth/2;
  const depth=seam-front, underside=top.position.y-tp.height/2;
  if(!(depth>0&&underside>0&&kp.width===tp.width))throw Error('Unexpected desk footprint');
  const group=new THREE.Group();group.name='keyboard-deck-support';desk.add(group);
  function box(name,w,h,d,x,y,z,material){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.name=name;mesh.position.set(x,y,z);group.add(mesh);return mesh;
  }
  box('matching-tabletop-extension',tp.width,tp.height,depth,top.position.x,top.position.y,(front+seam)/2,top.material);
  // Same leg section and lateral spacing as the original. End exactly at tabletop underside and floor.
  for(const sign of [-1,1])box('grounded-front-leg-'+sign,lp.width,underside,lp.depth,sign*Math.abs(leg.position.x),underside/2,front+.09,leg.material);
  return group;
}

/* Original Blueback scenery, not a surveyed pole or commercial product.
 * General dimensional reference: KCMO LED Roadway Luminaires, Type A (rev 2022-04-05).
 * 27.5 ft mounting height and 6 ft arm; original proportions and materials.
 * Existing stage coordinates, light budget, route and gameplay are independent. */
import * as T from './vendor/three.module.js';
export const LAMP = Object.freeze({height:8.382,reach:1.8288,baseRadius:.21,baseBottom:-.03,sourceOffset:.045});
const {height:H,reach:R,baseRadius:B,baseBottom:Y,sourceOffset:D}=LAMP;
export function lampTransform(p) {
  // Route heading uses +x toward the right of travel; point each fixture inward.
  const theta=-p.heading+(p.side===1?Math.PI:0);
  return new T.Matrix4().compose(new T.Vector3(p.x,0,p.z),
    new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),theta),new T.Vector3(1,1,1));
}
export function lampSource(p) {
  return new T.Vector3(R,H-D,0).applyMatrix4(lampTransform(p));
}
function append(out,geo,transform){
  const g=geo.index?geo.toNonIndexed():geo;
  g.applyMatrix4(transform);
  const p=g.getAttribute('position'),n=g.getAttribute('normal');
  for(let i=0;i<p.count;i++){out.position.push(p.getX(i),p.getY(i),p.getZ(i));out.normal.push(n.getX(i),n.getY(i),n.getZ(i))}
  if(g!==geo)g.dispose();geo.dispose();
}
function piece(out,g,x,y,z,sx=1,sy=1,sz=1){
  append(out,g,new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(),new T.Vector3(sx,sy,sz)));
}
function template(coarse){
  const metal={position:[],normal:[]},lens={position:[],normal:[]},s=coarse?8:12;
  const stemTop=H-.54,stemBottom=.17;
  piece(metal,new T.CylinderGeometry(.15,B,.20,s),0,Y+.1,0);
  piece(metal,new T.CylinderGeometry(.064,.105,stemTop-stemBottom,s),0,(stemTop+stemBottom)/2,0);
  // Smooth curved cantilever joins the stem and oval housing; no disconnected cap.
  const spine=new T.CubicBezierCurve3(new T.Vector3(0,stemTop-.045,0),
    new T.Vector3(0,H+.16,0),new T.Vector3(R*.43,H+.14,0),new T.Vector3(R-.22,H+.105,0));
  piece(metal,new T.TubeGeometry(spine,coarse?8:14,.048,coarse?6:8,false),0,0,0);
  piece(metal,new T.SphereGeometry(1,coarse?8:12,coarse?4:6),R,H+.12,0,.36,.13,.17);
  piece(lens,new T.SphereGeometry(1,coarse?8:12,coarse?4:6),R,H+.018,0,.285,.018,.125);
  return {metal,lens};
}
function batchGeometry(data,placements){
  const position=[],normal=[],v=new T.Vector3(),n=new T.Vector3();
  for(const p of placements){
    const matrix=lampTransform(p),nm=new T.Matrix3().getNormalMatrix(matrix);
    for(let i=0;i<data.position.length;i+=3){
      v.fromArray(data.position,i).applyMatrix4(matrix);n.fromArray(data.normal,i).applyMatrix3(nm).normalize();
      position.push(v.x,v.y,v.z);normal.push(n.x,n.y,n.z);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function buildWestportLamps(root,placements,light,coarse=false){
  if(!placements.length)return [];
  const data=template(coarse);
  // Two owned static batches; use existing scene teardown and standard PBR shader.
  const metal=new T.MeshStandardMaterial({color:0x676d68,metalness:.58,roughness:.62});
  const lens=new T.MeshBasicMaterial({color:0xe8d6a5});
  const batches=[new T.Mesh(batchGeometry(data.metal,placements),metal),new T.Mesh(batchGeometry(data.lens,placements),lens)];
  batches[0].name='westport-lamp-metal';batches[1].name='westport-lamp-lens';
  batches[0].castShadow=true;batches[0].receiveShadow=true;root.add(...batches);
  // Original 140 intensity and 6.2 m source: preserve approximate nadir intensity
  // under the inverse-square model, not a claim of measured lux or IES optics.
  for(const p of placements)if(p.lit){
    const q=lampSource(p);light(q.x,q.y,q.z,0xc5cfb9,140*(q.y/6.2)**2,19);
  }
  return batches;
}

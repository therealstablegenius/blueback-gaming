// Original locker framing, shared by both LODs. Work is confined to static
// inspection turns; no per-frame scan, asset mutation outside the preview,
// real-world dimensions or gameplay camera changes.
import * as T from '../casino-floor/three.module.js';

const FOV=40, FILL=.84;
const back=new T.Vector3(2.2,1.65,2.6).normalize();
const right=new T.Vector3(0,1,0).cross(back).normalize();
const up=back.clone().cross(right).normalize();

// Fit the actual visible vertices, not the sphere around the entire model.
// Taking the union of the two LOD poses keeps the camera fixed when quality
// changes. The projection inequalities also account for each vertex's depth.
export function frameDisplayModel(model,angle,aspect=320/190){
  if(!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid preview aspect');
  const ky=Math.tan(T.MathUtils.degToRad(FOV/2))*FILL,kx=ky*aspect;
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  let px=-Infinity,nx=-Infinity,py=-Infinity,ny=-Infinity;
  const v=new T.Vector3();
  for(const low of [false,true]){
    model.pose(angle,low);model.root.updateMatrixWorld(true);
    model.root.traverseVisible(node=>{
      const positions=node.isMesh&&node.geometry?.attributes?.position;
      if(!positions)return;
      for(let i=0;i<positions.count;i++){
        v.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);
        const x=v.dot(right),y=v.dot(up),z=v.dot(back);
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
        px=Math.max(px,z+x/kx);nx=Math.max(nx,z-x/kx);
        py=Math.max(py,z+y/ky);ny=Math.max(ny,z-y/ky);
      }
    });
  }
  if(!Number.isFinite(minX+minY+minZ+maxX+maxY+maxZ+px+nx+py+ny))throw Error('Invalid preview geometry');
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2,cz=(minZ+maxZ)/2;
  const extent=Math.max(maxX-minX,maxY-minY,maxZ-minZ,.01);
  const z=Math.max(px-cx/kx,nx+cx/kx,py-cy/ky,ny+cy/ky,maxZ+extent*.08);
  const near=Math.max(.0001,(z-maxZ)*.25),far=Math.max(near+.01,(z-minZ)*2);
  const camera=new T.PerspectiveCamera(FOV,aspect,near,far);
  camera.position.copy(right).multiplyScalar(cx).addScaledVector(up,cy).addScaledVector(back,z);
  const target=right.clone().multiplyScalar(cx).addScaledVector(up,cy).addScaledVector(back,cz);
  camera.lookAt(target);camera.updateMatrixWorld(true);
  return camera;
}

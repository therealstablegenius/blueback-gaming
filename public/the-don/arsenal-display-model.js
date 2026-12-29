// Shared preview adapter: the complete fleet uses its actual operation mesh,
// not a second catalog-specific silhouette. Only the selected asset is built.
import {itemFor} from './arsenal.js';
import {FLEET} from './mobility-core.js';
import {createVehicleLOD,setVehicleLOD,animateVehicleLOD} from './mobility-render.js';
import {createAssetModel,animateAsset,setAssetLOD,modelTriangleBudget} from './arsenal-models.js';

// Inspection models exclusively own their procedural geometry and materials.
// Snapshot both LODs (including invisible or unused registry materials), then
// try every distinct resource even if Three/driver disposal listeners throw.
// Report the first fault to the preview so it abandons the affected renderer.
function disposePreview(root,extraMaterials=[]){
 const geometry=new Set(),materials=new Set(extraMaterials),instances=new Set();
 root.traverse(node=>{
  if(node.isInstancedMesh)instances.add(node);
  if(node.geometry)geometry.add(node.geometry);
  if(node.material)for(const material of [].concat(node.material))materials.add(material);
 });
 let failed=false,firstError;
 const attempt=fn=>{try{fn()}catch(error){if(!failed){failed=true;firstError=error}}};
 attempt(()=>root.removeFromParent());
 for(const instance of instances)attempt(()=>instance.dispose());
 for(const g of geometry)attempt(()=>g.dispose());
 for(const m of materials)attempt(()=>m.dispose());
 // A child removal event may throw too. Detach the other tier regardless.
 for(const child of [...root.children])attempt(()=>root.remove(child));
 if(failed)throw firstError;
}
export function createDisplayModel(id){
 const item=itemFor(id);if(!item)return null;
 if(item.ready==='vehicle'){
  const craft=FLEET.find(c=>c.id===id);if(!craft)return null;
  const root=createVehicleLOD(craft);
  let disposed=false;
  return {id,root,budget:low=>root.userData.budgets[low?'reduced':'detailed'],
   pose:(angle,low)=>{root.rotation.y=angle;animateVehicleLOD(root,angle,angle);setVehicleLOD(root,low?'reduced':'detailed',0)},
   dispose:()=>{if(!disposed){disposed=true;disposePreview(root)}}};
 }
 const root=createAssetModel(id);if(!root)return null;
 const budget=modelTriangleBudget(root);let disposed=false;
 return {id,root,budget:low=>budget[low?'far':'near'],
  pose:(angle,low)=>{root.rotation.y=angle;animateAsset(root,angle);setAssetLOD(root,low)},
  dispose:()=>{if(!disposed){disposed=true;disposePreview(root,Object.values(root.userData.materials))}}};
}

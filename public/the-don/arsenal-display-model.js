// Shared preview adapter: the complete fleet uses its actual operation mesh,
// not a second catalog-specific silhouette. Only the selected asset is built.
import {itemFor} from './arsenal.js';
import {FLEET} from './mobility-core.js';
import {createVehicleLOD,setVehicleLOD,animateVehicleLOD} from './mobility-render.js';
import {createAssetModel,disposeAsset,animateAsset,setAssetLOD,modelTriangleBudget} from './arsenal-models.js';

function disposeVehicle(root){
 const geometry=new Set(),materials=new Set();
 root.traverse(node=>{
  if(node.geometry)geometry.add(node.geometry);
  if(node.material)for(const material of [].concat(node.material))materials.add(material);
 });
 root.removeFromParent();
 for(const g of geometry)g.dispose();
 for(const m of materials)m.dispose();
 root.clear();
}
export function createDisplayModel(id){
 const item=itemFor(id);if(!item)return null;
 if(item.ready==='vehicle'){
  const craft=FLEET.find(c=>c.id===id);if(!craft)return null;
  const root=createVehicleLOD(craft);
  let disposed=false;
  return {id,root,budget:low=>root.userData.budgets[low?'reduced':'detailed'],
   pose:(angle,low)=>{root.rotation.y=angle;animateVehicleLOD(root,angle,angle);setVehicleLOD(root,low?'reduced':'detailed',0)},
   dispose:()=>{if(!disposed){disposed=true;disposeVehicle(root)}}};
 }
 const root=createAssetModel(id);if(!root)return null;
 const budget=modelTriangleBudget(root);let disposed=false;
 return {id,root,budget:low=>budget[low?'far':'near'],
  pose:(angle,low)=>{root.rotation.y=angle;animateAsset(root,angle);setAssetLOD(root,low)},
  dispose:()=>{if(!disposed){disposed=true;disposeAsset(root)}}};
}

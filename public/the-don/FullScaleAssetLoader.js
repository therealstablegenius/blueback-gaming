// Optional lazy-loaded GLB pipeline: pinned, same-origin decoder WASM, no CDN or remote avatar.
// Loading never changes checkpoint physics and does not happen during standard procedural play.
import * as T from '../casino-floor/three.module.js';
import {measureObject} from './PlayerScaleManager.js';
export function normalizeMetricAsset(root,{axis='y',targetMeters=1.82,groundToZero=true}={}){
 if(!root?.isObject3D||!['x','y','z'].includes(axis)||!Number.isFinite(targetMeters)||targetMeters<=0)throw new TypeError('Expected a scene, metric axis and positive finite target');
 const {size}=measureObject(root),span=size[axis];
 if(!Number.isFinite(span)||span<=.0001)throw new RangeError('Asset has no measurable span on '+axis);
 root.scale.multiplyScalar(targetMeters/span);
 if(groundToZero){const {box}=measureObject(root),delta=new T.Vector3(0,-box.min.y,0);
  if(root.parent){const origin=root.parent.worldToLocal(new T.Vector3());root.parent.worldToLocal(delta);delta.sub(origin)}
  root.position.add(delta);
 }
 root.updateWorldMatrix(true,true);root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 return root;
}
export function createFullScaleAssetLoader(renderer,{allowExternal=false}={}){
 let setup=null,disposed=false,draco=null,ktx=null;
 const base=new URL('./asset-loaders/',import.meta.url);
 async function initialize(){
  if(disposed)throw Error('Asset loader disposed');
  if(!setup)setup=(async()=>{
   const {GLTFLoader,DRACOLoader,KTX2Loader}=await import('./asset-loaders/loaders.js');
   if(disposed)throw Error('Asset loader disposed');
   const loader=new GLTFLoader();
   draco=new DRACOLoader().setDecoderPath(new URL('draco/',base).href).setWorkerLimit(2);loader.setDRACOLoader(draco);
   if(renderer){ktx=new KTX2Loader().setTranscoderPath(new URL('basis/',base).href).setWorkerLimit(2).detectSupport(renderer);loader.setKTX2Loader(ktx)}
   return loader;
  })();
  return setup;
 }
 async function loadMetricAsset(url,options={}){
  const resolved=new URL(url,import.meta.url);
  if(!allowExternal&&resolved.origin!==new URL(import.meta.url).origin&&!['blob:','data:'].includes(resolved.protocol))throw Error('Use an approved same-origin GLB asset');
  const loader=await initialize(),gltf=await loader.loadAsync(resolved.href);
  if(disposed)throw Error('Asset loader disposed');
  const scene=normalizeMetricAsset(gltf.scene,options);
  return {scene,animations:gltf.animations,dimensions:measureObject(scene).size};
 }
 return {loadMetricAsset,initialize,dispose(){disposed=true;draco?.dispose();ktx?.dispose()}};
}

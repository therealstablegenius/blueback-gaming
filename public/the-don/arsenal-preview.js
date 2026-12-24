// Lazy, static asset turntable. It does not start another animation loop.
import * as T from '../casino-floor/three.module.js';
import {itemFor} from './arsenal.js';
import {createAssetModel,disposeAsset,animateAsset,setAssetLOD,modelTriangleBudget} from './arsenal-models.js';
export function createAssetPreview({panel,host,title,turn,quality,stats,close}){
  let renderer=null,scene=null,camera=null,model=null,angle=0,low=false;
  function render(){
    if(!model||!renderer)return;
    model.rotation.y=angle;animateAsset(model,angle);
    setAssetLOD(model,low);
    renderer.render(scene,camera);
    const b=modelTriangleBudget(model)[low?'far':'near'];
    stats.textContent=(low?'Reduced':'Detailed')+' · '+b.triangles+' model triangles · '+renderer.info.render.calls+' rendered draws';
    panel.dataset.modelId=model.userData.id;panel.dataset.triangles=String(renderer.info.render.triangles);
    panel.dataset.draws=String(renderer.info.render.calls);panel.dataset.lod=low?'low':'high';
    quality.textContent=low?'Detailed model':'Reduced model';
  }
  function release(){
    disposeAsset(model);model=null;
    if(renderer){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();renderer=null;}
    scene=null;camera=null;panel.hidden=true;delete panel.dataset.modelId;
  }
  function show(id){
    release();
    try{
      model=createAssetModel(id);if(!model)return;
      renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
      renderer.setPixelRatio(1);renderer.setSize(320,190,false);renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4;
      renderer.domElement.setAttribute('aria-label','3D equipment model');
      scene=new T.Scene();scene.background=new T.Color(0x263637);
      const hemi=new T.HemisphereLight(0xdce8e8,0x7d7157,2.8);
      const sun=new T.DirectionalLight(0xffefd6,3.9);sun.position.set(6,9,7);
      const rim=new T.DirectionalLight(0x79d3ec,2.5);rim.position.set(-4,2,-5);
      scene.add(hemi,sun,rim,model);
      const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),radius=Math.max(.5,bounds.getBoundingSphere(new T.Sphere()).radius);
      camera=new T.PerspectiveCamera(40,320/190,.01,Math.max(100,radius*20));
      camera.position.copy(center).add(new T.Vector3(2.2,1.65,2.6).normalize().multiplyScalar(radius*3.5));camera.lookAt(center);
      angle=0;low=false;title.textContent=itemFor(id).name;host.append(renderer.domElement);panel.hidden=false;render();
      panel.scrollIntoView({block:'nearest'});
    }catch(e){release();title.textContent='Model preview unavailable';stats.textContent='3D preview could not initialize on this device.';panel.hidden=false;}
  }
  turn.addEventListener('click',()=>{angle+=Math.PI/4;render()});
  quality.addEventListener('click',()=>{low=!low;render()});
  close.addEventListener('click',release);
  return {show,close:release};
}

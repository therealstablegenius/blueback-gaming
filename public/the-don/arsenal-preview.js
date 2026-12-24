// Lazy, static asset turntable. Only one context and one asset are retained
// during an inspection session; this never starts another animation loop.
import * as T from '../casino-floor/three.module.js';
import {itemFor} from './arsenal.js';
import {createDisplayModel} from './arsenal-display-model.js';

const defaultRenderer=()=>new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
export function createAssetPreview({panel,host,title,turn,quality,stats,close},{rendererFactory=defaultRenderer}={}){
  let renderer=null,scene=null,camera=null,model=null,angle=0,low=false,lost=false;
  const controls=enabled=>{turn.disabled=!enabled;quality.disabled=!enabled};
  const clearMetrics=()=>{for(const key of ['modelId','triangles','draws','lod','previewState'])delete panel.dataset[key]};
  stats.setAttribute('aria-live','polite');
  controls(false);
  function releaseModel(){
    model?.dispose();model=null;scene=null;camera=null;
  }
  function release(){
    releaseModel();
    if(renderer){
      const canvas=renderer.domElement;
      canvas.removeEventListener('webglcontextlost',contextLost);
      canvas.removeEventListener('webglcontextrestored',contextRestored);
      renderer.dispose();renderer.forceContextLoss();canvas.remove();renderer=null;
    }
    lost=false;controls(false);clearMetrics();panel.hidden=true;
  }
  function unavailable(){
    release();
    title.textContent='Model preview unavailable';
    stats.textContent='3D preview could not render on this device. Close and select a model to retry.';
    panel.dataset.previewState='unavailable';panel.hidden=false;
  }
  function contextLost(event){
    event?.preventDefault();
    if(!renderer||!model)return;
    lost=true;controls(false);clearMetrics();
    panel.dataset.previewState='context-lost';
    stats.textContent='Graphics context interrupted. Waiting for recovery. You can close and reopen the preview.';
  }
  function contextRestored(){
    if(!renderer||!model||!lost)return;
    lost=false;render();
  }
  function render(){
    if(!model||!renderer||lost)return;
    try{
      if(renderer.getContext().isContextLost()){contextLost();return;}
      model.pose(angle,low);
      renderer.render(scene,camera);
      if(renderer.getContext().isContextLost()){contextLost();return;}
      const b=model.budget(low);
      stats.textContent=(low?'Reduced':'Detailed')+' · '+b.triangles+' model triangles · '+renderer.info.render.calls+' rendered draws';
      panel.dataset.modelId=model.id;panel.dataset.triangles=String(renderer.info.render.triangles);
      panel.dataset.draws=String(renderer.info.render.calls);panel.dataset.lod=low?'low':'high';panel.dataset.previewState='ready';
      quality.textContent=low?'Detailed model':'Reduced model';
      controls(true);
    }catch(e){unavailable();}
  }
  function initRenderer(){
    renderer=rendererFactory();
    renderer.setPixelRatio(1);renderer.setSize(320,190,false);renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4;
    const canvas=renderer.domElement;
    canvas.setAttribute('aria-label','3D equipment model');
    // Three.js registers its own handlers during construction. Restore our
    // static draw only after the renderer has re-created its internal state.
    canvas.addEventListener('webglcontextlost',contextLost);
    canvas.addEventListener('webglcontextrestored',contextRestored);
    host.append(canvas);
  }
  function show(id){
    releaseModel();clearMetrics();controls(false);
    try{
      model=createDisplayModel(id);if(!model){release();return;}
      if(!renderer)initRenderer();
      scene=new T.Scene();scene.background=new T.Color(0x263637);
      const hemi=new T.HemisphereLight(0xdce8e8,0x7d7157,2.8);
      const sun=new T.DirectionalLight(0xffefd6,3.9);sun.position.set(6,9,7);
      const rim=new T.DirectionalLight(0x79d3ec,2.5);rim.position.set(-4,2,-5);
      scene.add(hemi,sun,rim,model.root);
      const bounds=new T.Box3().setFromObject(model.root),center=bounds.getCenter(new T.Vector3()),radius=Math.max(.5,bounds.getBoundingSphere(new T.Sphere()).radius);
      camera=new T.PerspectiveCamera(40,320/190,.01,Math.max(100,radius*20));
      camera.position.copy(center).add(new T.Vector3(2.2,1.65,2.6).normalize().multiplyScalar(radius*3.5));camera.lookAt(center);
      angle=0;low=false;quality.textContent='Reduced model';title.textContent=itemFor(id).name;panel.hidden=false;
      if(lost)contextLost();else render();
      panel.scrollIntoView({block:'nearest'});
    }catch(e){unavailable();}
  }
  turn.addEventListener('click',()=>{if(!model||lost)return;angle=(angle+Math.PI/4)%(Math.PI*2);render()});
  quality.addEventListener('click',()=>{if(!model||lost)return;low=!low;render()});
  close.addEventListener('click',release);
  return {show,close:release};
}

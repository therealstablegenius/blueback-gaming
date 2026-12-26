import * as THREE from './three.module.js';
import {ObservedAirBuffer} from './kmkc-air-core.js';
// Model hook: supply an original/licensed, wheel-aligned THREE.Object3D per aircraft kind.
// Returned object owns its resources; custom assets may supply a dispose callback.
function generic(){
  const group=new THREE.Group(), geometries=[], material=new THREE.MeshStandardMaterial({color:0xe0e8ee,metalness:.25,roughness:.45});
  const mesh=(g,x,y,z)=>{geometries.push(g);const m=new THREE.Mesh(g,material);m.position.set(x,y,z);group.add(m);return m;};
  const fuselage=new THREE.SphereGeometry(1,12,8);fuselage.scale(.8,.85,5.6);mesh(fuselage,0,.85,0);
  mesh(new THREE.BoxGeometry(12,.16,2.2),0,.8,0);mesh(new THREE.BoxGeometry(4,.15,1.3),0,1,4);
  mesh(new THREE.BoxGeometry(.18,1.6,1.6),0,1.8,4);
  return {object:group,dispose:()=>{geometries.forEach(g=>g.dispose());material.dispose();}};
}
export class ObservedAirView{
  constructor(scene,geo,base,{low=false,makeModel=generic,onStatus=()=>{},fetcher=fetch}={}){
    this.group=new THREE.Group();this.group.name='Observed civil aircraft (entertainment only)';scene.add(this.group);this.group.visible=false;
    this.geo=geo;this.base=base;this.limit=low?12:48;this.makeModel=makeModel;this.onStatus=onStatus;this.fetcher=fetcher;
    this.buffer=new ObservedAirBuffer();this.models=new Map();this.enabled=false;this.next=0;this.generation=0;this.loading=false;this.lastStatus='';
  }
  setEnabled(on){
    if(this.enabled===!!on)return;
    this.enabled=!!on;this.generation++;this.loading=false;this.next=0;this.buffer.reset();this.clear();this.group.visible=false;
    this.report(this.enabled?'Connecting to observed traffic…':'Observed traffic off');
  }
  report(text){if(text!==this.lastStatus){this.lastStatus=text;this.onStatus(text);}}
  clear(){for(const id of this.models.keys())this.remove(id);}
  remove(id){const m=this.models.get(id);if(!m)return;this.group.remove(m.object);m.dispose?.();this.models.delete(id);}
  async poll(){
    const generation=this.generation;this.loading=true;this.next=Date.now()+10000;
    try{
      const res=await this.fetcher('/api/kmkc-air',{cache:'no-store',signal:AbortSignal.timeout(7000)});
      if(!res.ok)throw Error('feed');const frame=await res.json();
      if(generation===this.generation&&this.enabled)this.buffer.ingest(frame,Date.now());
    }catch{if(generation===this.generation)this.buffer.ingest(null,Date.now());}
    finally{if(generation===this.generation)this.loading=false;}
  }
  update(visible,now=Date.now()){
    this.group.visible=this.enabled&&visible;
    if(!this.enabled||!visible)return;
    if(!this.loading&&now>=this.next)this.poll();
    const points=this.buffer.positions(now).slice(0,this.limit), seen=new Set();
    for(const p of points){
      seen.add(p.id);
      let m=this.models.get(p.id);
      if(!m){m=this.makeModel(p.kind);this.models.set(p.id,m);this.group.add(m.object);}
      const {x,z}=this.geo.toMeters(p.lat,p.lon);
      m.speed=p.speed_mps;m.object.position.set(x,p.alt_msl_m-this.base,z);m.object.rotation.y=-p.heading_deg*Math.PI/180;
    }
    for(const id of this.models.keys())if(!seen.has(id))this.remove(id);
    const state=this.buffer.state;
    const label=this.loading&&state==='NOT_CONFIGURED'?'Connecting…':state==='AVAILABLE'?('Observed aircraft · '+points.length+' shown · 10s interpolation buffer'):state==='NOT_CONFIGURED'?'Feed not configured':state==='STALE'?'Observed feed stale':'Observed feed unavailable';
    this.report(label+(this.buffer.attribution?' · '+this.buffer.attribution:''));
  }
}

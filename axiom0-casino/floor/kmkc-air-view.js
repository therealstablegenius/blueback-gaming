import * as THREE from './three.module.js';
import {ObservedAirBuffer,sampleLanding,DEMO_CYCLE} from './kmkc-air-core.js';
import {RUNWAYS,KMKC} from './kmkc-airport.js';
// Model hook: supply an original/licensed, wheel-aligned THREE.Object3D per aircraft kind.
// Returned object owns its resources; custom assets may supply a dispose callback.
// Original approximate type-specific silhouettes; no real livery or unique tail identity.
const SPECS=Object.freeze({C172:[8.3,11,1.1,'prop'],C182:[8.8,11,1.2,'prop'],PA28:[7.3,10.7,1.1,'prop'],BE36:[8.4,10.2,1.2,'prop'],BE58:[9.1,11.5,1.2,'twin'],PA34:[8.7,11.8,1.2,'twin'],BE20:[13.3,16.6,1.5,'twin'],B350:[14.2,17.7,1.5,'twin'],C208:[12.7,15.9,1.5,'prop'],PC12:[14.4,16.3,1.5,'prop'],C510:[12.4,13.2,1.4,'jet'],C525:[13,14.3,1.4,'jet'],C56X:[16,17,1.7,'jet'],C680:[19.4,21.5,1.8,'jet'],LJ45:[17.7,14.6,1.5,'jet'],CL60:[20.9,19.6,2,'jet'],GLF5:[29,28.5,2.3,'jet'],GLEX:[30,28.7,2.4,'jet'],A320:[37.6,34.1,3.8,'airliner'],B738:[39.5,35.8,3.8,'airliner'],E75L:[31.7,26,3,'airliner'],R44:[9,10,1.2,'heli'],B407:[12,10.7,1.5,'heli'],EC35:[12,10.2,1.7,'heli'],LIGHT_PROP:[8.5,11,1.1,'prop'],BUSINESS_JET:[15,14,1.6,'jet'],HELICOPTER:[10,10,1.4,'heli'],GENERIC:[10,12,1.3,'prop']});
export function makeAircraft(kind,assetId){
  const spec=Object.hasOwn(SPECS,assetId)?SPECS[assetId]:SPECS[kind==='jet'?'BUSINESS_JET':kind==='helicopter'?'HELICOPTER':'GENERIC'];
  const [len,span,wide,style]=spec,group=new THREE.Group(),geometries=[],materials=[];
  const paint=(color,metalness=.18,roughness=.5)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});materials.push(m);return m;};
  const hull=paint(0xe4edf6),trim=paint(0x446b83),glass=paint(0x233b50,.2,.16),rubber=paint(0x20252c,.05,.9);
  const m=(g,x,y,z,mat=hull)=>{geometries.push(g);const obj=new THREE.Mesh(g,mat);obj.position.set(x,y,z);group.add(obj);return obj;};
  const oval=(x,y,z)=>{const g=new THREE.SphereGeometry(1,14,8);g.scale(x,y,z);return g;};
  const box=(w,h,d,x,y,z,mat=hull)=>m(new THREE.BoxGeometry(w,h,d),x,y,z,mat);
  const gear=Math.max(.45,wide*.45),bodyY=gear+wide*.45;
  if(style==='heli'){
    m(oval(wide*.64,wide*.68,len*.25),0,bodyY,-len*.09);m(oval(wide*.55,wide*.45,len*.13),0,bodyY+wide*.25,-len*.26,glass);
    box(wide*.32,wide*.35,len*.45,0,bodyY,len*.20,trim);box(.12,wide,len*.12,0,bodyY+wide*.35,len*.42,trim);
    box(span,.10,.24,0,bodyY+wide*.9,0,trim);box(.24,.10,span*.75,0,bodyY+wide*.9,0,trim);
    for(const side of [-1,1])box(.11,.12,len*.42,side*wide*.6,.06,0,rubber);
  } else {
    m(oval(wide*.5,wide*.53,len*.5),0,bodyY,0);
    m(oval(wide*.43,wide*.27,len*.10),0,bodyY+wide*.38,-len*.22,glass);
    const wingY=style==='prop'&&['C172','C182','C208','LIGHT_PROP','GENERIC'].includes(assetId)?bodyY+wide*.42:bodyY-wide*.16;
    for(const side of [-1,1]){
      const wing=box(span*.48,.16,len*.18,side*span*.24,wingY,len*.01,trim);wing.rotation.y=side*(style==='jet'||style==='airliner'?.18:.035);
      box(span*.19,.12,len*.10,side*span*.10,bodyY+wide*.2,len*.37,trim);
      if(style==='twin'||style==='airliner'||style==='jet'){
        const ex=side*(style==='jet'?wide*.81:span*.20),ez=style==='jet'?len*.28:0;
        m(oval(wide*.26,wide*.26,len*.095),ex,bodyY,ez,hull);
        if(style==='twin')box(wide*1.3,.09,.08,ex,bodyY,ez-len*.10,trim);
      }
      const wheel=m(new THREE.CylinderGeometry(gear*.40,gear*.40,.18,10),side*wide*.52,gear*.40,len*.10,rubber);wheel.rotation.z=Math.PI/2;
    }
    if(style==='prop')box(wide*1.5,.09,.085,0,bodyY,-len*.50,trim);
    box(.12,wide*1.25,len*.13,0,bodyY+wide*.60,len*.38,trim);
    const nose=m(new THREE.CylinderGeometry(gear*.34,gear*.34,.14,10),0,gear*.34,-len*.30,rubber);nose.rotation.z=Math.PI/2;
    for(const [side,color] of [[-1,0xff443c],[1,0x45e49b]]){
      const lamp=new THREE.MeshBasicMaterial({color});materials.push(lamp);m(oval(.14,.10,.16),side*span*.49,wingY,len*.01,lamp);
    }
  }
  group.userData.assetId=assetId||'GENERIC';
  return {object:group,dispose:()=>{geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
export class LandingDemoView{
  constructor(scene,geo,base,{onPhase=()=>{}}={}){
    this.group=new THREE.Group();this.group.visible=false;this.group.name='SIM — fictional airport landing';scene.add(this.group);
    const r=RUNWAYS[0],a=geo.toMeters(r.a.lat,r.a.lon),b=geo.toMeters(r.b.lat,r.b.lon);
    this.runway={a:{...a,y:r.a.altM-base+.30},b:{...b,y:r.b.altM-base+.30}};
    this.anchor=geo.toMeters(KMKC.lat,KMKC.lon);this.enabled=false;this.time=0;this.phase='';this.onPhase=onPhase;
    this.models=new Map();this.model=null;
  }
  setEnabled(on){
    if(!!on===this.enabled)return;this.enabled=!!on;this.time=0;this.phase='';this.group.visible=false;
    if(this.enabled){this.model=makeAircraft('jet','C525');this.group.add(this.model.object);this.models.set('sim_demo',this.model);}
    else if(this.model){this.group.remove(this.model.object);this.model.dispose();this.model=null;this.models.clear();}
  }
  update(dt,visible,camera){
    const near=!!camera&&Math.hypot(camera.position.x-this.anchor.x,camera.position.z-this.anchor.z)<2200;
    this.group.visible=this.enabled&&visible&&near;
    if(!this.group.visible||!this.model)return;
    // Restart at the beginning when the player first comes near the airport.
    const p=sampleLanding(this.runway,this.time);this.time=(this.time+Math.max(0,Math.min(dt,.15)))%DEMO_CYCLE;
    this.model.object.visible=p.visible;this.model.speed=p.speed;this.model.object.position.set(p.x,p.y,p.z);this.model.object.rotation.set(p.pitch,-p.heading,0,'YXZ');
    if(p.phase!==this.phase){this.phase=p.phase;this.onPhase(p.phase);}
  }
}
export class ObservedAirView{
  constructor(scene,geo,base,{low=false,makeModel=makeAircraft,onStatus=()=>{},fetcher=fetch}={}){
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
      if(m&&m.assetId!==p.asset_id){this.remove(p.id);m=null;}
      if(!m){m=this.makeModel(p.kind,p.asset_id);m.assetId=p.asset_id;this.models.set(p.id,m);this.group.add(m.object);}
      const {x,z}=this.geo.toMeters(p.lat,p.lon);
      m.speed=p.speed_mps;m.object.position.set(x,p.alt_msl_m-this.base,z);m.object.rotation.y=-p.heading_deg*Math.PI/180;
    }
    for(const id of this.models.keys())if(!seen.has(id))this.remove(id);
    const state=this.buffer.state;
    const label=this.loading&&state==='NOT_CONFIGURED'?'Connecting…':state==='AVAILABLE'?('Observed aircraft · '+points.length+' shown · '+points.filter(p=>p.airport_relation==='INBOUND').length+' inbound · '+points.filter(p=>p.asset_match==='TAIL_REGISTRY').length+' registry-matched · 10s buffer'):state==='NOT_CONFIGURED'?'Feed not configured':state==='STALE'?'Observed feed stale':'Observed feed unavailable';
    this.report(label+(this.buffer.attribution?' · '+this.buffer.attribution:''));
  }
}

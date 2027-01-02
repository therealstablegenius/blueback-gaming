import * as THREE from './three.module.js';
// Use observed locations, not inferred ETAs. Until track shape/pose interpolation is verified,
// hold the last measured GPS point rather than invent intermediate positions across curves.
function model(){
 const object=new THREE.Group(), geos=[], mats=[];
 const add=(w,h,l,x,y,z,color)=>{const g=new THREE.BoxGeometry(w,h,l),m=new THREE.MeshStandardMaterial({color,roughness:.65});geos.push(g);mats.push(m);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);object.add(mesh);};
 for(const z of [-7,7]){add(2.65,3,13.5,0,1.8,z,0x2462a3);add(2.72,1.25,11.8,0,2.35,z,0x273445);add(2.5,.18,13.4,0,3.32,z,0xe8ebed);}
 add(2.6,2.8,1.1,0,1.75,0,0x464646);
 return {object,dispose:()=>{geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}};
}
export class KCRailView{
 constructor(scene,geo,ground,{low=false,makeModel=model,onStatus=()=>{},fetcher=fetch}={}){
  this.geo=geo;this.ground=ground;this.limit=low?12:64;this.makeModel=makeModel;this.onStatus=onStatus;this.fetcher=fetcher;
  this.group=new THREE.Group();this.group.name='KC Streetcar public observation';scene.add(this.group);this.group.visible=false;
  this.enabled=false;this.tracks=[];this.models=new Map();this.state='NOT_CONFIGURED';this.source='NONE';this.attribution='';this.next=0;this.generation=0;this.loading=false;this.last='';
 }
 setEnabled(on){if(this.enabled===!!on)return;this.enabled=!!on;this.generation++;this.loading=false;this.next=0;this.tracks=[];this.source='NONE';this.state='NOT_CONFIGURED';this.attribution='';this.clear();this.group.visible=false;this.report(on?'Connecting to rail…':'Rail off');}
 report(t){if(t!==this.last){this.last=t;this.onStatus(t);}}
 remove(id){const m=this.models.get(id);if(!m)return;this.group.remove(m.object);m.dispose?.();this.models.delete(id);}
 clear(){for(const id of this.models.keys())this.remove(id);}
 async poll(){const g=this.generation;this.loading=true;this.next=Date.now()+10000;
  try{const r=await this.fetcher('/api/kc-rail',{cache:'no-store',signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error();const f=await r.json();
   if(g!==this.generation)return;this.state=f.state;this.source=f.source;this.attribution=f.attribution||'';
   this.tracks=f.state==='AVAILABLE'&&['LIVE','GTFS_SIM'].includes(f.source)&&Array.isArray(f.tracks)?f.tracks.filter(p=>p.source===f.source):[];
  }catch{if(g===this.generation){this.tracks=[];this.state='UNAVAILABLE';}}
  finally{if(g===this.generation)this.loading=false;}
 }
 update(now=Date.now()){
  this.group.visible=this.enabled;if(!this.enabled)return;if(!this.loading&&now>=this.next)this.poll();
  // Evict time-invalid samples instead of only hiding them: clock catch-up
  // must not revive a discarded observation before a new eligible response.
  const hadTracks=this.tracks.length>0;
  for(let i=this.tracks.length-1;i>=0;i--){
   const ts=this.tracks[i].ts_ms;
   if(!Number.isFinite(ts)||now-ts>30000||ts>now+2000)this.tracks.splice(i,1);
  }
  if(this.state==='AVAILABLE'&&hadTracks&&!this.tracks.length)this.state='STALE';
  const seen=new Set();for(const t of this.tracks.slice(0,this.limit)){
   if(![t.lat,t.lon,t.ts_ms,t.heading_deg].every(Number.isFinite)||now-t.ts_ms>30000||t.ts_ms>now+2000)continue;
   const {x,z}=this.geo.toMeters(t.lat,t.lon),y=this.ground(x,z);if(!Number.isFinite(y))continue;
   seen.add(t.id);let m=this.models.get(t.id);if(!m){m=this.makeModel(t.kind);this.models.set(t.id,m);this.group.add(m.object);}
   m.speed=t.speed_mps??0;m.object.position.set(x,y+.05,z);m.object.rotation.y=-t.heading_deg*Math.PI/180;
  }for(const id of this.models.keys())if(!seen.has(id))this.remove(id);
  const label=this.loading&&this.state==='NOT_CONFIGURED'?'Connecting…':this.state==='AVAILABLE'?(this.source==='LIVE'?'Observed rail GPS':'Schedule estimates')+' · '+seen.size+' shown':this.state==='NOT_CONFIGURED'?'Rail feed not configured':this.state==='STALE'?'Rail feed stale':'Rail unavailable';
  this.report(label+(this.attribution?' · '+this.attribution:''));
 }
}

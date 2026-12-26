import * as T from './three.module.js';
import {EntityInterpolator} from './interpolator.js';
import {GLTFLoader} from './GLTFLoader.js';
const status=document.querySelector('output'), scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,10,35000);
const render=new T.WebGLRenderer({antialias:true});
document.body.append(render.domElement);
scene.background=new T.Color(0x081a2a);
camera.position.set(0,6200,4800);camera.lookAt(0,250,0);
function resize(){render.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
window.onresize=resize;resize();
scene.add(new T.HemisphereLight(0xffffff,0x7799bb,2.3));
const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(2,5,3);scene.add(sun);
const loader=new GLTFLoader();
for(const file of ['MCI-terrain-lod1','MCI-runway-01L-19R','MCI-runway-01R-19L','MCI-runway-09-27']){
 const model=(await loader.loadAsync('./'+file+'.glb')).scene;
 if(file.includes('runway'))model.traverse(n=>{if(n.isMesh){n.material=new T.MeshBasicMaterial({color:0xffd083,depthTest:false,side:T.DoubleSide});n.renderOrder=1}});
 scene.add(model)
}
const pool=new T.InstancedMesh(new T.ConeGeometry(65,190,8).rotateX(-Math.PI/2),new T.MeshBasicMaterial({depthTest:false}),5000);
pool.frustumCulled=false;pool.renderOrder=2;pool.count=0;scene.add(pool);
const marker=new T.Object3D(),color=new T.Color();
let interp=new EntityInterpolator(),last=null,etag='',socket,live=false;
function ecef(lon,lat,h){
 const L=lon*Math.PI/180,P=lat*Math.PI/180,e=0.00669437999014,n=6378137/Math.sqrt(1-e*Math.sin(P)**2);
 return new T.Vector3((n+h)*Math.cos(P)*Math.cos(L),(n+h)*Math.cos(P)*Math.sin(L),(n*(1-e)+h)*Math.sin(P))
}
const lon=-94.71390583,lat=39.29760361,L=lon*Math.PI/180,P=lat*Math.PI/180;
const base=ecef(lon,lat,-32.4635009765625),east=new T.Vector3(-Math.sin(L),Math.cos(L),0),up=new T.Vector3(Math.cos(P)*Math.cos(L),Math.cos(P)*Math.sin(L),Math.sin(P)),north=up.clone().cross(east);
function apply(row){
 if(row.state==='expired'){interp.remove(row.id);return}
 if(row.alt_datum!=='ellipsoid'||h3.latLngToCell(row.lat,row.lon,h3.getResolution(row.h3))!==row.h3)return;
 interp.upsert({id:row.id,lat:row.lat,lon:row.lon,altM:row.alt_m,hdgDeg:row.hdg_deg,tsMs:row.ts_ms,meta:{state:row.state}})
}
async function connect(){
 try{
 const cells=h3.gridDisk(h3.latLngToCell(lat,lon,6),3).join(',');
 const r=await fetch('/world/snapshot?min_lon=-94.753&min_lat=39.268&max_lon=-94.675&max_lat=39.327&layers=telemetry&h3_cells='+cells,{headers:etag?{'If-None-Match':etag}:{},cache:'no-store'});
 if(r.status!==304){
  if(!r.ok)throw Error();
  const snap=await r.json();if(snap.truncated)throw Error();
  last=snap;etag=r.headers.get('etag');interp=new EntityInterpolator();snap.entities.forEach(apply)
 }else{
  last.max_seq=Number(r.headers.get('X-World-Seq'));last.cursor_ts=r.headers.get('X-World-Time');
  interp=new EntityInterpolator();last.entities.forEach(apply)
 }
 socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws/world');
 socket.onopen=()=>socket.send(JSON.stringify({...last.scope,type:'subscribe',max_seq:last.max_seq,since_ts:last.cursor_ts}));
 socket.onmessage=e=>{
  const b=JSON.parse(e.data);
  if(b.type==='resnapshot'){etag='';socket.close();return}
  if(b.type==='subscribed'){live=true;return}
  b.tombstones.forEach(id=>interp.remove(id));b.upserts.forEach(apply)
 };
 socket.onclose=()=>{live=false;setTimeout(connect,2000)}
 }catch{live=false;setTimeout(connect,3000)}
}
connect();
render.setAnimationLoop(()=>{
 const rows=interp.sampleAt(Date.now()-350);let i=0,stale=0;
 for(const r of rows){
  if(i>=pool.instanceMatrix.count)break;
  const d=ecef(r.lon,r.lat,r.altM).sub(base);
  marker.position.set(d.dot(east),d.dot(up),-d.dot(north));marker.rotation.y=-r.hdgDeg*Math.PI/180;
  marker.updateMatrix();pool.setMatrixAt(i,marker.matrix);
  if(r.state==='stale')stale++;
  pool.setColorAt(i++,color.set(r.state==='stale'?0xe98c55:0x5de8fb))
 }
 pool.count=i;pool.instanceMatrix.needsUpdate=true;if(pool.instanceColor)pool.instanceColor.needsUpdate=true;
 status.textContent=(live?'Stream connected':'Disconnected')+' · '+i+' markers · '+stale+' stale';
 render.render(scene,camera)
});

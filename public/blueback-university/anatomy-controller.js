export const BODY_SYSTEMS=['skin','skeleton','muscles','heart','arteries','veins','nerves','organs'];
// Points follow the supplied BodyParts3D model in metres. The camera illustrates a route
// between landmarks, not the measured centerline of a vessel or a catheter path.
export const BLOODSTREAM_ROUTES={
  systemic:{label:'Systemic · lower body',distance:.20,
    points:['FJ2422','FJ3413','FJ3411','FJ1931','FJ1932','FJ3565',[ -.042,.89,.116 ],'FJ3566','FJ3659','FJ3441','FJ2424'],
    lessons:['The left ventricle ejects blood through the aortic valve into the aorta. Follow the arch toward the descending aorta.',
      'The abdominal aorta branches toward the lower body. This schematic turn represents smaller vessels and capillary exchange.',
      'Venous blood returns through the iliac veins and inferior vena cava to the right atrium. The pulmonary circuit comes next.']},
  coronary_lad:{label:'Left anterior descending · LAD',distance:.065,
    points:['FJ3413','FJ2737',[.043,1.247,.148],'FJ2631',[.056,1.205,.159],[.068,1.18,.159]],
    lessons:['The left coronary artery begins near the aortic root. This tour follows its anterior descending branch.',
      'Follow the LAD in the anterior interventricular groove. Notice the diagonal branches and the adjacent ventricular walls.',
      'The vessel supplies portions of the front of the left ventricle and the septum. The route illustrates a territory, not a diagnosis.']},
  coronary_rca:{label:'Right coronary artery · RCA',distance:.066,
    points:['FJ3413',[.006,1.251,.151],[.002,1.236,.161],[-.018,1.217,.15],[-.023,1.208,.13],[-.005,1.205,.103]],
    lessons:['Start at the right coronary origin near the aortic root. It courses between the right atrium and ventricle.',
      'Follow the vessel around the right side of the heart. Branches supply portions of the right ventricular wall.',
      'Coronary branching varies between people. Compare this course with the LAD on the front of the heart.']}
};
export class AnatomySimController {
  constructor({THREE,renderer,camera,controls,systemGroups,parts,announce,duckRadioFn,scene}) {
    Object.assign(this,{THREE,renderer,camera,controls,systemGroups,parts,announce,duckRadioFn,scene});
    this.rest=new Map();this.loaded=0;this.peel=0;this.xrayEnabled=false;this.solo=null;
    this.clipPlane=new THREE.Plane();this.axis='none';this.tourActive=false;
    this.originalPlanes=renderer.clippingPlanes;
  }
  get isReady(){return this.loaded===8&&BODY_SYSTEMS.every(k=>this.systemGroups.has(k));}
  reportChunkProgress(n,total=8){
    this.loaded=total===8?n:0;
    for(const [id,g] of this.systemGroups) if(!this.rest.has(id))this.rest.set(id,g.position.clone());
    return this.isReady;
  }
  paint() {
    for(const [id,g] of this.systemGroups){
      const u=g.userData,m=u.base;
      g.visible=(this.solo?this.solo===id:u.on)&&u.opacity>.01;
      const xray=['skeleton','arteries','heart'].includes(id)?.94:.12;
      m.opacity=this.xrayEnabled?Math.min(u.opacity,xray):u.opacity;
      m.depthWrite=m.opacity>.98;
    }
  }
  setXray(on){if(!this.isReady)return false;this.xrayEnabled=!!on;this.paint();return true;}
  setSystemIsolation(id){
    if(!this.isReady || (id&&!this.systemGroups.has(id)))return false;
    this.solo=id||null;this.paint();return true;
  }
  setExplodeFactor(factor) {
    if(!this.isReady)return false;
    this.peel=Math.max(0,Math.min(1,+factor||0));
    const offsets={skin:[0,0,.42],muscles:[.32,0,.17],heart:[0,.05,.26],arteries:[-.26,.04,.15],
      veins:[.30,-.03,.12],nerves:[0,.10,-.27],organs:[-.19,-.11,.07],skeleton:[0,0,0]};
    for(const [k,g] of this.systemGroups) {
      g.position.copy(this.rest.get(k)).addScaledVector(new this.THREE.Vector3(...offsets[k]),this.peel);
      g.updateMatrixWorld(true);
    }
    return true;
  }
  setClipPlane(axis,constant=0) {
    if(!this.isReady || !['none','x','y','z'].includes(axis)||!Number.isFinite(+constant))return false;
    this.axis=axis;
    if(axis==='none')this.renderer.clippingPlanes=this.originalPlanes;
    else{
      this.clipPlane.normal.set(0,0,0);this.clipPlane.normal[axis]=-1;this.clipPlane.constant=+constant;
      this.renderer.clippingPlanes=[...this.originalPlanes,this.clipPlane];
    }
    return true;
  }
  startBloodstreamTour(key='systemic') {
    if(!this.isReady||this.tourActive||!Object.hasOwn(BLOODSTREAM_ROUTES,key))return false;
    const r=BLOODSTREAM_ROUTES[key],T=this.THREE;
    const coords=r.points.map(p=>typeof p==='string'?this.parts.get(p)?.center:p);
    if(coords.some(p=>!p))return false;
    this.saved={position:this.camera.position.clone(),rotation:this.camera.quaternion.clone(),target:this.controls.target.clone(),
      enabled:this.controls.enabled,axis:this.axis,constant:this.clipPlane.constant,peel:this.peel,solo:this.solo};
    this.setClipPlane('none');this.setExplodeFactor(0);this.solo=null;
    for(const [id,g] of this.systemGroups) {
      const vascular=id==='arteries'||(id==='veins'&&key==='systemic');
      g.visible=vascular||id==='heart';g.userData.base.opacity=vascular?.8:.22;g.userData.base.depthWrite=false;
    }
    this.route=r;this.curve=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)),false,'centripetal');
    this.path=new T.Line(new T.BufferGeometry().setFromPoints(this.curve.getPoints(150)),new T.LineBasicMaterial({color:0xffda81,depthTest:false,transparent:true}));
    this.path.renderOrder=12;this.scene.add(this.path);
    this.dot=new T.Mesh(new T.SphereGeometry(r.distance*.021,16,10),new T.MeshBasicMaterial({color:0x55ffcf,depthTest:false,transparent:true}));
    this.dot.renderOrder=13;this.scene.add(this.dot);
    this.t=0;this.step=-1;this.tourActive=true;this.controls.enabled=false;this.duckRadioFn(true);this.update(0);return true;
  }
  update(dt) {
    if(!this.tourActive)return;
    this.t=Math.min(1,this.t+dt/33);
    if(this.t>=1){this.stopBloodstreamTour();return;}
    const i=Math.min(2,Math.floor(this.t*3));
    if(i!==this.step){this.step=i;this.announce(this.route.lessons[i]);}
    const p=this.curve.getPointAt(this.t),ahead=this.curve.getPointAt(Math.min(1,this.t+.034));
    this.dot.position.copy(p);
    this.camera.position.copy(p).addScaledVector(new this.THREE.Vector3(.28,.32,1),this.route.distance);
    this.camera.lookAt(ahead);
  }
  stopBloodstreamTour(){
    if(!this.tourActive)return;
    this.tourActive=false;const a=this.saved;
    for(const o of [this.path,this.dot]){this.scene.remove(o);o.geometry.dispose();o.material.dispose();}
    this.setExplodeFactor(a.peel);this.setClipPlane(a.axis,a.constant);this.solo=a.solo;this.paint();
    this.controls.enabled=a.enabled;this.controls.target.copy(a.target);this.camera.position.copy(a.position);this.camera.quaternion.copy(a.rotation);
    this.duckRadioFn(false);this.onLand?.();
  }
}

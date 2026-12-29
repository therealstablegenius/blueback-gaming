// One reusable tint per base material. Objects keep their shared materials between picks.
export class AnatomyPicker {
  constructor({THREE,camera,systemGroups,onSelect,clipped=()=>false}) {
    Object.assign(this,{THREE,camera,systemGroups,onSelect,clipped});
    this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();
    this.saved=new Map();this.copies=new Map();this.selectedObject=null;this.dimActive=false;
  }
  extractMeta(o){return {id:o.userData.structureId||o.name,name:o.userData.label||o.name,system:o.userData.system,object:o};}
  pickFromClientCoords(x,y,r){
    if(!r.width||!r.height)return null;
    this.pointer.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
    this.camera.updateMatrixWorld();this.raycaster.setFromCamera(this.pointer,this.camera);
    const groups=[...this.systemGroups.values()].filter(g=>g.visible&&g.userData.opacity>.01);
    const hits=this.raycaster.intersectObjects(groups,true);
    const hit=hits.find(h=>{
      if(!h.object.isMesh||this.clipped(h.point))return false;
      for(let o=h.object;o;o=o.parent) if(!o.visible)return false;
      const mat=this.saved.get(h.object)||h.object.material;
      return (Array.isArray(mat)?mat:[mat]).some(m=>m.visible!==false&&m.opacity>.01);
    });
    return this.select(hit?.object);
  }
  select(mesh) {
    this.applyHighlight(mesh,this.dimActive);
    const meta=mesh?this.extractMeta(mesh):null;
    this.onSelect?.(meta);return meta;
  }
  setDimSurroundings(v){this.dimActive=!!v;this.applyHighlight(this.selectedObject,this.dimActive);}
  tint(m,chosen){
    if(chosen){
      const copy=m.clone();copy.color.set(0x44f6b9);
      copy.emissive?.set(0x1cc68c);copy.emissiveIntensity=.5;copy.opacity=1;copy.depthWrite=true;
      this.copies.set(copy,copy);return copy;
    }
    if(!this.copies.has(m)){
      const copy=m.clone();copy.transparent=true;copy.opacity=Math.min(.13,m.opacity);copy.depthWrite=false;
      this.copies.set(m,copy);
    }
    return this.copies.get(m);
  }
  applyHighlight(target,dim){
    this.restoreAll();
    if(!target)return;
    this.selectedObject=target;
    const paint=o=>{
      if(!o.isMesh||!o.material||(!dim&&o!==target))return;
      this.saved.set(o,o.material);
      const tint=m=>this.tint(m,o===target);
      o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);
    };
    if(dim)this.systemGroups.forEach(g=>g.traverse(paint));else paint(target);
  }
  restoreAll(){
    for(const [o,m] of this.saved)o.material=m;
    for(const m of this.copies.values())m.dispose();
    this.saved.clear();this.copies.clear();this.selectedObject=null;
  }
  clearSelection(){this.restoreAll();this.onSelect?.(null);}
}

/**
 * Scoped ownership for reserve assets and mixers.
 * Child scopes release only their own registrations from an optional engine owner.
 */
export class ResourceScope {
  constructor(scopeId='default',owner=null){
    if(owner&&(typeof owner.trackResource!=='function'||typeof owner.releaseResource!=='function'))throw new TypeError('Owner must implement trackResource and releaseResource');
    this.scopeId=scopeId;this.owner=owner;this._resources=new Set();this._disposers=new Map();this._mixers=new Set();this._disposed=false;
  }
  get resources(){return this._resources;}
  get mixers(){return this._mixers;}
  get disposed(){return this._disposed;}
  get trackedResourceCount(){return this._resources.size;}
  hasResource(resource){return this._resources.has(resource);}
  track(resource,release){
    if(!resource)return resource;
    if(this._disposed)throw new Error('ResourceScope is disposed: '+this.scopeId);
    if(this._resources.has(resource))return resource;
    const disposer=typeof release==='function'?release:typeof resource.dispose==='function'?()=>resource.dispose():null;
    if(!disposer)throw new TypeError('Tracked resource requires a disposer');
    if(this.owner){if(this.owner.hasResource?.(resource))throw new Error('Resource already belongs to another scope');this.owner.trackResource(resource,disposer);this._disposers.set(resource,()=>this.owner.releaseResource(resource));}else this._disposers.set(resource,disposer);
    this._resources.add(resource);return resource;
  }
  trackMany(resources=[]){for(const resource of resources)this.track(resource);return resources;}
  trackResource(resource,release){return this.track(resource,release);}
  releaseResource(resource){
    if(!this._resources.has(resource))return false;
    const release=this._disposers.get(resource);
    this._resources.delete(resource);this._disposers.delete(resource);this._mixers.delete(resource);release();return true;
  }
  trackMixer(mixer){
    if(!mixer||this._mixers.has(mixer))return mixer;
    this.track(mixer,()=>{mixer.stopAllAction?.();const root=mixer.getRoot?.();if(root)mixer.uncacheRoot?.(root);});
    this._mixers.add(mixer);return mixer;
  }
  updateMixers(dt){
    if(this._disposed)return;
    const safe=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
    for(const mixer of this._mixers)mixer.update(safe);
  }
  disposeTrackedResources(){
    const errors=[];
    // Reverse order releases mixer caches/bone texture before their owning geometry/skeleton.
    for(const resource of Array.from(this._resources).reverse()){try{this.releaseResource(resource);}catch(error){errors.push(error);}}
    if(errors.length)throw new AggregateError(errors,'Resource cleanup failed in '+this.scopeId);
  }
  dispose(){if(this._disposed)return;this._disposed=true;this.disposeTrackedResources();}
}
export default ResourceScope;

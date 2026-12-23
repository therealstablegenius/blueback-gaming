// Bounded, cosmetic shared renderer. No collision or player/mission state mutation.
import { Crowd } from './kc-people.js';
import { visibleCrewSites } from './kc-municipal-placement.js';
const colors={animal:0x377b74,water:0x2679b6,parks:0x39763b,works:0xd69132,waste:0x8f733c,fire:0xa64b39,police:0x365174};
export class MunicipalCrewView {
  constructor(scene,city,{ground,blocked,roadAligned=()=>true,low=false}){
    Object.assign(this,{city,ground,blocked,roadAligned,reach:low?100:180});
    this.crowd=new Crowd(scene,14,{cheap:low});this.crowd.mesh.name='KC_MUNICIPAL_CREWS_SIMULATED';
    this.age=1;this.sites=[];this.lastMinute=-1;
  }
  update(dt,minute,viewer,enabled=true){
    if(!enabled){this.crowd.mesh.visible=false;this.age=1;return}
    this.crowd.mesh.visible=true;this.age+=Math.max(0,dt);
    if(this.age<1&&minute===this.lastMinute)return;
    this.age=0;this.lastMinute=minute;
    const tiles=this.city.near(viewer.x,viewer.z,this.reach+80);
    this.sites=visibleCrewSites(minute,'kc',viewer,tiles,{ground:this.ground,blocked:this.blocked,roadAligned:this.roadAligned,belongs:(p,t)=>{const k=this.city.tileOf(p.x,p.z);return k.c===t.c&&k.r===t.r}},this.reach);
    let n=0;
    for(const site of this.sites)for(let i=0;i<site.members.length;i++){
      const p=site.members[i],id=site.crew.members[i].id;let s=2166136261;for(const ch of id)s=Math.imul(s^ch.charCodeAt(0),16777619)>>>0;
      const who={s};this.crowd.dress(n,who,{top:colors[site.crew.department],leg:0x303944});
      this.crowd.place(n,who,p.x,p.y+0.22,p.z,p.yaw,0,0);n++;
    }
    this.crowd.dressed(n);this.crowd.placed();
  }
}

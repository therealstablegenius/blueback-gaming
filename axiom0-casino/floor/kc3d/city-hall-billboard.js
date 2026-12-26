/** A single, independent City Hall screen. User-supplied portrait video, not the campaign rotation.
 *  world-map-billboard.js builds the wide screen at the Central Library from the same class. */
import * as THREE from '../three.module.js';
import { nearestOnStreets } from '../kc-grid.js';

export const CITY_HALL = Object.freeze({ lat: 39.099814257695, lon: -94.57831661036, name: 'City Hall video' });
export const SCREEN_WIDTH = 4.2, SCREEN_HEIGHT = SCREEN_WIDTH * 1054 / 512;
const REACH = 135, CLEAR = 3.4;
const HALL = { at: CITY_HALL, group: 'KC_CITY_HALL_VIDEO', label: 'City Hall', width: SCREEN_WIDTH, height: SCREEN_HEIGHT, up: 1.35, clear: CLEAR,
  source: new URL('./city-hall-video.mp4', import.meta.url).href, poster: new URL('./city-hall-video.webp', import.meta.url).href };
function rectangleGap(q, x, z) {
  return Math.hypot(Math.max(q.minX - x, 0, x - q.maxX), Math.max(q.minZ - z, 0, z - q.maxZ));
}

/** Street trees and lamps standing between a screen and someone in front of it. */
export function inFront(spot, solids, view) {
  const s = Math.sin(spot.yaw), c = Math.cos(spot.yaw);
  return solids.filter((q) => { if (!q.tree) return false; const dx = (q.minX + q.maxX) / 2 - spot.x, dz = (q.minZ + q.maxZ) / 2 - spot.z, ahead = dx * s + dz * c; return ahead > 0 && ahead < view.deep && Math.abs(dx * c - dz * s) < view.half; }).length;
}

/** Select exactly one spot on loaded map terrain, outside building footprints and the roadway. */
export function selectCityHallSpot(anchor, tiles, ground, clear = CLEAR, view = null) {
  const streets = tiles.flatMap(t => t.streets || []).filter(s => s.pts?.length > 1 && s.cls <= 5);
  const solids = tiles.flatMap(t => t.colliders || []);
  const buildings = tiles.flatMap(t => t.buildings || []).filter(b => b.pts?.length);
  if (!streets.length || !buildings.length) return null;
  const boxes = buildings.map(b => ({ minX: Math.min(...b.pts.map(p=>p.x)), maxX: Math.max(...b.pts.map(p=>p.x)),
    minZ: Math.min(...b.pts.map(p=>p.z)), maxZ: Math.max(...b.pts.map(p=>p.z)) }));
  let best = null;
  for (let r = 16; r <= 100; r += 4) for (let a = 0; a < 32; a++) {
    const angle = a * Math.PI / 16, x = anchor.x + Math.cos(angle) * r, z = anchor.z + Math.sin(angle) * r;
    const y = ground(x, z);
    if (!Number.isFinite(y) || boxes.some(q=>rectangleGap(q,x,z)<clear) || solids.some(q=>rectangleGap(q,x,z)<clear)) continue;
    const road = nearestOnStreets(streets, x, z);
    if (!road || road.d < (road.street.width || 10) / 2 + clear || road.d > 28) continue;
    // Face the nearest road; prefer an open spot close to City Hall and a short walk from the curb.
    const yaw = Math.atan2(road.x - x, road.z - z);
    const score = r + Math.abs(road.d - ((road.street.width || 10) / 2 + 6)) * 1.4 + (view ? inFront({x, z, yaw}, solids, view) * 40 : 0);
    if (!best || score < best.score) best = {x, y, z, yaw, score};
  }
  return best;
}

export class CityHallBillboard {
  constructor(scene, { geo, city, ground, camera, calm = false, playButton, soundButton }, what = HALL) {
    Object.assign(this, {what, geo, city, ground, camera, calm, playButton, soundButton});
    this.enabled = !document.querySelector('meta[name="bb-store"]');
    this.anchor = geo.toMeters(what.at.lat, what.at.lon);
    this.group = new THREE.Group(); this.group.name = what.group; this.group.visible = false; scene.add(this.group);
    this.spot = null; this.age = 1; this.active = false; this.userPaused = calm;
    this.playButton.addEventListener('click', () => this.togglePlay());
    this.soundButton?.addEventListener('click', () => this.toggleSound());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.suspend(); });
    addEventListener('pagehide', () => this.suspend());
  }
  build() {
    if (this.screen) return;
    const steel = new THREE.MeshStandardMaterial({color:0x434b53, roughness:.58, metalness:.58});
    const backing = new THREE.MeshStandardMaterial({color:0x141a20, roughness:.62, metalness:.12});
    const {width: W, height: H, up, poster} = this.what, y = up + H / 2, leg = W * .345;
    const part = (w,h,d,m,x,py,z) => { const p=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);p.position.set(x,py,z);this.group.add(p);return p; };
    for (const x of [-leg,leg]) { part(.32,up+.2,.32,steel,x,up/2,-.16);part(.75,.12,.75,backing,x,.06,-.16); }
    part(W+.28,H+.28,.23,backing,0,y,-.15);
    this.mat = new THREE.MeshBasicMaterial({ color:0xffffff, toneMapped:false });
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(W,H),this.mat);
    this.screen.position.set(0,y,.015); this.group.add(this.screen);
    new THREE.TextureLoader().load(poster,t=>{t.colorSpace=THREE.SRGBColorSpace;if(!this.texture){this.mat.map=t;this.mat.needsUpdate=true;}},undefined,()=>{});
    const v=this.video=document.createElement('video');
    v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.preload='none';
    v.setAttribute('aria-hidden','true');
    // Keep the media element mounted for inline iOS playback. The only visible picture is the 3D texture.
    v.className='kc-city-hall-source';document.body.append(v);
    v.addEventListener('playing',()=>{if(!this.texture){this.texture=new THREE.VideoTexture(v);this.texture.colorSpace=THREE.SRGBColorSpace;this.mat.map=this.texture;this.mat.needsUpdate=true;}this.controls();});
    for(const event of ['pause','volumechange','error'])v.addEventListener(event,()=>this.controls());
  }
  controls() {
    this.playButton.hidden=!this.active;if(this.soundButton)this.soundButton.hidden=!this.active;
    if(!this.video)return;
    this.playButton.textContent=this.video.paused?`Play ${this.what.label} video`:`Pause ${this.what.label} video`;
    this.playButton.setAttribute('aria-pressed',String(!this.video.paused));
    if(!this.soundButton)return; // a silent clip
    this.soundButton.textContent=`${this.what.label} sound ${this.video.muted?'on':'off'}`;
    this.soundButton.setAttribute('aria-pressed',String(!this.video.muted));
  }
  play() {
    if(!this.active||!this.video)return;
    if(!this.video.src)this.video.src=this.what.source;
    // Rejected autoplay is harmless. The visible play control permits a user gesture.
    this.video.play().catch(()=>this.controls());
  }
  togglePlay() {
    if(!this.active)return;
    if(this.video.paused){this.userPaused=false;this.play();}else{this.userPaused=true;this.video.pause();}
    this.controls();
  }
  toggleSound() {
    if(!this.active)return;
    this.video.muted=!this.video.muted;
    if(!this.video.muted){this.userPaused=false;this.play();}
    this.controls();
  }
  suspend() {
    if(!this.active)return;
    if(this.video){this.video.muted=true;this.video.pause();}
    this.active=false;this.controls();
  }
  update(dt,x,z) {
    if(!this.enabled)return;
    const d=Math.hypot(x-this.anchor.x,z-this.anchor.z);
    if(d>420){this.group.visible=false;if(this.active)this.suspend();return;}
    this.age+=dt;
    if(!this.spot&&this.age>=.45){
      this.age=0;
      const tiles=this.city.near(this.anchor.x,this.anchor.z,145);
      const t=this.city.tileOf(this.anchor.x,this.anchor.z);
      // Wait for the City Hall tile itself; avoid positioning against a partially loaded city.
      if(this.city.live.has(t.c+','+t.r)){
        this.spot=selectCityHallSpot(this.anchor,tiles,this.ground,this.what.clear,this.what.view);
        if(this.spot){this.build();this.group.position.set(this.spot.x,this.spot.y,this.spot.z);this.group.rotation.y=this.spot.yaw;}
      }
    }
    if(!this.spot)return;
    this.group.visible=true;
    const eye=this.camera.position, active=!document.hidden&&Math.hypot(eye.x-this.spot.x,eye.y-this.spot.y,eye.z-this.spot.z)<REACH;
    if(!active){if(this.active)this.suspend();return;}
    if(!this.active){this.active=true;this.controls();if(!this.userPaused)this.play();}
  }
}

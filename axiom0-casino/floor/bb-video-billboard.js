/** Dedicated in-world screen, independent of the global campaign rotation.
 * Disabled until the actual authorized MP4 is installed and the manifest is enabled.
 */
import * as THREE from './three.module.js';
import { fitVideo, inRange } from './bb-video-billboard-core.js';

const BASE = new URL('./campaign/', import.meta.url);
const mounts = new WeakMap();

export async function mountVideoBillboard(scene, camera, resolveSite, canvas) {
  if (mounts.has(scene) || document.querySelector('meta[name="bb-store"]')) return;
  const controller = { alive:true };
  mounts.set(scene, controller);
  const config = await fetch(new URL('featured-video.json',BASE),{cache:'no-cache'})
    .then(r=>r.ok?r.json():null).catch(()=>null);
  // This is deliberately a local, fixed asset path. Never hotlink private or expiring media.
  if (!controller.alive || config?.enabled!==true || config.file!=='city-hall-truth.mp4') return;

  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const eye=new THREE.Vector3();
  let site=null, group=null, video=null, texture=null, face=null, frame=null, posts=[], timer=0;
  let near=false, failed=false, hasFrame=false, trying=false, needsGesture=false;

  function createBoard() {
    group=new THREE.Group();
    group.name='FEATURED_VIDEO_BILLBOARD';
    group.userData.billboardStatus='loading';
    group.position.set(site.x,site.y,site.z);
    group.rotation.y=site.yaw;
    group.visible=false;
    const steel=new THREE.MeshStandardMaterial({color:0x242a32,roughness:0.65,metalness:0.5});
    const dark=new THREE.MeshStandardMaterial({color:0x0e1116,roughness:0.8});
    frame=new THREE.Mesh(new THREE.BoxGeometry(1,1,0.22),dark);
    group.add(frame);
    face=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
    group.add(face);
    for(let k=0;k<2;k++){
      const pole=new THREE.Mesh(new THREE.BoxGeometry(.17,1,.22),steel);
      group.add(pole); posts.push(pole);
    }
    scene.add(group);

    video=document.createElement('video');
    video.muted=true; video.defaultMuted=true; video.playsInline=true;
    video.setAttribute('muted',''); video.setAttribute('playsinline','');
    video.preload='metadata'; video.loop=true;
    video.addEventListener('playing',()=>{
      const size=fitVideo(video.videoWidth,video.videoHeight,12,7);
      if(!size || failed) return;
      const {width,height}=size, y=site.raise+height/2;
      face.scale.set(width,height,1); face.position.set(0,y,.13);
      frame.scale.set(width+.35,height+.35,1); frame.position.set(0,y,0);
      const postHeight=site.raise+.23;
      posts.forEach((pole,k)=>{pole.scale.y=postHeight;pole.position.set((k?1:-1)*width*.35,postHeight/2,-.08);});
      if(!texture) {
        texture=new THREE.VideoTexture(video);
        texture.colorSpace=THREE.SRGBColorSpace;
        face.material.map=texture;face.material.needsUpdate=true;
      }
      hasFrame=true;group.userData.billboardStatus='playing';group.visible=near&&!document.hidden&&!calm.matches;
    });
    video.addEventListener('error',()=>{
      failed=true;video.pause();group.visible=false;
      group.userData.billboardStatus='media-error';
    });
    video.src=new URL(config.file,BASE).href;
  }

  function play(fromGesture=false) {
    if(!video || failed || trying || !near || calm.matches || document.hidden ||
      (!fromGesture&&needsGesture) || !video.paused) return;
    trying=true;
    video.play().then(()=>{needsGesture=false;}).catch(()=>{needsGesture=true;})
      .finally(()=>{trying=false;if(!near||document.hidden||calm.matches)video.pause();});
  }

  function update() {
    if(failed || !controller.alive)return;
    if(calm.matches||document.hidden) {
      near=false; if(video)video.pause(); if(group)group.visible=false;return;
    }
    if(!site)site=resolveSite();
    if(!site)return;
    camera.getWorldPosition(eye);
    const next=inRange(Math.hypot(eye.x-site.x,eye.y-site.y,eye.z-site.z),near);
    if(next!==near&&!next)needsGesture=false;
    near=next;
    if(!near) {
      if(video&&!video.paused)video.pause();
      if(group){group.visible=false;group.userData.billboardStatus='paused';}
      return;
    }
    if(!group)createBoard();
    group.visible=hasFrame;
    play();
  }
  function onGesture(){if(needsGesture)play(true);}
  function onPageHide(e){if(e.persisted){near=false;if(video)video.pause();return;}dispose();}
  function dispose(){
    controller.alive=false;clearInterval(timer);
    document.removeEventListener('visibilitychange',update);
    canvas?.removeEventListener('pointerdown',onGesture);
    window.removeEventListener('pagehide',onPageHide);
    calm.removeEventListener?.('change',update);
    if(video){video.pause();video.removeAttribute('src');video.load();}
    if(group){
      scene.remove(group);const materials=new Set();
      group.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material);});
      materials.forEach(m=>m.dispose());
    }
    texture?.dispose();mounts.delete(scene);
  }
  controller.dispose=dispose;
  document.addEventListener('visibilitychange',update);
  canvas?.addEventListener('pointerdown',onGesture,{passive:true});
  window.addEventListener('pagehide',onPageHide);
  calm.addEventListener?.('change',update);
  timer=setInterval(update,750);
  update();
}

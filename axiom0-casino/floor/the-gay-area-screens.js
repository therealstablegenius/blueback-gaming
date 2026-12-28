import * as T from './three.module.js';

// The three panels and their voices are offset 0, 1 and 2 seconds in
// one media file. A single decoder and clock keep them in sync on mobile.
export function wardScreens(ward,button){
 const wall=new T.Group();
 wall.position.set(-144,3.15,-102);
 ward.add(wall);
 const video=document.createElement('video');
 video.playsInline=true;video.preload='none';video.loop=true;
 const texture=new T.VideoTexture(video);
 texture.colorSpace=T.SRGBColorSpace;
 const housing=new T.MeshStandardMaterial({color:0x151520});
 const face=new T.MeshBasicMaterial({map:texture,toneMapped:false});
 for(let i=0;i<3;i++){
  const g=new T.Group();
  g.position.set((i-1)*4.28,0,i===1?0:.72);g.rotation.y=(1-i)*.32;wall.add(g);
  g.add(new T.Mesh(new T.BoxGeometry(4.25,2.44,.2),housing));
  const panel=new T.PlaneGeometry(4.1,2.28);
  const uv=panel.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setX(k,(i+(.002+.996*uv.getX(k)))/3);
  const screen=new T.Mesh(panel,face);
  screen.position.z=.11;g.add(screen);
 }
 let active=false,attempt=0;
 function label(){button.textContent=video.error?'Retry screens':video.muted?'Unmute screens':'Mute screens'}
 function pause(){active=false;attempt++;video.pause()}
 function close(){
  pause();button.hidden=true;wall.visible=false;
  if(video.hasAttribute('src')){
   video.removeAttribute('src');video.load();texture.dispose();
  }
 }
 function play(){
  const token=++attempt;
  video.play().catch(()=>{
   if(token!==attempt||!active)return;
   if(!video.muted&&!video.error){
    video.muted=true;label();play();
   }else button.textContent='Retry screens';
  });
 }
 function start(inWard,skip){
  if(!inWard||skip){close();return}
  wall.visible=true;active=true;button.hidden=false;
  if(!video.hasAttribute('src'))video.src='/misfits/ward.mp4';
  label();play();
 }
 button.onclick=()=>{
  if(video.error||video.paused){video.load();play()}
  else video.muted=!video.muted;
  label();
 };
 return {start,pause};
}

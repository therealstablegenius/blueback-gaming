// Camera-only presentation settings. World units, actor rigs and collision rules are unchanged.
export const CAMERA_FOV = 48;
export const DEFAULT_GAMEPLAY_VIEW = 'full';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function gameplayFrame(player,ally,aspect,view=DEFAULT_GAMEPLAY_VIEW){
  if(view==='wide')return {position:{x:player.x,y:39,z:player.z+27},target:{x:player.x,y:0,z:player.z-6}};
  // Keep a nearby living companion in the composition without pulling away from
  // the player when the companion is separated. Larger portrait spacing protects
  // both silhouettes; landscape stays close and full-body.
  const ax=ally?.hp>0?ally.x-player.x:0,az=ally?.hp>0?ally.z-player.z:0;
  const near=Math.hypot(ax,az)<=5.5;
  const dx=near?clamp(ax,-3.6,3.6):0,dz=near?clamp(az,-3.6,3.6):0;
  const x=player.x+dx*.48;
  const z=player.z+dz*.22;
  const tangent=Math.tan(CAMERA_FOV*Math.PI/360);
  const safeAspect=clamp(Number.isFinite(aspect)?aspect:1,.32,4);
  const horizontalFit=(Math.abs(dx)+1.65)/(2*tangent*safeAspect)+Math.max(0,dz*.65)+.35;
  const distance=clamp(Math.max(6.7,horizontalFit),6.7,13);
  const height=4.5+(distance-6.7)*.33;
  return {position:{x,y:height,z:z+distance},target:{x,y:1.05,z:z-1.3}};
}

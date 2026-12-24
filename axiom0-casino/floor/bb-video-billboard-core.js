export function fitVideo(width,height,maxWidth=12,maxHeight=7) {
  if (![width,height,maxWidth,maxHeight].every(n=>Number.isFinite(n)&&n>0)) return null;
  const scale=Math.min(maxWidth/width,maxHeight/height);
  return {width:width*scale,height:height*scale};
}

export function truthRoof(spear) {
  if (!spear || !Number.isFinite(spear.x) || !Number.isFinite(spear.z)) return null;
  return {x:spear.x-11.5,z:spear.z+34.5,y:9.1,yaw:Math.PI,raise:2.2};
}

export function hallSite(origin,isClear,getGround) {
  for (const dz of [24,30,36,42,48,54,60]) for (const dx of [0,-8,8,-16,16,-24,24]) {
    const x=origin.x+dx,z=origin.z+dz, y=getGround(x,z);
    if(Number.isFinite(y)&&isClear(x,z)) return {x,y,z,yaw:0,raise:2.2};
  }
  return null;
}

export function inRange(distance,wasNear,hidden=false) {
  return !hidden && Number.isFinite(distance) && distance<=(wasNear?200:155);
}

export function mayEnableSound({near,active,hidden,allowed,failed,reducedMotion}) {
  return !!near&&!!active&&!hidden&&!!allowed&&!failed&&!reducedMotion;
}

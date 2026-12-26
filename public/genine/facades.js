// GENINE's fictional roadside masonry: original unit-box geometry, metres.
// Keep all facade details in the building's own rigid frame, not a second
// road sample (which changes both heading and lateral offset on a bend).
export const WINDOW = Object.freeze({width:.8,height:1.1,bar:.065,depth:.10,embed:.03,paneDepth:.035,sillDepth:.16});

export function facadeWindows({w,h,d,side,index,compact=false}){
  const rows=[];
  // Maintain the existing three approach-facing window columns. Introduce
  // street-facing bays, with a cheaper spacing on compact viewports.
  const bays=Math.max(2,Math.floor((d-2)/(compact?3.5:2.6)));
  for(let y=2,floor=0;y+WINDOW.height/2<=h-.4;y+=2.5,floor++){
    for(let col=0;col<3;col++){
      rows.push({face:'approach',u:(col-1)*2,y,warm:(index+floor*2+col)%4===0});
    }
    for(let col=0;col<bays;col++){
      rows.push({face:'street',u:(col+.5)*d/bays-d/2,y,warm:(index+floor*2+col+1)%4===0});
    }
  }
  return rows;
}

// [local x,y,z, rotation about Y, width,height,depth]. The panel's local +Z
// points outwards; every frame bar penetrates masonry exactly .03 m.
export function facadeParts(building,win){
  const {w,d,side}=building;
  const {width:W,height:H,bar:B,depth:D,embed:E,paneDepth:P,sillDepth:S}=WINDOW;
  const turn=win.face==='approach'?Math.PI:-side*Math.PI/2;
  const cx=win.face==='approach'?win.u:-side*w/2,cz=win.face==='approach'?-d/2:win.u;
  const part=(kind,u,v,n,sx,sy,sz)=>({
    kind,x:cx+Math.cos(turn)*u+Math.sin(turn)*n,y:win.y+v,
    z:cz-Math.sin(turn)*u+Math.cos(turn)*n,angle:turn,sx,sy,sz
  });
  const n=D/2-E;
  // Glass is opaque stylized glazing, recessed behind the front of the frame.
  // No new reflection render target, light or texture.
  const out=[
    part(win.warm?'warm':'glass',0,0,P/2-.008,W-2*B+.016,H-2*B+.016,P),
    part('frame',-(W-B)/2,0,n,B,H,D),part('frame',(W-B)/2,0,n,B,H,D),
    part('frame',0,-(H-B)/2,n,W-2*B,B,D),part('frame',0,(H-B)/2,n,W-2*B,B,D)
  ];
  if(!building.compact)out.push(part('frame',0,-H/2-.045,S/2-E,W+.12,.09,S));
  return out;
}

export function worldPart(part,buildingPose){
  const a=buildingPose.angle,c=Math.cos(a),s=Math.sin(a);
  return {...part,x:buildingPose.x+c*part.x+s*part.z,z:buildingPose.z-s*part.x+c*part.z,angle:a+part.angle};
}

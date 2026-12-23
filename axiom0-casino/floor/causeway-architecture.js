/** Original modular bridge architecture; no gameplay, route, collision or pick targets.
 * Local s is distance along the existing curve, o is lateral offset in metres.
 * All paint, tile relief and structural profiles are authored here.
 */
export function causewayTilePixels(size = 128) {
  const color = new Uint8Array(size*size*4), normal = new Uint8Array(color.length), rough = new Uint8Array(color.length);
  const heights = new Float32Array(size*size), tile = size/4;
  const clamp = (x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const hash=(x,y)=>{let n=Math.imul(x+1,374761393)+Math.imul(y+1,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=y*size+x, p=i*4, tx=x%tile, ty=y%tile, ed=Math.min(tx,tile-1-tx,ty,tile-1-ty);
    const joint=clamp(ed/(size/128*1.6),0,1);
    const u=x/size*2*Math.PI,v=y/size*2*Math.PI;
    const striation=Math.sin(u*5+v*3+0.6*Math.sin(v*7))*2.9+Math.sin(v*13-u*9)*2.2+Math.sin(u*17+v*11)*1.4;
    const n=(hash(x,y)-.5)*6, slab=(hash(Math.floor(x/tile),Math.floor(y/tile))-.5)*9;
    const tone=joint*(91+striation+n+slab)+(1-joint)*45;
    heights[i]=joint*.35+(striation+n*.24)*.005;
    color.set([clamp(tone,0,255),clamp(tone+1,0,255),clamp(tone+9,0,255),255],p);
    const r=170+Math.round((1-joint)*65+(hash(x,y)-.5)*13);rough.set([r,r,r,255],p);
  }
  const at=(x,y)=>heights[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const dx=(at(x+1,y)-at(x-1,y))*.75,dy=(at(x,y+1)-at(x,y-1))*.75, l=Math.hypot(dx,dy,1);
    normal.set([Math.round(127.5-127.5*dx/l),Math.round(127.5-127.5*dy/l),Math.round(127.5+127.5/l),255],(y*size+x)*4);
  }
  return {size,color,normal,rough};
}
const makeTexture=(T,data,size,color=false)=>{
  const t=new T.DataTexture(data,size,size,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;t.anisotropy=4;if(color)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true; return t;
};
function batch(T){
  const chunks=new Map();
  const data=points=>{let z=0;for(const p of points)z+=p[2];const key=Math.floor(-z/4/42);if(!chunks.has(key))chunks.set(key,{p:[],uv:[],colors:[],idx:[]});return chunks.get(key);};
  const add=(points,colour,texcoords)=>{
    const {p,uv,colors,idx}=data(points);const start=p.length/3,c=new T.Color(colour);
    for(let i=0;i<4;i++){p.push(...points[i]);colors.push(c.r,c.g,c.b);uv.push(...(texcoords?.[i]||[0,0]));}
    idx.push(start,start+1,start+2,start,start+2,start+3);
  };
  const geometry=()=>Array.from(chunks.values(),({p,uv,colors,idx})=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;});
  return {add,geometry};
}
export function causewayBridge(T, {bend,tilt,end,doors,compact=true}) {
  const deck=batch(T), structure=batch(T), trims=batch(T), begin=-14, finish=end+14;
  const pt=(s,o,y)=>[bend(s)+o*Math.cos(tilt(s)),y,-s+o*Math.sin(tilt(s))];
  const strip=(b,a,z,l,r,y,c,step=2,tiled=false)=>{
    const parts=Math.max(1,Math.ceil((z-a)/step));
    for(let i=0;i<parts;i++){
      const s=a+(z-a)*i/parts,q=a+(z-a)*(i+1)/parts;
      b.add([pt(s,l,y),pt(s,r,y),pt(q,r,y),pt(q,l,y)],c,tiled?[[l/2.4,s/2.4],[r/2.4,s/2.4],[r/2.4,q/2.4],[l/2.4,q/2.4]]:null);
    }
  };
  // Continuous structural thickness (unseen faces remain inexpensive, consistent normals on sidewalls).
  const wall=(b,a,z,o,y0,y1,c,side,step=2)=>{
    const parts=Math.max(1,Math.ceil((z-a)/step));
    for(let i=0;i<parts;i++){
      const s=a+(z-a)*i/parts,q=a+(z-a)*(i+1)/parts;
      const points=[pt(s,o,y0),pt(s,o,y1),pt(q,o,y1),pt(q,o,y0)];
      b.add(side<0?points:points.reverse(),c);
    }
  };
  const face=(b,s,l,r,y0,y1,c,front)=>{const a=[pt(s,l,y0),pt(s,r,y0),pt(s,r,y1),pt(s,l,y1)];b.add(front?a:a.reverse(),c);};
  const beam=(b,a,z,l,r,y0,y1,c,step=2)=>{
    strip(b,a,z,l,r,y1,c,step);wall(b,a,z,l,y0,y1,c,-1,step);wall(b,a,z,r,y0,y1,c,1,step);
    face(b,a,l,r,y0,y1,c,true);face(b,z,l,r,y0,y1,c,false);
  };
  // Walkable surface stays precisely at y=0 and within the original +/-4.6 m.
  strip(deck,begin,finish,-4.6,4.6,0,0xffffff,2,true);
  beam(structure,begin,finish,-4.85,4.85,-.72,-.045,0x35303b);
  for(const side of [-1,1]){
    const edge=side*4.69, p0=Math.min(edge-.09,edge+.09),p1=Math.max(edge-.09,edge+.09);
    beam(trims,begin,finish,p0,p1,-.05,.035,0xb79a5d);
    const list=doors.filter(d=>d.side===side).sort((a,b)=>a.s-b.s);
    let cursor=begin;
    const rail=(a,z)=>{
      if(z-a<.3)return;
      const l=edge-.055,r=edge+.055, n=Math.ceil((z-a)/2.6);
      beam(structure,a,z,l,r,.04,.22,0x423b45,3);
      beam(trims,a,z,l,r,.78,.88,0x9e8051,3);
      for(let k=0;k<=n;k++){
        const s=a+(z-a)*k/n;
        beam(structure,s-.055,s+.055,edge-.075,edge+.075,.20,.82,0x51434c,.2);
      }
    };
    for(const d of list){
      // Door must have a physical, flush landing and an unobstructed rail opening.
      const a=d.s-2.05,z=d.s+2.05,lo=side<0?-6.12:4.6,hi=side<0?-4.6:6.12;
      strip(deck,a,z,lo,hi,0,0xffffff,.5,true);
      beam(structure,a,z,Math.min(lo,hi),Math.max(lo,hi),-.62,-.05,0x39333e,.75);
      rail(cursor,Math.max(cursor,a-.12));cursor=Math.max(cursor,z+.12);
    }
    rail(cursor,finish);
  }
  const size=compact?128:256, tex=causewayTilePixels(size), map=makeTexture(T,tex.color,size,true);
  const deckMat=compact?new T.MeshLambertMaterial({map,side:T.FrontSide}):new T.MeshStandardMaterial({map,normalMap:makeTexture(T,tex.normal,size),roughnessMap:makeTexture(T,tex.rough,size),roughness:1,metalness:0,side:T.FrontSide,normalScale:new T.Vector2(.5,.5)});
  if(compact)map.anisotropy=1;
  const structural=compact?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.1});
  const brass=compact?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.32});
  const group=new T.Group();group.name='causeway-architecture';
  for(const [builder,mat,name] of [[deck,deckMat,'slate pavers'],[structure,structural,'deck girder and steel posts'],[trims,brass,'brass edge and rail']]){
    for(const geo of builder.geometry()){const mesh=new T.Mesh(geo,mat);mesh.name=name;group.add(mesh);}
  }
  return group;
}
/** One shared architectural frame per actual portal. Central opening and sign plane
 * remain the parent's exact dimensions; the added jambs never enter its opening.
 */
export function causewayPortal(T,compact=true){
  const positions=[],normals=[],colors=[];
  const add=(g,col,x,y,z)=>{
    const v=g.index?g.toNonIndexed():g, p=v.attributes.position,n=v.attributes.normal,c=new T.Color(col);
    for(let i=0;i<p.count;i++){positions.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(c.r,c.g,c.b);}
    if(v!==g)v.dispose();g.dispose();
  };
  const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z);
  // A chamfered bronze face made from an original octagonal profile.
  const bevel=(x,y,z,w,h,d,c)=>{
    const b=Math.min(.045,w/6,h/6,d/6),a=w/2-b,v=h/2-b;
    const s=new T.Shape();s.moveTo(-a,-v+b);s.lineTo(-a+b,-v);s.lineTo(a-b,-v);s.lineTo(a,-v+b);s.lineTo(a,v-b);s.lineTo(a-b,v);s.lineTo(-a+b,v);s.lineTo(-a,v-b);s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1,curveSegments:1});g.translate(0,0,-d/2+b);g.computeVertexNormals();add(g,c,x,y,z);
  };
  for(const side of [-1,1]){
    // Thick, visibly supported jambs and narrow trim strictly outside the 2.5m opening.
    bevel(side*1.48,1.78,0,.43,3.56,.53,0x55473f);
    box(side*1.305,1.74,.29,.095,3.43,.075,0xc7a36c);
    box(side*1.48,.13,.015,.54,.26,.65,0x786451);
    box(side*1.50,3.40,.02,.53,.16,.58,0x9b8058);
  }
  bevel(0,3.60,0,3.38,.30,.53,0x59483e);
  box(0,3.48,.29,3.35,.09,.08,0xd2ae72);
  box(0,3.77,.015,3.46,.075,.64,0x8a7051);
  // A plaque backplate under the unchanged title texture and discreet supports.
  box(0,4.35,-.047,3.59,1.15,.14,0x292730);
  box(-1.27,3.82,-.035,.13,.16,.15,0x806b53);
  box(1.27,3.82,-.035,.13,.16,.15,0x806b53);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();g.computeBoundingSphere();
  const m=compact?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.25});
  return {geometry:g,material:m};
}

/** Partition the unchanged tube mesh into independently culled spans. Copy exact positions,
 * normals and UVs from Three's global curve frame, retaining seamless edges and material. */
export function causewayRibbon(T,curve,segments,radius,radial,material){
 const source=new T.TubeGeometry(curve,segments,radius,radial), group=new T.Group(),cols=radial+1;
 const index=source.index.array, attrs=source.attributes, facesPerSegment=radial*6;
 for(let first=0; first<segments; first+=48){
  const count=Math.min(48,segments-first), offset=first*cols, vertexCount=(count+1)*cols,geo=new T.BufferGeometry();
  for(const key of ['position','normal','uv']){const a=attrs[key];geo.setAttribute(key,new T.BufferAttribute(a.array.slice(offset*a.itemSize,(offset+vertexCount)*a.itemSize),a.itemSize));}
  const ix=new Uint16Array(count*facesPerSegment);
  for(let i=0;i<ix.length;i++)ix[i]=index[first*facesPerSegment+i]-offset;
  geo.setIndex(new T.BufferAttribute(ix,1));geo.computeBoundingSphere();group.add(new T.Mesh(geo,material));
 }
 source.dispose();return group;
}
/** Original nebula equations baked once for the compact tier, then gently panned
 * angularly by the existing clock. At reduced motion it is stationary. RGBA values
 * are already in the parent's shader output space, not an IBL or a light probe. */
export function causewaySkyPixels(width=768,height=384){
 const pixels=new Uint8Array(width*height*4),smooth=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k);};
 const mix=(a,b,k)=>a+(b-a)*k,fract=x=>x-Math.floor(x);
 for(let y=0;y<height;y++){const lat=((y+.5)/height-.5)*Math.PI,ny=Math.sin(lat),cy=Math.cos(lat);
  for(let x=0;x<width;x++){
   const az=((x+.5)/width-.5)*Math.PI*2,nx=cy*Math.cos(az),nz=cy*Math.sin(az);
   let px=nx/(Math.abs(ny)+.32)*1.6,py=nz/(Math.abs(ny)+.32)*1.6;
   for(let k=1;k<=5;k++){const dx=Math.sin(py*1.3)/k,dy=Math.cos(px*1.5)/k;px+=dx;py+=dy;}
   const w=Math.sin(px*1.7+py)*.5+.5,v=Math.sin(py*2.1)*.5+.5,t=w*w*.75,t2=v*v*v*.55,t3=smooth(.86,1,w*v)*.7;
   const star=fract(Math.sin(Math.floor(nx*190)*12.9+Math.floor(ny*190)*78.2)*43758.5)>=.9985?.7:0;
   const f=mix(.28,.8,smooth(-.4,.7,ny)),i=(y*width+x)*4;
   for(const [j,a,b,c,d] of [[0,.07,.78,.02,.66],[1,.02,.06,.62,.9],[2,.16,.42,.6,.12]])pixels[i+j]=Math.round(Math.min(1,(mix(mix(mix(a,b,t),c,t2),d,t3)+star)*f)*255);
   pixels[i+3]=255;
  }
 }
 return pixels;
}

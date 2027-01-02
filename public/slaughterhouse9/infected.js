// Infected rigs. Body, skull, legs, and wings have independent pivots.
// Local +Z faces the player. All silhouettes are built from original geometry.
import * as T from '/casino-floor/three.module.js';

export function studio(scene){
  const items=new Set(),palette=new Map();
  function keep(item){items.add(item);return item}
  const cube=keep(new T.BoxGeometry()),round=keep(new T.SphereGeometry(1,12,8));
  const stone=keep(new T.DodecahedronGeometry(1,0)),pipe=keep(new T.CylinderGeometry(1,1,1,8));
  const tip=keep(new T.CylinderGeometry(.04,1,1,8));
  const up=new T.Vector3(0,1,0);
  const group=(parent=scene,x=0,y=0,z=0)=>{
    const root=new T.Group();root.position.set(x,y,z);parent.add(root);return root;
  };
  const paint=(color,bright=false)=>{
    if(color?.isMaterial)return keep(color);
    const k=color+'-'+bright;
    if(!palette.has(k))palette.set(k,keep(bright?new T.MeshBasicMaterial({color}):
      new T.MeshPhongMaterial({color,shininess:14,specular:0x273036,flatShading:true})));
    return palette.get(k);
  };
  function mesh(parent,geometry,color,x,y,z,w=1,h=1,d=1,on=false) {
    const v=new T.Mesh(keep(geometry),paint(color,on));
    v.scale.set(w,h,d);v.position.set(x,y,z);parent.add(v);return v;
  }
  const box=(p,c,...args)=>mesh(p,cube,c,...args);
  const ball=(p,c,...args)=>mesh(p,round,c,...args);
  const lump=(p,c,...args)=>mesh(p,stone,c,...args);
  function rod(p,c,a,b,r,lit=false,pointed=false){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const mid=new T.Vector3(...a).addScaledVector(v,.5);
    const m=mesh(p,pointed?tip:pipe,c,...mid.toArray(),r,v.length(),r,lit);
    m.quaternion.setFromUnitVectors(up,v.normalize());return m;
  }
  // Collapse the fixed parts of a joint into at most two draw calls.
  const batch=p=>{
    const bins=[[],[]],vertex=new T.Vector3(),normal=new T.Matrix3();
    for(const m of [...p.children]){
      if(!m.isMesh || m.material.transparent) continue;
      bins[+!!m.material.isMeshBasicMaterial].push(m);
    }
    bins.forEach((list,i)=>{
      if(list.length<2)return;
      const positions=[],normals=[],colors=[];
      for(const obj of list){
        obj.updateMatrix();normal.getNormalMatrix(obj.matrix);
        const geo=obj.geometry, {position,normal:axis}=geo.attributes;
        for(let j=0;j<(geo.index?.count??position.count);j++){
          const index=geo.index?geo.index.getX(j):j;
          vertex.fromBufferAttribute(position,index).applyMatrix4(obj.matrix);
          positions.push(vertex.x,vertex.y,vertex.z);
          vertex.fromBufferAttribute(axis,index).applyNormalMatrix(normal);
          normals.push(vertex.x,vertex.y,vertex.z);
          const col=obj.material.color;colors.push(col.r,col.g,col.b);
        }
        obj.removeFromParent();
      }
      const out=keep(new T.BufferGeometry());
      for(const [name,array] of [['position',positions],['normal',normals],['color',colors]])
        out.setAttribute(name,new T.Float32BufferAttribute(array,3));
      mesh(p,out,i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshPhongMaterial({vertexColors:true,shininess:13,flatShading:true}),0,0,0);
    });
    return p;
  };
  function dispose(){
    scene.traverse(v=>{
      if(v.isInstancedMesh)items.add(v);
      if(v.geometry)items.add(v.geometry);
      if(v.material)items.add(v.material);
    });
    items.forEach(v=>v.dispose());scene.clear();
  }
  return {mesh,group,paint,box,ball,lump,rod,batch,dispose};
}

const cloth={
  'kc-police-uniform':0x2d476f,'mechanic-coveralls-grease':0x556948,
  'tactical-plate-carrier':0x555958,'plaid-flannel-workpants':0xa63c2e,
  'hospital-scrubs-torn':0x459f9b,'lab-coat-stethoscope':0xd8d8ca,
  'leather-jacket-boots':0x543025,'denim-jacket-jeans':0x536e95,
  'butcher-apron-rubber-boots':0x98794e,'yellow-hazmat-suit':0xe3ae22
};
const skin={
  'pale-cyanosis':0x9db9a2,'warm-umber':0x9d715a,'charred-slate':0x637886,
  'weathered-olive':0x9b9b6e,'bruised-ochre':0xb18a60,'ash-gray':0x9a9d97
};
export function infected(kit,kind,index,entity){
  const {group,box,ball,lump,rod,batch}=kit;
  const root=group(),body=group(root),skull=group(root);
  const limbs=[],arms=[];
  const walker=kind==='Walker',goat=kind==='Goat',crow=kind==='Crow',tiger=kind==='Tiger';
  const height=walker?1.82:goat?1.38:crow?1.95:1.07;
  const snout=walker?.13:crow?.36:.86;
  const v=entity?.visuals,seed=entity?.sentience.memory_seed??index;
  const dark=0x171b23, bone=0xeadab5,red=0xff3825,pale=skin[v?.skin_sss_tint]??0x9db9a2;
  const fur=goat?0xb5aa93:tiger?0xe97821:crow?0x3b3950:pale;
  const coat=cloth[v?.wardrobe]??[0x6e8682,0x987156,0x586779][index%3];
  function eye(sign,x,y,z) {
    lump(skull,0x260e17,sign*x,y,z,.101,.079,.045);
    ball(skull,red,sign*x,y,z+.034,.078,.049,.025,true);
    ball(skull,0xffefad,sign*x,y,z+.055,.024,.032,.01,true);
  }
  if(walker){
    lump(body,coat,0,1.30,0,.405,.47,.27);
    lump(body,dark,0,.91,0,.34,.19,.22);
    rod(body,pale,[0,1.48,0],[0,1.83,.12],.115);
    lump(skull,pale,0,.047,0,.235,.256,.225);
    const helmet=v?.hair_groom==='helmet-occluded'||v?.wardrobe==='yellow-hazmat-suit';
    const hair=v?.hair_groom==='receding-gray'?0xabadac:0x304137;
    lump(skull,helmet?coat:hair,0,.16,-.062,.245,helmet?.23:.19,.201);
    if(helmet)box(skull,coat,0,.166,.056,.55,.058,.45);
    if(v?.hair_groom==='curly-afro-textured')lump(skull,dark,0,.223,-.04,.32,.205,.266);
    if(v?.hair_groom==='braided-locs')for(const side of [-1,1])
      rod(skull,dark,[side*.19,.18,0],[side*.253,-.209,-.059],.053);
    if(v?.wardrobe==='kc-police-uniform')lump(body,0xf6bd45,-.19,1.454,.232,.048,.065,.017);
    if(v?.wardrobe==='tactical-plate-carrier')box(body,0x293234,0,1.32,.242,.5,.36,.074);
    if(v?.wardrobe==='plaid-flannel-workpants')for(const side of [-1,1])
      box(body,0xdbc58e,side*.152,1.31,.245,.033,.37,.026);
    if(v?.wardrobe==='butcher-apron-rubber-boots')box(body,0xddc8a8,0,1.08,.249,.42,.6,.046);
    lump(skull,0x748775,0,-.12,.065,.18,.125,.134);
    box(skull,0x20181c,0,-.11,.182,.25,.063,.04).rotation.z=.12;
    lump(skull,0x4d6453,0,-.018,.205,.046,.089,.044);
    for(let k=-2;k<3;k++)box(skull,bone,k*.041,-.098+k*.005,.204,.032,.04,.021);
    for(const side of [-1,1]){
      eye(side,.101,.056,.196);
      lump(skull,pale,side*.23,.015,.01,.045,.068,.048);
      const leg=group(body,side*.165,.93,0);
      rod(leg,0x343640,[0,0,0],[side*.023,-.43,.036],.118);
      rod(leg,0x454851,[side*.023,-.4,.036],[0,-.84,-.028],.095);
      lump(leg,dark,0,-.85,.06,.131,.098,.198);
      limbs.push(batch(leg));
      const arm=group(body,side*.327,1.51,0);
      lump(arm,coat,0,0,0,.176,.171,.181);
      rod(arm,coat,[0,0,0],[side*.135,-.18,.35],.11);
      rod(arm,pale,[side*.135,-.18,.35],[side*.095,-.05,.69],.071);
      lump(arm,pale,side*.1,-.046,.735,.086,.114,.082);
      for(let k=-1;k<=1;k++)rod(arm,pale,[side*.1+k*.04,-.01,.738],[side*.1+k*.051,-.035+k*.023,.89],.019);
      arms.push(batch(arm));
      for(let j=0;j<3;j++)box(body,dark,side*.174,1.21+j*.087,.227,.18,.032,.042).rotation.z=side*.21;
    }
    box(body,0xf9a43e,0,1.44,.243,.054,.36,.04,true).rotation.z=.61;
  } else if(crow){
    lump(body,0x242535,0,0,0,.238,.272,.53);
    // Original short rounded tail fan: the feather roots overlap the torso.
    // Fixed to the moving body and merged by its existing vertex-colour batch.
    for(let feather=-2;feather<=2;feather++){
      const outer=Math.abs(feather);
      lump(body,outer%2?0x303141:0x292a39,feather*.061,-.025,-.632+outer*.017,
        .082,.032,.363-outer*.018).rotation.y=-feather*.145;
    }
    lump(skull,fur,0,0,0,.23,.211,.225);
    rod(skull,0xd59a4e,[0,-.02,.12],[0,-.089,.52],.12,false,true);
    for(const side of [-1,1]){
      eye(side,.12,.065,.16);
      const wing=group(body,side*.12,.08,0);
      lump(wing,fur,side*.35,0,0,.42,.086,.31);
      for(let k=0;k<6;k++) {
        const a=k*.13;
        lump(wing,k%2?0x272839:0x3e4052,side*(.52+a),.04,-.15-a*.16,
          .118,.042,.37+a*.085).rotation.y=-side*(.36+.38*a);
      }
      arms.push(batch(wing));
      rod(body,0xce863b,[side*.09,-.17,-.09],[side*.14,-.36,.07],.038);
      for(let j=0;j<2;j++)
        rod(body,bone,[side*.14,-.36,.07],[side*(.1+j*.086),-.395,.2],.022,false,true);
    }
  } else {
    const y=goat?1.02:.91;
    lump(body,fur,0,y,0,.457,.417,1.03);
    lump(body,goat?0x464038:fur,0,y+.055,.49,.451,.415,.46);
    lump(skull,fur,0,.04,0,.41,.382,.39);
    lump(skull,0xffdbac,0,-.122,.28,.305,.19,.245);
    lump(skull,dark,0,-.07,.51,.116,.079,.075);
    box(skull,dark,0,-.211,.43,.36,.04,.063);
    for(const side of [-1,1]){
      eye(side,.18,.064,.326);
      lump(skull,dark,side*.295,.27,-.03,.14,.156,.1);
      rod(skull,bone,[side*.128,-.159,.449],[side*.139,-.31,.475],.051,false,true);
      if(goat){
        // Original curved horn, smoothly tapered from its embedded root to
        // a single tip. Preserve the existing silhouette anchors and skull
        // pivot; the skull's vertex-colour batch owns the final draw.
        const curve=new T.CatmullRomCurve3([
          [side*.19,.18,-.03],[side*.492,.591,-.22],
          [side*.778,.287,-.34],[side*.65,-.064,-.05]
        ].map(p=>new T.Vector3(...p)));
        const segments=10,sides=8;
        const tube=new T.TubeGeometry(curve,segments,1,sides,false);
        const positions=[],normals=[],center=new T.Vector3(),radial=new T.Vector3();
        for(let row=0;row<segments;row++){
          const u=row/segments,radius=.102*Math.pow(1-u,.74);
          curve.getPointAt(u,center);
          for(let col=0;col<=sides;col++){
            radial.fromBufferAttribute(tube.attributes.normal,row*(sides+1)+col);
            normals.push(...radial.toArray());
            positions.push(...radial.multiplyScalar(radius).add(center).toArray());
          }
        }
        const indices=Array.from(tube.index.array.slice(0,(segments-1)*sides*6));
        const rootCap=positions.length/3,tipIndex=rootCap+1,ring=(segments-1)*(sides+1);
        positions.push(...curve.getPointAt(0).toArray(),...curve.getPointAt(1).toArray());
        normals.push(...curve.getTangentAt(0).negate().toArray(),...curve.getTangentAt(1).toArray());
        for(let j=0;j<sides;j++)indices.push(rootCap,j,j+1,tipIndex,ring+j+1,ring+j);
        const horn=new T.BufferGeometry();
        horn.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        horn.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
        horn.setIndex(indices);
        kit.mesh(skull,horn,bone,0,0,0);
        tube.dispose();
        lump(skull,0x4a3a33,0,-.39,.305,.084,.174,.1);
      }else{
        for(let i=0;i<4;i++){
          box(body,dark,side*.364,y+.067,-.54+.28*i,.178,.512,.078).rotation.z=side*.24;
          box(skull,dark,side*.285,-.048+i*.086,.232,.119,.035,.102).rotation.z=side*.32;
        }
      }
      for(const front of [-1,1]){
        const leg=group(body,side*.245,.9,front*.548);
        lump(leg,fur,0,-.16,0,.18,.307,.188);
        rod(leg,fur,[0,-.28,0],[0,-.74,front*.098],.092);
        lump(leg,dark,0,-.785,front*.11+.084,.132,.111,.19);
        limbs.push(batch(leg));
      }
    }
    if(tiger){
      // Connected, tapered tail with original colour bands. Keep it in the
      // torso batch: no added draw calls, texture downloads or pose joints.
      const curve=new T.CatmullRomCurve3([
        [0,.94,-.59],[0,.75,-1.05],[.025,.56,-1.43],[.115,.58,-1.66],[.25,.81,-1.87]
      ].map(p=>new T.Vector3(...p)));
      const segments=12,sides=8;
      const tube=new T.TubeGeometry(curve,segments,.072,sides,false);
      const points=tube.attributes.position,normals=tube.attributes.normal;
      const positions=Array.from(points.array),normalValues=Array.from(normals.array);
      const center=new T.Vector3(),radial=new T.Vector3();
      for(let row=0;row<=segments;row++){
        curve.getPointAt(row/segments,center);
        const radius=.072-.036*row/segments;
        for(let col=0;col<=sides;col++){
          const i=row*(sides+1)+col;
          radial.fromBufferAttribute(normals,i).multiplyScalar(radius).add(center);
          radial.toArray(positions,i*3);
        }
      }
      const bands=[[],[]],indices=Array.from(tube.index.array);
      for(let row=0;row<segments;row++){
        bands[+[2,5,8,10,11].includes(row)].push(...indices.slice(row*sides*6,(row+1)*sides*6));
      }
      // Close both ends; the two bands share identical ring coordinates.
      for(const end of [0,1]){
        const i=positions.length/3,ring=end*segments*(sides+1);
        positions.push(...curve.getPointAt(end).toArray());
        normalValues.push(...curve.getTangentAt(end).multiplyScalar(end?1:-1).toArray());
        for(let j=0;j<sides;j++){
          bands[end].push(...(end?[i,ring+j+1,ring+j]:[i,ring+j,ring+j+1]));
        }
      }
      for(let i=0;i<2;i++){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geo.setAttribute('normal',new T.Float32BufferAttribute(normalValues,3));
        geo.setIndex(bands[i]);
        kit.mesh(body,geo,i?dark:fur,0,0,0);
      }
      tube.dispose();
    }
  }
  batch(body);batch(skull);
  // Detached skull keeps a ballistic arc while the body tumbles back.
  function pose(t,d,death,attack){
    const stride=t*(walker?5.4:crow?14:9.5)+(seed%53);
    const phase=Math.sin(stride),lean=index%2?1:-1;
    const bob=crow?.21*Math.sin(t*4+index):.051*Math.abs(phase);
    const h=crow?height+bob+.44*Math.min(1,d/11)-.56*attack:height+bob;
    const side=lean*(crow?.32*Math.sin(t*3):.047*phase);
    body.position.set(side,crow?h-.09:bob,.27*attack);
    body.rotation.set(.11*attack,0,walker?phase*.1:0);
    limbs.forEach((leg,j)=>leg.rotation.x=phase*(j===0||j===3?.51:-.51));
    arms.forEach((arm,j)=>{
      if(crow)arm.rotation.z=(j?1:-1)*(.11+.7*phase);
      else arm.rotation.x=(j?1:-1)*.19*phase+.23-.48*attack;
    });
    skull.position.set(side,h,snout+.27*attack);
    skull.rotation.set(-.067*phase+.1*attack,0,walker?.16*lean:0);
    if(death>=0){
      const q=Math.min(1,death/.42);
      body.rotation.x=-q*1.4;
      body.position.y*=1-q;
      skull.position.x+=death*1.46*lean;
      skull.position.y=Math.max(.19,h+4.1*death-8.85*death*death);
      skull.position.z+=death*.5;
      skull.rotation.z+=death*7*lean;
      root.scale.setScalar(Math.min(1,Math.max(0,(1.05-death)/.31)));
    }
    return h;
  }
  return {root,pose,height,snout};
}

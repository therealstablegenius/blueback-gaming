// Original repertory cast. Distances are in metres, +Z faces the audience.
// Static features are baked once per role into a single indexed mesh per joint.
// Motion, including the eyes and jaw, is sampled from the scene clock.
const clothes={
 // height, complexion, coat, shirt, bottoms, hair, style
 alex:[1.81,0x8d4c32,0xb06831,0x253243,0x263344,0x21191a,'fade'],
 emily:[1.73,0x995237,0x187777,0xf6d8ab,0x1c2d37,0x26191c,'puff'],
 david:[1.84,0x74432c,0x355e87,0xc0b198,0x223349,0x342d2b,'crew'],
 genine:[1.73,0x9a553e,0xeee8db,0xfff9ec,0xe9e3d7,0x231720,'wave'],
 elder:[1.60,0x784330,0x773855,0xe4b588,0x44273f,0xc3c0b4,'bun'],
 auctioneer:[1.79,0xcca082,0x393946,0xffefd9,0x2c2b37,0x83766c,'part'],
 passenger:[2.02,0xbda89f,0x161523,0x321526,0x12131b,0x171119,'slick'],
 samuel:[1.82,0x804332,0x765342,0xffefdb,0x3c3230,0x20151a,'fade'],
 father:[1.78,0x6d3a26,0x444f44,0xd3b493,0x463930,0x979492,'crew'],
 child:[1.23,0xad653f,0xc29234,0xede3ca,0x4c6577,0x261a1e,'twins'],
 nurse:[1.70,0xa87256,0x99b9cb,0xf0faff,0x7898ab,0x422925,'bun'],
 witness:[1.76,0xac7856,0x645052,0xbfae86,0x353844,0x372320,'part']
};
const cache=new WeakMap();
function sculpt(T,role){
 const [height,skin,coat,shirt,pants,hair,style]=clothes[role];
 const female=['emily','genine','elder','nurse','child'].includes(role);
 const formal=['auctioneer','passenger','samuel'].includes(role);
 const old=['elder','father','auctioneer'].includes(role);
 const ghost=role==='passenger',gown=role==='genine',kid=role==='child';
 const width=female?.174:role==='david'?.219:.202;
 const {sin,cos,PI}=Math;
 const shade=(c,k)=>new T.Color(c).multiplyScalar(k).getHex();
 const leather=0x251c21,brass=0xe5b26a,black=0x130d15;
 const template={},material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide});
 // Contoured horizontal rings [y, xRadius, zRadius, zOffset, xOffset].
 // Fuse features at build time, retaining normals discontinuous at garment seams.
 const matrix=new T.Matrix4(),euler=new T.Euler(),v=new T.Vector3(),col=new T.Color();
 let p=[],rgb=[],ix=[];
 function rings(color,rows,segments=12,at=null,rotate=null){
  const base=p.length/3;
  if(rotate)matrix.makeRotationFromEuler(euler.set(...rotate));
  col.setHex(color);
  for(let k=0;k<rows.length;k++){
   const [y,w,d,z=0,x=0]=rows[k];
   for(let i=0;i<segments;i++){
    const a=2*PI*i/segments;
    v.set(x+w*sin(a),y,z+d*cos(a));
    if(rotate)v.applyMatrix4(matrix);
    if(at)v.set(v.x+at[0],v.y+at[1],v.z+at[2]);
    p.push(v.x,v.y,v.z);rgb.push(col.r,col.g,col.b);
    if(k){const b=base+segments*k+i,c=base+segments*k+(i+1)%segments;ix.push(b-segments,c-segments,b,c-segments,c,b);}
   }
  }
 }
 function oval(color,x,y,z,w,h=w,d=w,rz=0,n=8){
  const rows=[];
  for(let i=-3;i<=3;i++){const a=i*PI/6;rows.push([h*sin(a),w*cos(a),d*cos(a)]);}
  rings(color,rows,n,[x,y,z],rz?[0,0,rz]:null);
 }
 function strip(c,points){
  const start=p.length/3;col.setHex(c);
  for(const pt of points){p.push(...pt);rgb.push(col.r,col.g,col.b);}
  for(let k=2;k<points.length;k++)ix.push(start,start+k-1,start+k);
 }
 function bake(name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  template[name]=g;p=[];rgb=[];ix=[];
 }
 // The upper body hinges at the waist.
 rings(pants,[[-.055,0,0],[-.048,.16,.10],[.074,.178,.116],[.16,.151,.106],[.167,0,0]]);
 
 bake('hips');
 rings(coat,[[-.084,0,0],[-.083,gown||role==='elder'?.163:.191,.127],[.012,.193,.131],
  [.119,width*(female?.75:.88),.107],[.251,width,.132,.006],
  [.369,width*1.05,.116],[.415,width*.96,.093],[.452,.079,.072],[.453,0,0]],18);
 rings(skin,[[.423,.067,.068],[.538,.054,.064],[.546,0,0]]);
 // Shirt front, contrasting notched lapels, brass snaps and pocket flaps.
 const trim=shade(coat,1.39);
 for(const s of [-1,1]){
  const tip=[0,.21,.146],inner=[0,.447,.081],outer=[s*.072,.445,.079];
  const mid=[s*.055,.362,.122],midIn=[0,.362,.129];
  strip(shirt,[inner,outer,mid,midIn]);strip(shirt,[midIn,mid,tip]);
 }
 for(const s of [-1,1]){
  const point=(x,y,z)=>[s*x,y,z];
  strip(trim,[point(.001,.202,.15),point(.048,.364,.128),point(.072,.447,.084),point(.119,.404,.103),point(.096,.363,.12),point(.125,.35,.116)]);
  if(role==='alex'||role==='david'){
   strip(shade(coat,.73),[point(.057,.284,.14),point(.133,.284,.114),point(.133,.249,.114),point(.095,.233,.132),point(.057,.249,.141)]);
   oval(brass,s*.098,.258,.132,.007,.007,.003);
  }
 }
 if(formal){
  const tie=ghost?0x861832:0x8a272a;
  strip(tie,[[0,.44,.099],[.022,.408,.12],[.011,.38,.141],[-.011,.38,.141],[-.022,.408,.12]]);
  strip(tie,[[.011,.38,.141],[.026,.279,.154],[0,.241,.16],[-.026,.279,.154],[-.011,.38,.141]]);
 }
 if(gown||role==='elder')for(let k=-6;k<=6;k++)oval(0xffefce,k*.012,.369+k*k*.0014,.128-k*k*.0013,.0075);
 for(let i=0;i<4;i++)oval(formal?0x9a815c:brass,0,.189-i*.079,[.132,.112,.129,.133][i],.007,.007,.005);
 if(!formal&&role!=='child'){
  rings(gown?0xe3cfac:leather,[[.025,.195,.133],[.058,.187,.131]],18);
  oval(brass,0,.041,.135,.027,.017,.004);
 }
 bake('chest');
 if(gown||role==='elder'){
  rings(pants,[[-.57,0,0],[-.565,.331,.284,.013],[-.532,.331,.281,.011],[-.225,.239,.19],[.025,.187,.141],[.118,.166,.109]],24);
  rings(trim,[[-.548,.332,.285,.013],[-.53,.331,.284,.012]],24);
  bake('skirt');
 }
 // Head origin just above the neck, eye line +.119.
 const lip=ghost?0x261822:female?0x853236:shade(skin,.55);
 const brow=old?shade(hair,.4):hair;
 rings(skin,[[0,.026,.037,.058],[.018,.055,.076,.025],[.05,female?.071:.081,.093,.012],
  [.092,.086,.103,.002],[.128,.088,.101],[.163,.09,.102,-.004],[.203,.078,.085,-.008],
  [.229,.046,.064,-.008],[.24,0,0,-.008]],20);
 for(const s of [-1,1]){
  oval(skin,s*.088,.095,-.005,.017,.032,.02);
  oval(shade(skin,.64),s*.094,.096,.008,.009,.02,.008);
  if(female&&!kid)oval(gown?0xfef4ef:brass,s*.094,.062,.008,.008,.011,.008);

 }
 // Nose bridge, alae, recessed nostrils and philtrum.
 rings(skin,[[.068,.008,.007,.099],[.077,.017,.018,.111],[.088,.015,.021,.112],[.131,.011,.011,.098],[.144,0,0,.092]]);
 for(const s of [-1,1]){
  oval(skin,s*.012,.078,.114,.011,.008,.011);
  oval(shade(skin,.27),s*.013,.074,.123,.005,.0024,.004);
  oval(lip,s*.011,.055,.104,.018,.005,.004,-s*.13);
 }
 // Dark hairline wraps around the ears. Each style changes the silhouette.
 const dark=shade(hair,.59),edge=shade(hair,1.36);
 rings(hair,[[.049,.06,.055,-.045],[.108,.091,.077,-.036],[.134,.093,.083,-.03],[.174,.095,.109,-.008],[.214,.083,.095,-.011],[.25,.05,.065,-.012],[.258,0,0]],18);
 if(style==='wave'||(style==='bun'&&role!=='nurse')||style==='part'){
  for(let i=-3;i<=3;i++)oval(i%2?edge:hair,i*.024,.211+i*.004,.066-Math.abs(i)*.009,.035,.036,.044,.52);
 }
 if(style==='wave'){
  for(const s of [-1,1])for(let k=0;k<6;k++)
   oval(k%2?hair:dark,s*(.081+.008*sin(k)),.163-k*.041,-.015+.021*cos(k),.038,.051,.063,.24*s);
  oval(hair,0,.065,-.084,.096,.125,.047);
 }
 if(style==='puff'||style==='twins'||style==='bun'){
  const puff=style==='puff',twins=style==='twins',size=puff?.104:twins?.058:.064;
  for(const s of twins?[-1,1]:[0]){
   const x=s*.096,y=twins?.176:puff?.219:.172,z=twins?-.043:-.109;
   oval(hair,x,y,z,size,size,size,0,14);
   for(let j=0;j<18;j++)oval(j%3?hair:edge,x+size*.79*sin(j*2.4),y+size*.81*cos(j*2.4),z+size*.36*sin(j*5.5),size*.36);
  }
 }
 if(['crew','fade'].includes(style)){
  for(let i=0;i<22;i++)oval(i%3?hair:edge,.079*sin(i*2.4),.204+.004*cos(4*i),-.006+.092*cos(i*2.4),.017,.021,.016);
  for(const s of [-1,1]){
   oval(hair,s*.068,.05,.043,.012,.04,.022,-s*.49);
   oval(hair,s*.017,.065,.104,.022,.005,.005,-s*.15);
  }
 }
 if(role==='nurse'){
  rings(0xf6f1e2,[[.196,.10,.115],[.271,.125,.109],[.272,0,0]]);
 }
 bake('head');
 for(const s of [-1,1]){
  const x=s*.035;
  oval(shade(skin,.45),x,0,.09,.025,.011,.009,s*.084);
  oval(ghost?0x190d19:0xefe3ce,x,-.001,.094,.019,.007,.008,s*.084);
  oval(ghost?0xdd4532:0x412723,x,-.001,.101,.006,.007,.003);
  oval(black,x,-.001,.103,.004,.005,.002);
  oval(0xfff5dc,x-.002,.0018,.105,.0016);
 }
 bake('eyes');
 for(const s of [-1,1])oval(brow,s*.036,0,.091,.028,female?.004:.006,.007,s*.128);
 bake('brows');
 oval(black,0,.047,.104,.028,.007,.004);
 
 oval(lip,0,.045,.105,.024,.0055,.005);
 if(['alex','david','father'].includes(role))oval(hair,0,.011,.090,.033,.013,.010);
 bake('jaw');
 for(const s of [-1,1]){
  rings(pants,[[-.448,.062,.068],[-.4,.078,.075],[-.16,.093,.099],[.005,.094,.092],[.047,0,0]]);
  bake('thigh'+s);
  oval(pants,0,0,0,.076,.075,.075);
  rings(pants,[[-.411,.064,.073],[-.365,.065,.078],[-.166,.071,.081,-.012],[0,.074,.074],[.04,0,0]]);
  bake('shin'+s);
  rings(leather,[[-.1,0,0],[-.099,.071,.146,.053],[-.073,.071,.146,.053],[-.047,.068,.133,.046],[-.006,.063,.069],[.025,.061,.067],[.031,0,0]]);
  rings(shade(leather,1.7),[[-.097,.071,.147,.053],[-.084,.072,.147,.053]]);
  bake('shoe'+s);
  rings(coat,[[-.34,0,0],[-.324,.055,.056],[-.198,.065,.069],[-.045,.075,.078],[.008,.07,.073],[.042,.042,.051],[.052,0,0]]);
  bake('sleeve'+s);
  const rolled=role==='david'||gown;
  rings(rolled?skin:coat,[[-.284,0,0],[-.279,.04,.042],[-.146,.053,.056],[-.06,.061,.062],[.008,.055,.055],[.038,0,0]]);
  const cy=rolled?-.061:-.263;
  rings(rolled?trim:formal?shirt:shade(coat,.7),[[cy,rolled?.065:.045,rolled?.065:.047],[cy+.04,rolled?.064:.048,rolled?.064:.047]]);
  bake('fore'+s);
  oval(skin,0,.009,0,.037,.064,.028);
  for(let j=0;j<4;j++){
   const l=j===3?.028:j===1?.046:.039;
   oval(skin,s*(j-1.5)*.016,-.03-l*.49,.006,.009,l,.012,.022*(j-1));
  }
  oval(skin,-s*.036,.003,.017,.014,.037,.016,-s*.47);
  if(role==='auctioneer'&&s===-1){
   rings(0x61311e,[[-.066,.014,.014],[.182,.014,.014]],10,[0,0,.021],[PI/2,0,0]);
   rings(0x653628,[[-.096,0,0],[-.095,.047,.047],[-.076,.047,.047],[-.069,.035,.035],[.069,.035,.035],[.076,.047,.047],[.095,.047,.047],[.096,0,0]],12,[0,0,.191]);
   rings(brass,[[-.022,.037,.037],[.022,.037,.037]],12,[0,0,.191]);
  }
  bake('hand'+s);
  if(s<0){
   oval(skin,0,.009,0,.037,.064,.028);
   oval(skin,.024,-.067,.006,.009,.058,.012);
   for(let j=0;j<3;j++)oval(skin,(j-1.5)*.016,-.029,.019,.011,.018,.023);
   oval(skin,.029,-.008,.026,.014,.037,.016,-.42);
   bake('point');
  }
 }
 return {height,width,template,material};
}

const limit=v=>Math.max(0,Math.min(1,v));
const ease=v=>{const u=limit(v);return u*u*(3-2*u);};
export function makeActor(T,role='witness'){
 if(!Object.hasOwn(clothes,role))role='witness';
 if(!cache.has(T))cache.set(T,new Map());
 const bank=cache.get(T);
 if(!bank.has(role))bank.set(role,sculpt(T,role));
 const {template,material,width,height}=bank.get(role);
 const root=new T.Group();root.name=role;
 const frame=new T.Group();root.add(frame);
 const size=height/1.78;
 frame.scale.set(size*(role==='passenger'?.82:1),size,size);
 function part(name,parent,x=0,y=0,z=0){
  const m=new T.Mesh(template[name],material);m.name=role+'.'+name;
  m.position.set(x,y,z);parent.add(m);
  return m;
 }
 const hips=part('hips',frame),chest=part('chest',hips,0,.09),head=part('head',chest,0,.483),
  eyes=part('eyes',head,0,.116),brows=part('brows',head,0,.14),jaw=part('jaw',head);
 const skirt=template.skirt&&part('skirt',hips);
 if(role==='child')head.scale.setScalar(1.25);
 const down=new T.Vector3(0,-1,0);
 const limbs=[-1,1].map(s=>{
  const thigh=part('thigh'+s,hips,s*.097),shin=part('shin'+s,thigh,0,-.426),shoe=part('shoe'+s,shin,0,-.41);
  const upper=part('sleeve'+s,chest,s*width,.38),fore=part('fore'+s,chest),hand=part('hand'+s,chest);
  // Solve shoulders and elbows in chest space. The elbow pole keeps the
  // wrists close together without folding the elbows through the ribs.
  const delta=new T.Vector3(),pole=new T.Vector3(),axis=new T.Vector3();
  function arm(x,y,z){
   delta.set(x,y,z).sub(upper.position);
   const length=Math.min(.628,Math.max(.06,delta.length()));
   delta.normalize();hand.position.copy(upper.position).addScaledVector(delta,length);
   const a=.312,b=.321;
   const h=(a*a-b*b+length*length)/(2*length);
   pole.set(s*.53,-1,-.64);
   pole.addScaledVector(delta,-pole.dot(delta)).normalize();
   fore.position.copy(upper.position).addScaledVector(delta,h).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-h*h)));
   upper.quaternion.setFromUnitVectors(down,axis.subVectors(fore.position,upper.position).normalize());
   fore.quaternion.setFromUnitVectors(down,axis.subVectors(hand.position,fore.position).normalize());
   hand.quaternion.copy(fore.quaternion);

   if(s<0&&role==='auctioneer')hand.rotation.set(0,0,0);
  }
  return {s,thigh,shin,shoe,hand,arm};
 });
 // Ground the half-kneel against the actor's actual baked boot and trouser
 // geometry. The leg chains are evaluated in pelvis-local metres: no world
 // matrix traversal, temporary geometry, or change to the scene root.
 const supportMatrix=new T.Matrix4();
 let lastKneel=-1,lastKneelY=0;
 function kneelSupport(){
  let minY=Infinity;
  for(const {thigh,shin,shoe} of limbs){
   supportMatrix.identity();
   for(const part of [thigh,shin,shoe]){
    part.updateMatrix();supportMatrix.multiply(part.matrix);
    const m=supportMatrix.elements,p=part.geometry.attributes.position.array;
    for(let i=0;i<p.length;i+=3)minY=Math.min(minY,m[1]*p[i]+m[5]*p[i+1]+m[9]*p[i+2]+m[13]);
   }
  }
  return .001-minY;
 }
 const seed=Object.keys(clothes).indexOf(role)*1.721;
 function pose(action='idle',t=0,talking=false,amount=1){
  const {sin,cos,abs,max}=Math;
  const p=limit(amount),u=ease(p*3.6),run=action==='run',move=run||action==='walk';
  const cycle=t*(run?9.8:6.18)+seed,stride=move?sin(cycle):0;
  const breathing=sin(t*2.79+seed),beat=sin(t*4.7+seed);
  const kneel=action==='kneel'?ease(p*1.8):0;
  const seated=action==='drive',grief=action==='mourn'||action==='pray',jolt=action==='recoil'?ease(p*8)*(1-.56*ease((p-.2)*3)):0;
  const bid=action==='bid'?ease((p-.04)*1.65):0;
  const strike=action==='hammer'?ease((p-.235)/.235)*(1-.47*ease((p-.51)*4)):0;
  // At heel strike the feet exchange support. Invert the two leg
  // lengths for each ankle to avoid pushing the shoe through the floor.
  const reach=(run?.404:skirt?.249:.316)*Math.asin(.975*stride)/1.347;
  const hipLevel=Math.sqrt(.829*.829-reach*reach);
  hips.position.y=(move?hipLevel+.099:.935+breathing*.002)-(seated?.435:0)-jolt*.065;
  hips.rotation.y=move?stride*.11:breathing*.012;
  if(skirt){
   skirt.rotation.set(-kneel*.52-(move?.055:0),0,stride*.06);
   // Gather the long hem as the pelvis descends; restore it on standing.
   skirt.scale.y=1-.32*kneel;
  }
  chest.position.y=.09+.003*breathing;
  chest.rotation.set((seated?.11:run?.23:.025)+.011*breathing+.14*strike+.19*kneel+(grief?.17*u:0)-jolt*.25,
   -.22*stride+(action==='turn'?1.17*u:0)-.11*bid,beat*.011+stride*.038+bid*.093);
  const speech=talking?(.5+.5*sin(t*21+sin(8*t)+seed))*(.72+.28*cos(11*t)):0;
  head.rotation.set(.03*beat+.055*speech+(grief?.39*u:0)+kneel*.19-.28*bid+.18*strike-.14*jolt,
   .071*sin(t*1.54+seed)+(action==='turn'?.71*u:action==='listen'?.35*beat:0)-.29*bid,
   .04*breathing+(action==='listen'?.18*u:0)+(role==='passenger'?.24*sin(t*.95):0));
  jaw.position.y=-.014*speech;
  jaw.scale.y=1+speech*.18;
  eyes.scale.y=role==='passenger'?1:grief?.12:1-.958*ease((cos(1.811*t+seed)-.982)/.018);
  brows.position.y=.139+.004*speech+jolt*.009+bid*.005-.006*(grief?u:0);
  for(const {s,thigh,shin,shoe,hand,arm} of limbs){
   const swing=s*stride;
   const legLift=move?max(0,s*cos(cycle)):0;
   const vertical=hipLevel-(run?.246:.10)*legLift;
   const knee=move?Math.acos(Math.min(1,(reach*reach+vertical*vertical-.426**2-.41**2)/(2*.426*.41))):
     seated?1.17:.024+jolt*.68;
   const hip=move?-Math.atan2(reach*s,vertical)-Math.atan2(.41*sin(knee),.426+.41*cos(knee)):
     seated?-1.38:-jolt*.36;
   // A forward supporting thigh and a rear knee with the toe tucked under.
   // A single shared knee angle put the rear boot through the floor. Blend
   // each leg independently while keeping both joint lengths unchanged.
   const flex=hip+(s>0?-1.59:-.05)*kneel;
   const bend=knee+((s>0?1.59:1.94)-.024)*kneel;
   thigh.rotation.set(flex,0,s*(.045+jolt*.09));
   shin.rotation.x=bend;
   shoe.rotation.set(-flex-bend+legLift*.44+kneel*kneel*(s<0?1.52:0),s*.09,0);
   const right=s<0;
   let x=s*(width+.054+.008*beat),y=-.218+.009*breathing,z=.109+.018*beat;
   if(move){
    z=(run?.14:.066)-swing*(run?.39:.32);
    y=(run?.13:-.185)-(run?.152:.025)*swing+.077*swing*swing;
   }else if(talking){
    y+=.055*(1+beat);z+=.067*(1+beat);
   }
   let target,weight=u;
   switch(action){
    case 'bid':
     target=right?[-.299+.011*sin(24*t),.994,.131]:[-.043,.451,.274];
     weight=right?bid:ease((p-.34)*3);break;
    case 'hammer':
     if(right){
      // Compensate for the auctioneer's forward weight on the downward blow.
      target=[-.23,.788-.55*strike,.222+.139*strike];
      weight=ease(p*7);
     }else target=[.24,.102,.389];break;
    case 'warn': if(right)target=[-.144,.525+.025*beat,.408];break;
    case 'plead':target=[s*.137,.276+.058*beat,.48];break;
    case 'reach':target=[s*.154,.389+.028*beat,.617];break;
    case 'recoil':target=[s*.22,.536,.372];weight=jolt;break;
    case 'cover':target=[s*.043,.599,.147];break;
    case 'point':if(right)target=[-.24,.45,.61];break;
    case 'kneel':target=[s*.17,.112,.35];weight=kneel;break;
    case 'wave':if(right)target=[-.359+.104*sin(t*7),.77,.28];break;
    case 'listen':if(!right)target=[.125,.57,.036];break;
    case 'mourn':target=right?[-.046,.509,.155]:[-.086,.19,.187];break;
    case 'pray':target=[s*.036,.343,.199];break;
    case 'drive':target=[s*.183,.253+s*.04*beat,.468];weight=1;break;
    case 'embrace':target=[s*.233,.403,.349];break;
   }
   if(target){x+=(target[0]-x)*weight;y+=(target[1]-y)*weight;z+=(target[2]-z)*weight;}
   if(right)hand.geometry=action==='point'?template.point:template['hand'+s];
   arm(x,y,z);
  }
  if(kneel>0){
   // Once the pose settles, dialogue can continue without re-scanning verts.
   if(lastKneel!==kneel){lastKneel=kneel;lastKneelY=kneelSupport();}
   hips.position.y=lastKneelY;
  }
 }
 pose();
 return {root,pose,height};
}

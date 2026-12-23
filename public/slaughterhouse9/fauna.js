// Four non-colliding animals in their own scene group. Positions are in meters
// along the street. Reuse each rig on both sides of the course.
export const wildlifeProfiles = [{"archetype_id":"SNAKE_RATTLER_01","species":"Diamondback Rattlesnake","class":"Reptile","biome":["Desert","Scrubland","Rocky"],"ai_behavior":"AMBUSH_DEFENSIVE","aggression_radius_m":4.5,"flee_speed_mps":2.1,"lod_poly_budgets":{"LOD0":14000,"LOD1":6500,"LOD2":1800,"LOD3":400},"audio_events":{"idle":"sfx_snake_slither_dry_01","alert":"sfx_rattlesnake_rattle_loop","attack":"sfx_snake_hiss_strike_02"},"pbr_variants":{"base_colors":["#8B7355","#5C4A32","#A39171","#3D3529"],"roughness_range":[0.35,0.58],"scale_multiplier":[0.85,1.35]}},{"archetype_id":"CANINE_COYOTE_01","species":"Coyote","class":"Mammal","biome":["Desert","Urban_Fringe","Forest"],"ai_behavior":"SCAVENGER_SKITTISH","aggression_radius_m":12.0,"flee_speed_mps":13.5,"lod_poly_budgets":{"LOD0":28000,"LOD1":12000,"LOD2":3200,"LOD3":800},"audio_events":{"idle":"sfx_coyote_pant_01","alert":"sfx_coyote_yip_bark_03","attack":"sfx_coyote_snarl_02"},"pbr_variants":{"base_colors":["#7A6A58","#5A4D41","#9C8E7E","#4A433C"],"roughness_range":[0.75,0.92],"scale_multiplier":[0.9,1.15]}},{"archetype_id":"AVIAN_CROW_01","species":"American Crow","class":"Bird","biome":["Urban","Forest","Farmland"],"ai_behavior":"FLOCK_EVASIVE","aggression_radius_m":15.0,"flee_speed_mps":11.0,"lod_poly_budgets":{"LOD0":9500,"LOD1":4000,"LOD2":1100,"LOD3":250},"audio_events":{"idle":"sfx_crow_caw_distant_01","alert":"sfx_crow_caw_alarm_04","attack":"sfx_wings_takeoff_burst"},"pbr_variants":{"base_colors":["#141416","#1C1D24","#0E0F12"],"roughness_range":[0.42,0.65],"scale_multiplier":[0.92,1.12]}},{"archetype_id":"AMPHIB_FROG_01","species":"American Bullfrog","class":"Amphibian","biome":["Swamp","Wetland"],"ai_behavior":"AMBIENT_HOP","aggression_radius_m":3.0,"flee_speed_mps":3.4,"lod_poly_budgets":{"LOD0":6800,"LOD1":2900,"LOD2":800,"LOD3":180},"audio_events":{"idle":"sfx_frog_ribbit_01","alert":"sfx_frog_croak_chorus","attack":"sfx_water_splash_small"},"pbr_variants":{"base_colors":["#4A6336","#314224","#637544"],"roughness_range":[0.18,0.38],"scale_multiplier":[0.75,1.3]}}];

export function roadside(T,streetRoot){
  const group=(parent,x=0,y=0,z=0)=>{
    const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
  };
  const base=group(streetRoot),colors=new Map();
  const bodies=[new T.SphereGeometry(.5,13,9),new T.SphereGeometry(.5,9,6),new T.SphereGeometry(.5,5,4),new T.TetrahedronGeometry(.55)];
  const orb=bodies[0],cone=new T.ConeGeometry(.5,1,7),rod=new T.CylinderGeometry(.45,.5,1,6);
  let roughness,coat;
  function piece(host,color,x,y,z,w,h,d,geometry=orb){
    const key=color+'-'+roughness;
    if(!colors.has(key))colors.set(key,new T.MeshStandardMaterial({color,roughness,flatShading:true}));
    const p=new T.Mesh(geometry,colors.get(key));p.position.set(x,y,z);p.scale.set(w,h,d);host.add(p);return p;
  }
  const ink=0x14151f,cream=0xf3d49a,amber=0xffae42;
  function rattler(root){
    const coils=[];
    for(let i=0;i<29;i++)coils.push(piece(root,coat[i%4],0,0,0,.152,.136,.173));
    const head=group(root),tail=group(root);
    piece(head,coat[0],0,0,0,.235,.155,.286);
    piece(head,cream,0,-.032,.077,.19,.087,.174);
    for(const sign of [-1,1])piece(head,ink,sign*.084,.032,.061,.042,.039,.044);
    for(let j=0;j<6;j++)piece(tail,j%2?cream:0x7e572d,0,j*.046,0,.086-j*.006,.075,.084-j*.006);
    return (t,alert,evade,side)=>{
      const lift=alert*(1-evade),swim=t*(2+evade*9);
      for(let j=0;j<coils.length;j++){
        const p=j/28,a=p*11.7+swim*.1,r=.39*(1-p*.6);
        const x=(1-evade)*Math.cos(a)*r+evade*(p-.5)*1.53;
        const z=(1-evade)*Math.sin(a)*r+evade*.12*Math.sin(12*p-swim);
        coils[j].position.set(side*x,.08+(1-evade)*p*.09+lift*.42*p**5,z);
      }
      head.position.copy(coils[28].position);head.rotation.y=side*(evade*1.61-.38);
      tail.position.copy(coils[0].position);tail.rotation.z=side*(.76+.22*Math.sin(t*48)*alert);
    };
  }
  function coyote(root){
    const body=group(root),head=group(body,0,.86,.53),tail=group(body,0,.56,-.48),legs=[];
    const fur=coat[2],gray=coat[1];
    piece(body,fur,0,.58,0,.405,.46,1.28);
    piece(body,gray,0,.702,-.036,.392,.252,1.07);
    piece(body,cream,0,.58,.423,.342,.453,.377);
    piece(body,fur,0,.73,.4,.334,.58,.378).rotation.x=.43;
    piece(head,fur,0,0,0,.37,.34,.427);
    piece(head,cream,0,-.06,.219,.214,.152,.308);
    piece(head,ink,0,-.027,.364,.094,.072,.077);
    piece(tail,gray,0,-.22,0,.184,.588,.224);piece(tail,ink,0,-.45,0,.122,.21,.135);
    for(const side of [-1,1]){
      piece(head,gray,side*.118,.196,-.05,.17,.283,.152,cone).rotation.z=-side*.22;
      piece(head,amber,side*.099,.031,.176,.053,.042,.051);
      piece(head,ink,side*.099,.034,.192,.022,.031,.026);
      for(const end of [-1,1]){
        const thigh=group(body,side*.129,.575,end*.354),knee=group(thigh,0,-.289,0);
        piece(thigh,fur,0,-.124,0,.141,.411,.189);
        piece(knee,cream,0,-.122,0,.086,.261,.093,rod);
        piece(knee,gray,0,-.249,.029,.104,.093,.165);
        legs.push([thigh,knee,side*end]);
      }
    }
    return(t,alert,evade,side)=>{
      const phase=t*(3+evade*10),stride=Math.max(evade,(1-alert)*.42);
      root.rotation.y=side*(-1.03+evade*3.86);
      body.position.y=.014*Math.sin(t*2)+evade*.06*Math.abs(Math.sin(phase));
      head.rotation.y=side*(.16+.68*alert)*(1-evade);
      head.rotation.x=.27-.31*alert;
      tail.rotation.x=.59+.24*Math.sin(t*3)+evade*.42;
      for(const [thigh,knee,sign] of legs){
        thigh.rotation.x=sign*stride*.74*Math.sin(phase);
        knee.rotation.x=stride*.87*Math.max(0,sign*Math.cos(phase));
      }
    };
  }
  function crow(root){
    const body=group(root),head=group(body,0,.273,.155),wings=[];
    piece(body,coat[1],0,.202,0,.214,.259,.544).rotation.x=-.18;
    piece(head,ink,0,.055,.018,.222,.22,.237);
    piece(head,0x363545,0,.038,.178,.112,.176,.091,cone).rotation.x=Math.PI/2;
    piece(body,ink,0,.13,-.285,.194,.045,.37).rotation.x=-.16;
    for(const side of [-1,1]){
      piece(head,amber,side*.089,.075,.071,.025,.024,.026);
      piece(body,ink,side*.043,.084,0,.026,.172,.025,rod);
      const shoulder=group(body,side*.064,.24,.019),elbow=group(shoulder,side*.285,0,0);
      piece(shoulder,coat[0],side*.144,0,0,.37,.077,.243);
      for(let n=0;n<5;n++)piece(elbow,n%2?coat[2]:coat[1],side*(.159-n*.016),0,-.04*n,.383,.045,.086).rotation.y=side*.074*n;
      wings.push([shoulder,elbow,side]);
    }
    return(t,alert,evade,side)=>{
      root.rotation.y=side*(-.82+3.68*evade);
      body.rotation.z=side*.45*Math.sin(evade*Math.PI);
      head.rotation.y=side*(.59*alert+.18*Math.sin(t*4));
      body.rotation.x=-.21*evade;
      body.position.y=.037*evade*Math.sin(t*11);
      for(const [arm,tip,sign] of wings){
        arm.rotation.y=sign*1.48*(1-evade);
        arm.rotation.z=sign*(evade*.99*Math.sin(11*t)-.18*(1-evade));
        tip.rotation.z=sign*.44*Math.sin(t*11-.87)*evade;
      }
    };
  }
  function frog(root){
    const body=group(root),feet=[];
    piece(body,coat[0],0,.15,0,.36,.24,.48);
    piece(body,coat[2],0,.22,.17,.355,.175,.255);
    const sac=piece(body,0xeace79,0,.156,.26,.17,.115,.154);
    for(const side of [-1,1]){
      piece(body,coat[1],side*.107,.294,.165,.091,.101,.106);
      piece(body,amber,side*.109,.311,.192,.077,.066,.087);
      piece(body,ink,side*.109,.315,.226,.059,.019,.021);
      const foot=group(body,side*.135,.125,-.088);
      piece(foot,coat[2],side*.047,0,-.018,.13,.146,.288).rotation.y=-side*.45;
      piece(foot,coat[1],side*.056,-.08,-.084,.105,.075,.32).rotation.y=side*.16;
      piece(body,coat[0],side*.158,-.001+.086,.16,.081,.181,.067).rotation.z=side*.31;
      feet.push(foot);
    }
    return (t,alert,evade,side,u)=>{
      const swell=.5+.5*Math.sin(t*8.1);
      sac.scale.set(.17+.092*swell,.115+.11*swell,.154+.095*swell);
      const idlePhase=(t*1.45)%3;
      const phase=u?(u*2.13)%1:Math.min(1,idlePhase);
      const hop=4*phase*(1-phase)*(u?1:.42);
      body.position.y=.28*hop;
      body.rotation.x=u?.46*(phase-.5):.085*swell;
      root.rotation.y=side*(-.44+evade*2.79);
      for(const foot of feet)foot.rotation.x=-.89*hop;
    };
  }
  // The dry-wash beats are staged against the wet KC curb. The alert sound
  // belongs to the scene, while each individual AI checks its own radius.
  const starts=[22,52,95,140], shoulders=[3.94,-4.24,4.06,-3.96];
  const rigs=[rattler,coyote,crow,frog].map((build,i)=>{
    const profile=wildlifeProfiles[i],variant=profile.pbr_variants,root=group(base);
    root.name=profile.species;
    root.userData.profile=profile;
    root.visible=false;
    coat=variant.base_colors;
    roughness=[.38,.86,.48,.26][i];
    if(i===0)coat=coat.map(color=>new T.Color(color).multiplyScalar(.92).getHex());
    const pose=build(root),parts=[];
    root.traverse(part=>{if(part.geometry===orb)parts.push(part);});
    return {root,pose,parts,cycle:-1,lod:-1};
  });
  let lastDistance=-1;
  function update(s,dt){
    const t=s.time||0,d=s.distance||0;
    const step=Math.min(.1,Math.max(0,dt||0));
    for(let i=0;i<4;i++){
      const r=rigs[i],profile=wildlifeProfiles[i];
      const cycle=Math.max(0,Math.floor((d-starts[i]+16)/177)),at=starts[i]+cycle*177;
      if(cycle!==r.cycle||d<lastDistance){
        r.cycle=cycle;r.state=0;r.alert=0;r.avoid=0;r.signaled=false;r.alarm=false;
        const [lo,hi]=profile.pbr_variants.scale_multiplier;
        r.root.scale.setScalar(i===0?1.18:lo+(hi-lo)*(.62+.11*(cycle%4)));
      }
      const ahead=at-d;
      r.root.visible=ahead<48&&ahead> -16&&at<700;
      if(!r.root.visible)continue;
      const x=shoulders[i],side=Math.sign(x);
      const separation=Math.hypot(x-s.x,ahead);
      const lod=separation<8?0:separation<18?1:separation<30?2:3;
      if(lod!==r.lod){
        for(const part of r.parts)part.geometry=bodies[lod];
        r.lod=lod;r.root.userData.lod=lod;
      }
      if(s.phase==='play'){
        const sounds=profile.audio_events;
        if(!r.state&&separation<=profile.aggression_radius_m)r.state=1;
        if(!r.signaled&&(r.state||ahead<3)){
          r.signaled=true;
          s.onWildlife?.(i===3?sounds.idle:i===2?sounds.attack:sounds.alert);
        }
        if(r.state)r.alert=Math.min(1,r.alert+step*(i===2?12:i===0?5:3));
        if(r.state===1&&r.alert>=1)r.state=2;
        if(r.state===2)r.avoid+=step;
        if(i===2&&r.avoid>.18&&!r.alarm){r.alarm=true;s.onWildlife?.(sounds.alert);}
      }
      const f=Math.min(1,r.avoid*4),travel=r.avoid*profile.flee_speed_mps;
      const lateral=i===0?.91:i===1?.32:i===2?.22:.67,climb=i===2?.71:0;
      const dx=travel*lateral, height=climb*travel;
      if(dx>4.7||height>10){r.root.visible=false;continue;}
      const ground=.01+.235*Math.min(1,Math.max(0,(Math.abs(x)+dx-4.93)/.31));
      r.root.position.set(x+side*dx,ground+height,-ahead-travel*Math.sqrt(1-lateral*lateral-climb*climb));
      r.pose(t,r.alert,f,side,r.avoid);
    }
    lastDistance=d;
  }
  return {update,dispose(){
    streetRoot.remove(base);
    for(const geom of [...bodies,cone,rod])geom.dispose();
    for(const mat of colors.values())mat.dispose();
    colors.clear();base.clear();
  }};
}

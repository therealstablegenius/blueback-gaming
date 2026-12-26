// Original low-poly fleet and fictional scenery; no maps or real aircraft systems.
import * as T from '../casino-floor/three.module.js';
import {supportStatus} from './mobility-core.js';
import {createBluehavenTier,createRoadrunnerTier,createBreakwaterTier,createTidewayTier} from './arsenal-models.js';
import {watchMobilityGraphics} from './mobility-graphics.js';
import {createMobilityStation,updateMobilityStation} from './mobility-station.js';
const mat=(color,roughness=.7,metalness=.2,emissive=0)=>new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?0.7:0});
const part=(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);g.add(a);return a};
const box=(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(g,new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
const oval=(g,m,x,y,z,w,h,d)=>{const a=part(g,new T.SphereGeometry(1,12,8),m,x,y,z);a.scale.set(w,h,d);return a};
const tube=(g,m,x,y,z,r1,r2,l,rx=0,rz=0)=>part(g,new T.CylinderGeometry(r1,r2,l,10),m,x,y,z,rx,0,rz);
const loop=(g,m,x,y,z,r,t=.1,rx=0)=>part(g,new T.TorusGeometry(r,t,6,24),m,x,y,z,rx);
const wing=(g,m,x,y,z,w,d,sign=1)=>{const pts=new T.Shape();pts.moveTo(0,0);pts.lineTo(sign*w,-d*.65);pts.lineTo(sign*w*.8,-d);pts.lineTo(0,-d*.65);pts.closePath();const geo=new T.ExtrudeGeometry(pts,{depth:.12,bevelEnabled:false});geo.rotateX(-Math.PI/2);return part(g,geo,m,x,y,z)};
// Keep the original standard display mesh for Garden callers. Only mobility
// operations request the explicit higher/lower geometry tiers.
export function aircraft(c,detail='standard'){
 // The former locker concept is now used directly by all three display paths.
 if(c.id==='bluehaven')return createBluehavenTier(detail);
 if(c.id==='roadrunner')return createRoadrunnerTier(detail);
 if(c.id==='breakwater')return createBreakwaterTier(detail);
 if(c.id==='tideway')return createTidewayTier(detail);
 const detailed=detail==='detailed',reduced=detail==='reduced';
 const ellipsoid=(...args)=>{const [g,m,x,y,z,w,h,d]=args;
  const a=part(g,new T.SphereGeometry(1,detailed?24:reduced?8:12,detailed?14:reduced?5:8),m,x,y,z);a.scale.set(w,h,d);return a};
 const cylinder=(g,m,x,y,z,r1,r2,l,rx=0,rz=0)=>part(g,new T.CylinderGeometry(r1,r2,l,detailed?20:reduced?6:10),m,x,y,z,rx,0,rz);
 const duct=(g,m,x,y,z,r,t=.1,rx=0)=>part(g,new T.TorusGeometry(r,t,detailed?8:reduced?4:6,detailed?32:reduced?10:24),m,x,y,z,rx);
 const variant=detail!=='standard';
 const g=new T.Group(),shell=mat(c.paint,.45,.44),dark=mat(0x202f35,.78,.15),glass=mat(0x6ab2c9,.22,.35),light=mat(0x85e4d4,.4,.2,0x52cbb2);g.userData.spin=[];g.userData.wheels=[];g.userData.survey=[];
 const spinner=(x,y,z,r)=>{const q=new T.Group();q.position.set(x,y,z);g.add(q);box(q,dark,0,0,0,r*2,.07,.14);box(q,light,0,0,0,.12,.07,r*2);g.userData.spin.push(q);return q};
 // Fictional decorative rotary inserts in a vertical ring; the horizontal
 // lift spinners keep their existing Y axis. Both LODs share the pivot.
 const ringSpinner=(x,y,z,r)=>{const q=new T.Group();q.position.set(x,y,z);q.userData.spinAxis='z';g.add(q);box(q,light,0,0,0,.13,r*2,.10);box(q,dark,0,0,0,r*2,.13,.10);g.userData.spin.push(q);return q};
 const wings=(w,d,y=0)=>{wing(g,shell,0,y,.4,w,d,1);wing(g,shell,0,y,.4,w,d,-1)};
 switch(c.style){
 case 'jet':case 'delta':case 'cargo':
  // Original fixed-wing relief/escort display art. These are stylized scene
  // shapes only; use the legacy standard tier in Garden and one canonical
  // detailed/reduced pair in the locker and arcade operations.
  if(variant&&['zephyr','aster','solstice','cloudline','kite'].includes(c.id)){
   const named=(suffix,node)=>{node.name=c.id+'-'+suffix;return node};
   const panel=(suffix,material,points,sign,y,depth)=>{
    const shape=new T.Shape();
    points.forEach(([x,z],i)=>i?shape.lineTo(sign*x,-z):shape.moveTo(sign*x,-z));
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});geo.rotateX(-Math.PI/2);
    return named(suffix,part(g,geo,material,0,y,0));
   };
   const sides=[['left',-1],['right',1]],amber=mat(0xe8ae68,.59,.26),ivory=mat(0xe6dfcc,.63,.18);
   if(c.id==='zephyr'){
    named('hull',ellipsoid(g,shell,0,0,0,.60,.48,3.02));
    named('canopy',ellipsoid(g,glass,0,.43,-1.04,.38,.29,.94));
    for(const [side,sign] of sides){
     panel(side+'-wing',shell,[[.34,-1.16],[1.48,-.61],[3.16,.49],[3.02,.91],[1.08,1.11],[.34,.81]],sign,-.04,.13);
     panel(side+'-tip',light,[[2.77,.29],[3.16,.49],[3.02,.91],[2.65,.95]],sign,.10,.035);
     panel(side+'-tail',dark,[[.24,1.83],[1.26,2.18],[1.36,2.62],[.24,2.54]],sign,.01,.10);
     named(side+'-crest',box(g,shell,sign*.47,.40,2.12,.15,.87,.64,0,0,-sign*.27));
     if(detailed){box(g,dark,sign*.95,.11,.39,.78,.04,.12,0,sign*.17);box(g,light,sign*.47,.48,2.31,.12,.15,.14);}
    }
   }else if(c.id==='aster'){
    named('hull',ellipsoid(g,shell,0,0,.08,.82,.51,2.68));
    named('canopy',ellipsoid(g,glass,0,.45,-.87,.45,.30,.73));
    for(const [side,sign] of sides){
     panel(side+'-wing',shell,[[.45,-1.23],[1.57,-.89],[3.46,-.08],[2.84,1.16],[1.94,.82],[1.40,1.47],[.45,1.42]],sign,-.07,.16);
     panel(side+'-inlay',amber,[[1.39,-.76],[2.66,-.24],[2.51,.07],[1.38,-.30]],sign,.100,.035);
     named(side+'-crest',box(g,dark,sign*.82,.56,1.74,.20,1.17,.82,0,0,-sign*.24));
     if(detailed){box(g,ivory,sign*1.92,.12,.44,.44,.04,.10,0,sign*.33);box(g,shell,sign*.52,.28,1.41,.52,.11,.69);box(g,amber,sign*.88,.98,1.80,.14,.14,.29);}
    }
   }else if(c.id==='solstice'){
    named('hull',ellipsoid(g,shell,0,-.04,-.16,.47,.43,3.20));
    named('canopy',ellipsoid(g,glass,0,.31,-1.43,.31,.23,.78));
    for(const [side,sign] of sides){
     panel(side+'-wing',shell,[[.18,-2.08],[3.44,1.49],[2.86,1.81],[.24,1.75]],sign,-.08,.105);
     panel(side+'-inlay',light,[[.83,-1.39],[2.89,.85],[2.67,1.04],[.64,-1.13]],sign,.04,.035);
     if(detailed){box(g,dark,sign*.82,.08,.96,.86,.045,.12,0,-sign*.25);box(g,amber,sign*2.58,.06,1.61,.30,.04,.12);}
    }
    named('center-crest',box(g,dark,0,.53,1.86,.17,1.23,.80,0,0,0));
    if(detailed)box(g,light,0,1.05,2.07,.18,.09,.26);
   }else if(c.id==='cloudline'){
    named('hull',ellipsoid(g,shell,0,0,0,1.17,.88,3.52));
    named('canopy',ellipsoid(g,glass,0,.45,-2.29,.75,.39,.64));
    for(const [side,sign] of sides){
     panel(side+'-wing',shell,[[.77,-.74],[2.18,-.51],[4.77,.21],[4.66,.72],[2.16,1.00],[.77,.77]],sign,.37,.17);
     panel(side+'-tip',amber,[[4.01,.00],[4.77,.21],[4.66,.72],[3.94,.81]],sign,.55,.04);
     panel(side+'-tail',shell,[[.40,2.13],[1.92,2.58],[1.72,3.11],[.40,2.97]],sign,.49,.13);
     named(side+'-relief-band',box(g,ivory,sign*1.02,.07,.14,.17,.23,1.65));
     if(detailed){box(g,amber,sign*1.02,.28,.23,.13,.12,1.48);box(g,dark,sign*2.31,.32,.45,.73,.19,.90);box(g,glass,sign*.90,.48,-2.03,.12,.23,.41);}
    }
    named('center-crest',box(g,shell,0,.88,2.56,.22,1.36,.91));
    named('cargo-inlay',box(g,ivory,0,.27,3.13,.70,.43,.14));
    if(detailed)box(g,amber,0,1.43,2.68,.23,.13,.32);
   }else if(c.id==='kite'){
    // Uncrewed fictional survey craft: no pilot glass, original animated
    // optical jewel driven by the same decorative survey clock in both tiers.
    named('hull',ellipsoid(g,shell,0,0,-.07,.48,.36,1.65));
    for(const [side,sign] of sides){
     panel(side+'-wing',shell,[[.25,-.90],[1.32,-.38],[2.51,.26],[2.15,1.02],[.89,.73],[.25,1.16]],sign,-.07,.12);
     panel(side+'-inlay',amber,[[1.11,-.35],[2.05,.09],[1.82,.33],[.99,-.08]],sign,.06,.035);
     named(side+'-tip',box(g,light,sign*2.16,.10,.68,.22,.09,.34,0,sign*.4));
     if(detailed){box(g,dark,sign*.65,.10,.40,.65,.04,.10,0,sign*.15);box(g,shell,sign*.52,.16,.80,.30,.18,.40);}
    }
    const survey=new T.Group();survey.position.set(0,.29,-.46);named('survey-jewel',survey);g.add(survey);g.userData.survey.push(survey);
    named('survey-housing',box(survey,dark,0,.16,0,.47,.34,.43));
    named('survey-face',part(survey,new T.OctahedronGeometry(.19,detailed?1:0),glass,0,.21,-.25));
    if(detailed){box(g,ivory,0,.34,.67,.23,.05,.48);box(survey,light,0,.37,.02,.24,.05,.12);}
   }
   break;
  }
  const cargo=c.style==='cargo',uncrewed=variant&&c.id==='kite',wide=variant&&c.id==='aster';
  ellipsoid(g,shell,0,0,0,cargo?1.1:wide?.85:uncrewed?.44:.65,uncrewed?.38:.6,cargo?3.7:uncrewed?1.95:3.1);
  ellipsoid(g,glass,0,uncrewed?.28:.48,uncrewed?-.6:-1.1,uncrewed?.24:.45,uncrewed?.15:.38,uncrewed?.36:.8);
  wings(cargo?4.8:uncrewed?2.3:wide?3.6:c.style==='delta'?3.5:3.1,uncrewed?1.8:2.8,.05);
  for(const x of [-.8,.8]){
   ellipsoid(g,dark,x,-.1,uncrewed?.6:1.0,uncrewed?.18:.35,uncrewed?.18:.35,uncrewed?.55:1.15);
   box(g,shell,x,uncrewed?.35:.65,uncrewed?1.0:2.0,.18,uncrewed?.55:wide?1.45:1.2,uncrewed?.5:.85,0,0,x*.25);
   box(g,light,x,-.15,uncrewed?1.1:2.0,.18,.16,.1);
   if(detailed){box(g,dark,x,.13,.55,.28,.05,.85);box(g,light,Math.sign(x)*(cargo?3.3:uncrewed?1.6:2.1),.17,1.3,.18,.055,.42)}
  }
  break;
 case 'rotor':case 'tandem': {
  // Original relief-aircraft art, shared by both operation and locker LODs.
  // Wren is a compact rescue cabin; Orchid is a high-volume tandem carrier.
  // These are decorative scene shapes, not airframe or mechanical designs.
  if(variant){
   const named=(name,node)=>{node.name=name;return node};
   if(c.id==='wren'){
    named('wren-cabin',ellipsoid(g,shell,0,.02,-.48,1.12,.90,1.85));
    named('wren-canopy',ellipsoid(g,glass,0,.21,-1.57,.82,.55,.79));
    named('wren-tail',box(g,shell,0,.05,1.83,.43,.46,2.55));
    named('wren-fin',box(g,shell,0,.47,3.14,.19,.95,.71,0,0,-.08));
    named('wren-roof',box(g,dark,0,.85,-.17,.70,.30,.81));
    named('wren-lift-emblem',spinner(0,1.12,-.17,2.65));
    for(const [side,sign] of [['left',-1],['right',1]]){
     named('wren-'+side+'-runner',box(g,dark,sign*.89,-.94,-.39,.18,.15,2.94));
     named('wren-'+side+'-rescue-stripe',box(g,light,sign*.99,-.20,-.33,.10,.16,.92));
     if(detailed){
      box(g,dark,sign*.76,-.66,-.80,.12,.57,.16,0,0,sign*.24);
      box(g,dark,sign*.76,-.66,.50,.12,.57,.16,0,0,sign*.24);
      box(g,glass,sign*.91,.22,-.15,.09,.46,.76);
      box(g,shell,sign*1.04,.07,.65,.14,.47,.25);
      box(g,light,sign*.83,-.86,-1.80,.18,.10,.12);
     }
    }
    if(detailed){box(g,light,0,.95,.32,.39,.09,.13);box(g,dark,0,.18,2.96,.32,.15,.46);}
   }else{
    named('orchid-cargo-cabin',ellipsoid(g,shell,0,.04,.11,1.41,1.07,2.87));
    named('orchid-canopy',ellipsoid(g,glass,0,.30,-2.21,.99,.51,.80));
    named('orchid-aft-loading-panel',box(g,dark,0,-.19,2.80,1.63,1.05,.18,.16));
    named('orchid-front-crown',box(g,shell,0,.99,-1.52,.85,.45,.93));
    named('orchid-aft-crown',box(g,shell,0,1.08,1.94,1.08,.54,.98));
    named('orchid-front-lift-emblem',spinner(0,1.31,-1.52,2.72));
    named('orchid-aft-lift-emblem',spinner(0,1.45,1.94,2.72));
    for(const [side,sign] of [['left',-1],['right',1]]){
     named('orchid-'+side+'-sponson',box(g,dark,sign*1.26,-.51,.38,.40,.47,2.85));
     named('orchid-'+side+'-cargo-stripe',box(g,light,sign*1.22,.03,.35,.10,.16,2.25));
     if(detailed){
      for(const z of [-.83,.15,1.13])box(g,glass,sign*1.26,.37,z,.08,.39,.62);
      box(g,shell,sign*1.29,-.20,.35,.19,.27,1.72);
      box(g,light,sign*.94,-.66,2.66,.16,.12,.12);
     }
    }
    if(detailed){box(g,light,0,.47,2.91,.67,.10,.08);box(g,dark,0,-.74,.50,1.04,.13,1.65);}
   }
   break;
  }
  ellipsoid(g,shell,0,0,-.2,1.25,.95,2.3);ellipsoid(g,glass,0,.2,-1.3,.95,.58,.85);box(g,shell,0,0,2.4,.45,.45,3.1);
  for(const x of [-.95,.95])box(g,dark,x,-1,0,.14,.14,3.2);
  spinner(0,1.05,c.style==='tandem'?-1:0,3);if(c.style==='tandem')spinner(0,1.1,1.6,2.7);else box(g,shell,0,.6,3.6,.18,1.1,.7);
  if(detailed){for(const x of [-1.14,1.14]){box(g,glass,x,.25,.05,.07,.44,.94);box(g,dark,x,-.28,.05,.09,.11,1.3);box(g,light,x,-.49,.25,.09,.13,.45)}}
  break;
 }
 case 'wing':case 'glider':case 'canopy': {
  // Original personal-flyer art only: three deliberately different wing
  // profiles. Both inspection/operation LODs preserve the silhouettes;
  // headquarters callers retain the unchanged standard display geometry.
  if(variant){
   const named=(name,node)=>{node.name=name;return node};
   // Sculpted flat decorative panels in fictional scene units, not airfoil
   // specifications. A shared mirror operation keeps the art symmetric.
   const panel=(name,material,points,sign,y,depth)=>{
    const shape=new T.Shape();
    points.forEach(([x,z],i)=>i?shape.lineTo(sign*x,-z):shape.moveTo(sign*x,-z));
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});
    geo.rotateX(-Math.PI/2);
    return named(name,part(g,geo,material,0,y,0));
   };
   if(c.style==='wing'){
    named('petal-hull',ellipsoid(g,shell,0,-.03,0,.37,.32,1.19));
    named('petal-seat',box(g,dark,0,.30,.14,.40,.20,.62));
    box(g,glass,0,.24,-.63,.34,.16,.25,-.23);
    for(const [side,sign] of [['left',-1],['right',1]]){
     panel('petal-'+side+'-wing',shell,[[.24,-.75],[1.18,-.52],[2.12,.12],[2.32,.56],[1.7,1.18],[.8,1.02],[.24,.45]],sign,.06,.10);
     panel('petal-'+side+'-tip',light,[[1.9,.16],[2.12,.12],[2.32,.56],[2.05,.81]],sign,.164,.035);
     if(detailed){box(g,dark,sign*.88,.18,.36,.09,.045,.92,0,-sign*.45);box(g,light,sign*1.39,.18,.69,.24,.04,.10,0,sign*.25)}
    }
   }else if(c.style==='glider'){
    named('veil-hull',ellipsoid(g,shell,0,-.025,0,.34,.30,1.53));
    named('veil-canopy',ellipsoid(g,glass,0,.25,-.40,.24,.17,.50));
    box(g,dark,0,-.19,.54,.38,.16,.60);
    for(const [side,sign] of [['left',-1],['right',1]]){
     panel('veil-'+side+'-wing',shell,[[.25,-.46],[1.15,-.34],[3.55,.14],[3.60,.43],[2.05,.50],[.25,.22]],sign,.045,.075);
     panel('veil-'+side+'-tail',dark,[[.16,.92],[.96,1.14],[1.12,1.43],[.16,1.40]],sign,.12,.075);
     box(g,light,sign*3.52,.135,.28,.12,.04,.18);
     if(detailed){box(g,light,sign*2.22,.132,.32,.32,.035,.12,0,-sign*.13);box(g,dark,sign*.65,.13,-.11,.35,.035,.09)}
    }
   }else{
    named('drift-keel',ellipsoid(g,shell,0,-.22,0,.46,.38,1.30));
    named('drift-seat',box(g,dark,0,.22,.23,.52,.27,.65));
    box(g,glass,0,.25,-.48,.41,.24,.16,-.20);
    for(const [side,sign] of [['left',-1],['right',1]]){
     named('drift-'+side+'-spar',box(g,dark,sign*.52,.43,0,.095,1.27,.095,0,0,-sign*.38));
     panel('drift-'+side+'-wing',shell,[[.08,-.71],[.86,-.71],[2.17,-.30],[2.32,.44],[1.65,.93],[.08,.72]],sign,1.00,.12);
     box(g,light,sign*1.86,1.14,.20,.36,.055,.21,0,sign*.23);
     if(detailed){box(g,dark,sign*.85,1.145,.32,.10,.04,.71,0,-sign*.18);box(g,light,sign*.35,-.28,-.85,.12,.06,.22)}
    }
    box(g,shell,0,1.064,0,.22,.12,1.43);
   }
   break;
  }
  ellipsoid(g,shell,0,0,0,.35,.45,1.45);wings(c.style==='glider'?3.5:2.3,c.style==='canopy'?2.3:1.6,c.style==='canopy'?.8:0);
  box(g,dark,0,-.45,0,.7,.4,.8);
  if(detailed){box(g,glass,0,.23,-.35,.38,.24,.4);for(const x of [-1.35,1.35])box(g,light,x,.11,.62,.20,.06,.36)}
  if(c.style==='canopy')for(const x of [-.7,.7])box(g,dark,x,.25,0,.08,1.1,.08);break;
 }
 case 'bike':case 'sled':case 'board':case 'trike':
  // Operation and inspection silhouettes distinguish the four original
  // personal flyers at either tier. These are fictional decorative shapes,
  // not functional mechanisms. Leave the Garden's standard art intact.
  if(variant){
   const named=(name,node)=>{node.name=name;return node};
   if(c.style==='bike'){
    named('spark-spine',ellipsoid(g,shell,0,.04,0,.39,.38,1.30));
    named('spark-saddle',box(g,dark,0,.46,.38,.48,.18,.66));
    box(g,shell,0,.53,-.69,.20,.54,.20,-.22);
    named('spark-grip',box(g,dark,0,.83,-.64,.96,.095,.13));
    for(const [side,x] of [['left',-.60],['right',.60]]){
     named('spark-'+side+'-fairing',ellipsoid(g,dark,x,-.08,.28,.23,.21,.84));
     box(g,light,x,.13,.36,.12,.055,.64);
     if(detailed)box(g,shell,x,-.13,-.38,.28,.15,.32);
    }
    if(detailed)box(g,glass,0,.65,-.92,.32,.17,.24);
   }else if(c.style==='board'){
    named('humming-deck',ellipsoid(g,shell,0,.01,0,.50,.17,1.36));
    box(g,dark,0,.15,0,.62,.12,1.55);
    for(const [side,x] of [['left',-1.06],['right',1.06]]){
     box(g,shell,x*.63,.02,0,.65,.16,.28);
     named('humming-'+side+'-ring',duct(g,shell,x,0,0,.58,.14,Math.PI/2));
     named('humming-'+side+'-insert',spinner(x,.055,0,.45));
     if(detailed)box(g,light,x,.14,.46,.25,.08,.17);
    }
    if(detailed){box(g,light,0,.24,-.60,.36,.05,.16);box(g,light,0,.24,.60,.36,.05,.16)}
   }else if(c.style==='trike'){
    ellipsoid(g,shell,0,.10,0,.54,.38,1.20);
    named('lark-seat',box(g,dark,0,.53,.34,.55,.21,.66));
    box(g,glass,0,.66,-.51,.50,.24,.19,-.22);
    named('lark-front-pod',ellipsoid(g,shell,0,-.15,-1.16,.39,.27,.57));
    box(g,light,0,.04,-1.52,.25,.10,.12);
    for(const [side,x] of [['left',-.97],['right',.97]]){
     named('lark-'+side+'-pod',ellipsoid(g,dark,x,-.10,.63,.36,.25,.73));
     box(g,shell,x*.54,-.02,.42,.82,.20,.32);
     box(g,light,x,.14,.77,.19,.07,.40);
     if(detailed)box(g,shell,x,.15,.28,.37,.08,.42);
    }
   }else{
    named('comet-shell',ellipsoid(g,shell,0,-.01,0,.55,.25,1.85));
    named('comet-canopy',ellipsoid(g,glass,0,.25,-.48,.36,.16,.71));
    for(const [side,x] of [['left',-.77],['right',.77]]){
     named('comet-'+side+'-skid',ellipsoid(g,dark,x,-.11,.17,.24,.17,1.30));
     box(g,light,x,.08,.28,.12,.06,1.32);
     if(detailed)box(g,shell,x,.10,1.13,.33,.13,.38);
    }
    box(g,shell,0,.17,1.36,1.26,.12,.35);
    if(detailed)box(g,light,0,.25,1.36,.62,.06,.12);
   }
   break;
  }
  ellipsoid(g,shell,0,0,0,.47,.32,1.5);box(g,dark,0,.3,.2,.45,.22,.6);
  for(const x of [-.75,.75]){ellipsoid(g,dark,x,-.05,.15,.3,.21,.95);box(g,light,x,-.05,1,.23,.14,.1)}
  if(c.style==='trike')ellipsoid(g,shell,0,-.24,-1.1,.36,.27,.36);if(c.style==='board')box(g,shell,0,-.28,0,1.65,.15,2.5);
  if(detailed){for(const x of [-.7,.7]){box(g,light,x,.15,-.22,.12,.06,.62);box(g,shell,x,.08,-.65,.40,.12,.29)}box(g,glass,0,.39,-.38,.38,.15,.29)}
  break;
 case 'pod':case 'ring':case 'twin':
  // Original halo silhouettes use the existing PBR palette and arcade
  // animation clock. These ornamental shapes are not functional designs.
  // Garden callers continue to receive the standard display below.
  if(variant){
   const named=(name,node)=>{node.name=name;return node};
   if(c.style==='pod'){
    named('arc-capsule',ellipsoid(g,shell,0,-.08,-.20,.64,.52,1.36));
    named('arc-canopy',ellipsoid(g,glass,0,.38,-.61,.49,.34,.64));
    named('arc-halo',duct(g,shell,0,.47,1.04,.91,.15));
    named('arc-halo-insert',ringSpinner(0,.47,1.07,.66));
    for(const [side,sign] of [['left',-1],['right',1]]){
     named('arc-'+side+'-brace',box(g,dark,sign*.61,.09,.67,.16,.26,.72,0,sign*.25,-sign*.25));
     if(detailed)box(g,light,sign*.54,.39,-.20,.09,.08,.52);
    }
    box(g,light,0,-.23,-1.47,.30,.09,.09);
    if(detailed)box(g,dark,0,-.47,.10,.53,.14,.86);
   }else if(c.style==='twin'){
    named('mistral-deck',ellipsoid(g,shell,0,-.02,0,.54,.23,1.29));
    named('mistral-seat',box(g,dark,0,.27,.24,.55,.36,.64));
    box(g,glass,0,.34,-.64,.46,.19,.18,-.22);
    for(const [side,sign] of [['left',-1],['right',1]]){
     const x=sign*1.53;
     named('mistral-'+side+'-bridge',box(g,shell,sign*.86,.05,.11,1.2,.15,.43,0,sign*.15));
     named('mistral-'+side+'-ring',duct(g,shell,x,.04,.07,.70,.13,Math.PI/2));
     named('mistral-'+side+'-insert',spinner(x,.08,.07,.53));
     if(detailed){box(g,light,x,.21,-.50,.22,.08,.14);box(g,dark,x,.21,.60,.35,.07,.14);}
    }
   }else{
    named('lumen-ring',duct(g,shell,0,-.16,0,1.42,.18,Math.PI/2));
    named('lumen-keel',box(g,dark,0,-.10,0,.39,.18,2.60));
    named('lumen-seat',ellipsoid(g,glass,0,.21,-.65,.32,.24,.43));
    named('lumen-lantern',box(g,light,0,.05,-1.27,.55,.13,.20));
    named('lumen-insert',spinner(0,-.06,.40,.55));
    for(const sign of [-1,1]){
     box(g,shell,sign*.69,-.10,-.64,1.08,.13,.19);
     if(detailed)box(g,light,sign*1.28,.035,.32,.12,.07,.34);
    }
    if(detailed)box(g,dark,0,.43,-.45,.37,.09,.12);
   }
   break;
  }
  ellipsoid(g,shell,0,0,0,.8,.55,1.15);ellipsoid(g,glass,0,.42,-.25,.56,.36,.65);
  if(c.style==='ring'){duct(g,dark,0,0,0,1.55,.23,Math.PI/2);spinner(0,.12,0,1.3)}
  else for(const x of [-1.2,1.2]){duct(g,shell,x,.1,0,.65,.17,Math.PI/2);spinner(x,.12,0,.55)}
  if(detailed){for(const x of [-.38,.38])box(g,light,x,.46,.58,.12,.07,.34);box(g,dark,0,-.35,.35,.64,.14,.45)}
  break;
 case 'hover': {
  // Original fictional surface-rescue display art. The twin ceremonial
  // rotors retain their established animation clock in both tiers. Garden's
  // standard artwork below is deliberately unchanged.
  if(variant&&c.id==='tideglide'){
   const named=(suffix,node)=>{node.name='tideglide-'+suffix;return node};
   const amber=mat(0xdfaa67,.58,.23),ivory=mat(0xe2e1cb,.64,.19);
   const deck=(suffix,material,points,y,depth)=>{
    const outline=new T.Shape();
    points.forEach(([x,z],i)=>i?outline.lineTo(x,-z):outline.moveTo(x,-z));outline.closePath();
    const geo=new T.ExtrudeGeometry(outline,{depth,steps:1,bevelEnabled:false});geo.rotateX(-Math.PI/2);
    return named(suffix,part(g,geo,material,0,y,0));
   };
   const hull=[[-.74,-2.50],[.74,-2.50],[1.63,-1.50],[1.63,1.82],[1.24,2.42],[-1.24,2.42],[-1.63,1.82],[-1.63,-1.50]];
   deck('bow-stripe',amber,[[-.66,-2.37],[.66,-2.37],[1.19,-1.81],[-1.19,-1.81]],.395,.05);
   deck('skirt',dark,hull,-.67,.55);
   deck('deck',shell,hull.map(([x,z])=>[x*.92,z*.97]),-.12,.52);
   // Sculpted bridge and tinted panoramic face; original rescue livery.
   const cabin=new T.Shape();
   [[-1.56,.38],[-1.25,1.07],[-.30,1.24],[.32,.90],[.32,.38]].forEach(([z,y],i)=>i?cabin.lineTo(z,y):cabin.moveTo(z,y));
   cabin.closePath();
   const cabinMesh=new T.ExtrudeGeometry(cabin,{depth:1.78,steps:1,bevelEnabled:false});cabinMesh.rotateY(-Math.PI/2);cabinMesh.translate(.89,0,0);
   named('bridge',part(g,cabinMesh,ivory));
   named('windscreen',box(g,glass,0,.77,-1.40,1.67,.63,.095,.43));
   named('rescue-band',box(g,amber,0,.55,.34,1.58,.12,.10));
   for(const [side,sign] of [['left',-1],['right',1]]){
    const x=sign*.86;
    named(side+'-rotor-mount',box(g,shell,x,.51,1.38,.36,.30,.62));
    const ringGeo=new T.TorusGeometry(.57,.12,detailed?6:3,detailed?24:10);
    named(side+'-rotor-halo',part(g,ringGeo,amber,x,.99,1.49));
    named(side+'-rotor-emblem',ringSpinner(x,.99,1.49,.43));
    if(detailed){
     named(side+'-window',box(g,glass,sign*.90,.87,-.80,.07,.33,.66));
     named(side+'-deck-marker',box(g,light,sign*1.42,.42,-.50,.085,.085,2.11));
     named(side+'-aid-panel',box(g,ivory,sign*1.47,.20,.79,.075,.22,.64));
     named(side+'-halo-trim',part(g,new T.TorusGeometry(.57,.035,3,16),dark,x,.99,1.60));
    }
   }
   if(detailed){named('bridge-lantern',box(g,light,0,1.20,-.40,.53,.10,.22));named('rear-relief-pad',box(g,ivory,0,.43,1.83,.83,.08,.62));}
   break;
  }
  ellipsoid(g,dark,0,-.23,0,1.7,.45,2.5);box(g,shell,0,.24,.1,2.7,.45,3.9);box(g,glass,0,.8,-.65,1.7,.65,1.2);
  for(const x of [-.85,.85]){duct(g,shell,x,1.05,1.4,.64,.17);if(variant)ringSpinner(x,1.05,1.43,.50);else box(g,light,x,1.05,1.43,.13,1.05,.12)}
  if(detailed){for(const x of [-1.25,1.25]){box(g,light,x,.53,-.32,.10,.10,2.05);box(g,dark,x,.72,.83,.12,.44,1.2)}}
  break;
 }
 case 'kart':
  // Two original cave transport silhouettes share the arcade motion clock.
  // All features are ornamental game art, not real mechanical designs.
  // Garden keeps the original standard shape below.
  if(variant){
   const shield=c.id==='shieldkart',named=(suffix,node)=>{node.name=c.id+'-'+suffix;return node};
   const accent=mat(shield?0x4c7982:0xc88747,.59,.25);
   // Side profile extrusion in fictional scene units; keep the same broad
   // footprint as the existing cave course collision-free player model.
   const profile=(suffix,material,points,width)=>{
    const shape=new T.Shape();
    points.forEach(([z,y],i)=>i?shape.lineTo(z,y):shape.moveTo(z,y));shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,steps:1});
    geo.rotateY(-Math.PI/2);geo.translate(width/2,0,0);
    return named(suffix,part(g,geo,material));
   };
   const sides=[['left',-1],['right',1]];
   if(shield){
    profile('chassis',shell,[[-1.33,.29],[-1.10,.04],[1.15,.04],[1.33,.30],[1.12,.52],[-1.13,.52]],1.66);
    profile('canopy',shell,[[-.86,.52],[-.51,1.23],[.65,1.39],[1.08,1.02],[1.05,.52]],1.36);
    named('windshield',box(g,glass,0,.92,-.74,1.03,.54,.10,.46));
    named('rear-relief-panel',box(g,dark,0,.74,1.08,1.03,.38,.09,-.12));
    named('roof-lantern',box(g,light,0,1.35,.39,.46,.11,.18));
    for(const [side,sign] of sides){
     named(side+'-guard',box(g,accent,sign*.85,.62,.10,.13,.25,1.52));
     if(detailed){
      box(g,glass,sign*.69,1.03,.13,.08,.29,.69,-.04);
      box(g,dark,sign*.88,.43,.03,.09,.12,.88);
     }
    }
    if(detailed){
     box(g,accent,0,.40,-1.31,.78,.17,.08);box(g,light,0,.51,1.30,.65,.08,.07);
    }
   }else{
    profile('chassis',shell,[[-1.39,.26],[-1.06,.05],[1.10,.05],[1.31,.25],[1.05,.43],[-1.12,.47]],1.46);
    profile('nose',accent,[[-1.25,.45],[-.95,.77],[-.42,.72],[-.32,.43]],1.15);
    named('seat-base',box(g,dark,0,.55,.39,.65,.22,.66));
    named('seat-back',box(g,dark,0,.85,.65,.66,.58,.17,-.15));
    named('nose-lantern',box(g,light,0,.70,-1.02,.46,.10,.13));
    for(const [side,sign] of sides){
     named(side+'-rail',box(g,dark,sign*.64,.57,.31,.13,.32,1.34));
     if(detailed){
      box(g,shell,sign*.71,.58,-.04,.06,.24,.13,0,0,sign*.12);
      box(g,light,sign*.64,.765,.78,.12,.07,.20);
     }
    }
    if(detailed){
     box(g,glass,0,.79,-.46,.62,.19,.11,.35);box(g,accent,0,.36,1.25,.77,.12,.10);
    }
   }
   // An asymmetric painted hub insert is still legible at either tier and
   // rotates with the same wheel pivot and distance-derived phase as before.
   for(const [side,sign] of sides)for(const [end,z] of [['front',-.92],['rear',.91]]){
    const radius=shield?.43:.39,x=sign*(shield?.99:.91);
    const q=named(side+'-'+end+'-wheel',new T.Group());q.position.set(x,.19,z);g.add(q);
    const tire=part(q,new T.CylinderGeometry(radius,radius,.32,detailed?16:6),dark,0,0,0,0,0,Math.PI/2);
    named(side+'-'+end+'-tire',tire);
    if(detailed){
     const hub=part(q,new T.CylinderGeometry(radius*.59,radius*.59,.075,10),shell,sign*.18,0,0,0,0,Math.PI/2);
     named(side+'-'+end+'-hub',hub);
    }
    named(side+'-'+end+'-inlay',box(q,light,sign*(detailed?.223:.175),radius*(detailed?.30:.46),0,.035,radius*(detailed?.43:.62),.09));
    g.userData.wheels.push(q);
   }
   break;
  }
  box(g,shell,0,.28,0,1.5,.42,2.6);box(g,dark,0,.65,.4,.8,.5,.8);
  for(const x of [-.91,.91])for(const z of [-.88,.88])cylinder(g,dark,x,.2,z,.42,.42,.32,0,Math.PI/2);
  // Legacy stylized pulse prop in the standard Garden display only.
  box(g,dark,0,1.01,-.2,.5,.28,.6);box(g,shell,0,1.04,-.75,.3,.22,.65);box(g,light,0,1.04,-1.08,.19,.13,.08);
  if(c.id==='shieldkart')box(g,shell,0,.8,-.7,1.35,.65,.13,0,0,0);
  break;
 case 'armored':case 'carrier':case 'clinic':case 'engineering':case 'crawler': {
  const crawler=c.style==='crawler',tracked=c.style==='carrier'||c.style==='engineering',clinic=c.style==='clinic';
  const W=crawler?1.12:1.55,L=crawler?1.4:2.45;
  // Keep the Garden's original display art. Operation and locker tiers
  // share sculpted relief silhouettes and the existing arcade motion clock.
  // All panels and markings are decorative fictional shapes.
  const named=(name,node)=>{if(variant)node.name=c.id+'-'+name;return node};
  const panel=(name,material,points,width)=>{
   const outline=new T.Shape();
   points.forEach(([z,y],i)=>i?outline.lineTo(z,y):outline.moveTo(z,y));outline.closePath();
   const geo=new T.ExtrudeGeometry(outline,{depth:width,bevelEnabled:false,steps:1});
   geo.rotateY(-Math.PI/2);geo.translate(width/2,0,0);
   return named(name,part(g,geo,material));
  };
  // Contrasting painted role panels stay readable under the bright shared
  // hangar lights; the original emissive markers remain reserved for signals.
  const roleAccent=variant?mat({cairn:0x245263,bastion:0xa86b30,apricot:0x197e83,stoneback:0x98602a,mosaic:0x27636c}[c.id]||0x27636c,.64,.18):light;
  const rollingMat=reduced?mat(0xffffff,.78,.15):null;
  if(rollingMat)rollingMat.vertexColors=true;
  // Reduced wheels now have a visible asymmetric inlay without another
  // geometry, material group, draw call or texture for each wheel.
  const wheel=(x,z,r=.48)=>{
   const q=named('wheel-'+(x<0?'left':'right')+'-'+g.userData.wheels.length,new T.Group());
   q.position.set(x,.15,z);g.add(q);
   const tire=named('tire-'+g.userData.wheels.length,cylinder(q,rollingMat||dark,0,0,0,r,r,.31,0,Math.PI/2));
   if(rollingMat){
    const pos=tire.geometry.attributes.position,colors=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
     const accent=Math.abs(pos.getY(i))>.14&&pos.getZ(i)>r*.50&&pos.getX(i)>=-r*.02;
     const color=accent?light.color:dark.color;
     colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;
    }
    tire.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
   }
   if(detailed){cylinder(q,shell,Math.sign(x)*.17,0,0,r*.57,r*.57,.08,0,Math.PI/2);box(q,light,Math.sign(x)*.22,0,0,.03,r*.95,.07)}
   g.userData.wheels.push(q);
  };
  if(variant){
   if(crawler)panel('chassis',shell,[[-L,.39],[-L+.24,.17],[L-.22,.17],[L,.38],[L-.25,.85],[-L+.28,.85]],W*2);
   else panel('chassis',shell,[[-L,.38],[-L+.35,.21],[L-.31,.21],[L,.39],[L-.23,.85],[-L+.26,.85]],W*2);
  }else box(g,shell,0,.53,0,W*2,.64,L*2);
  if(tracked){
   for(const x of [-W,W]){named(x<0?'left-running-skirt':'right-running-skirt',box(g,dark,x,.18,0,variant?.27:.46,.66,L*1.86));for(const z of [-L*.60,L*.60])wheel(x,z,.40)}
  }else for(const x of [-W,W])for(const z of (clinic?[-1.5,1.5]:[-L*.67,0,L*.67]))wheel(x,z,crawler?.37:.49);
  if(crawler){
   if(variant)panel('survey-deck',shell,[[-.74,.80],[.74,.80],[.66,1.13],[-.50,1.22],[-.74,1.04]],1.37);
   else box(g,shell,0,.97,0,1.37,.42,1.48);
   const head=named('survey-head',new T.Group());head.position.set(0,1.37,-.14);g.add(head);
   named('sensor-pivot',cylinder(head,dark,0,.10,0,.19,.26,.31));
   named('sensor-face',box(head,glass,0,.25,-.24,.56,.38,.50));
   if(detailed){cylinder(head,shell,0,.25,-.53,.16,.16,.11,Math.PI/2);box(head,light,0,.49,-.16,.35,.08,.32)}
   if(variant)named('survey-stripe',box(g,roleAccent,0,1.10,.71,.74,.075,.08));
   g.userData.survey.push(head);
  }else if(clinic){
   if(variant){
    panel('clinic-cabin',shell,[[-.90,.80],[1.95,.80],[1.95,1.96],[1.68,2.22],[-.62,2.22],[-.90,1.96]],2.75);
    panel('driver-cab',dark,[[-2.18,.57],[-1.08,.57],[-1.08,1.55],[-1.70,1.55],[-2.18,1.19]],2.3);
   }else{box(g,shell,0,1.49,.52,2.75,1.40,2.85);box(g,dark,0,1.03,-1.64,2.3,.93,1.07);}
   named('windscreen',box(g,glass,0,1.27,-2.20,1.85,.42,.08));
   for(const x of [-1.4,1.4]){
    const side=x<0?'left':'right';
    named(side+'-aid-stripe',box(g,roleAccent,x,1.47,.56,.06,.18,2.12));
    if(detailed)box(g,glass,x,1.83,.35,.07,.35,.78);
   }
   named('aid-crown',box(g,light,0,2.27,.30,.95,.09,.22));
   if(variant){
    // Blueback's original two-bar clinic sign, avoiding real medical marks.
    named('aid-door',box(g,roleAccent,0,1.35,1.99,1.06,.93,.09));
    named('aid-door-inlay',box(g,light,0,1.65,2.05,.66,.10,.05));
   }
  }else if(c.style==='engineering'){
   if(variant)panel('engineer-cab',shell,[[-.22,.76],[1.28,.76],[1.28,1.45],[.99,1.65],[.03,1.65],[-.22,1.33]],1.94);
   else box(g,shell,0,1.18,.55,1.94,.84,1.45);
   named('windscreen',box(g,glass,0,1.34,-.22,1.55,.42,.07));
   const boom=named('inspection-arm',new T.Group());boom.position.set(0,.8,-1.16);g.add(boom);
   named('arm-upright',box(boom,shell,0,.44,-.25,.31,1.08,.34,-.35));
   named('arm-reach',box(boom,shell,0,.98,-.66,.29,.23,1.14,-.18));
   named('inspection-lamp',box(boom,light,0,.97,-1.28,.61,.27,.31));
   if(detailed)for(const x of [-.58,.58])box(g,dark,x,.98,-1.78,.23,.32,.75);
   if(variant)named('rear-tool-pod',box(g,roleAccent,0,.99,1.74,1.22,.40,.52));
   boom.userData.inspection=true;g.userData.survey.push(boom);
  }else{
   const carrier=c.style==='carrier';
   if(variant)panel('driver-cab',shell,[[-1.94,.78],[-.28,.78],[-.28,1.52],[-1.53,1.52],[-1.94,1.20]],2.5);
   else box(g,shell,0,1.15,-1.1,2.5,.75,1.65);
   named('windscreen',box(g,glass,0,1.37,-1.94,1.94,.28,.08));
   named(carrier?'cargo-deck':'escort-module',box(g,carrier?dark:shell,0,.98,.9,2.5,.68,2.25));
   if(carrier){
    for(const x of [-.67,.67]){
     named(x<0?'left-cargo-bay':'right-cargo-bay',box(g,roleAccent,x,1.43,1.02,.98,.24,1.35));
     if(variant)named(x<0?'left-cargo-end':'right-cargo-end',box(g,shell,x,1.33,1.78,.98,.37,.13));
    }
   }else{
    if(variant)panel('escort-roof',shell,[[-.33,1.28],[1.77,1.28],[1.52,1.68],[-.08,1.68]],2.4);
    else box(g,shell,0,1.50,.72,2.4,.35,2.1);
    named('escort-emblem',box(g,light,0,1.76,.72,.63,.12,.53));
    if(variant)named('escort-rear-band',box(g,roleAccent,0,1.25,2.05,1.44,.25,.08));
   }
   if(detailed)for(const x of [-1.29,1.29]){box(g,dark,x,1.03,.32,.06,.35,.83);box(g,light,x,1.27,1.13,.08,.11,.63)}
  }
  for(const x of [-W*.62,W*.62])named(x<0?'left-marker':'right-marker',box(g,light,x,.59,-L-.03,.30,.13,.07));
  break;
 }
 case 'skiff':case 'catamaran':case 'reliefship': {
  // Preserve Garden's original standard art. The shared operation/locker
  // tiers carry distinct Blueback relief silhouettes in fictional scene units.
  if(variant&&['silt','puffer','albatross'].includes(c.id)){
   const named=(name,node)=>{node.name=name;return node};
   if(c.id==='silt'){
    const rescue=mat(0xf4a34d,.63,.12);
    named('silt-hull',ellipsoid(g,shell,0,0,0,1.08,.49,2.53));
    named('silt-open-deck',box(g,dark,0,.28,.19,1.59,.24,3.40));
    named('silt-console',box(g,shell,0,.68,-.70,.69,.62,.57));
    named('silt-windscreen',box(g,glass,0,1.08,-.86,.77,.29,.08,-.16));
    named('silt-rescue-float',duct(g,rescue,.48,.55,1.16,.35,.10,Math.PI/2));
    named('silt-rescue-bench',box(g,shell,0,.53,.48,1.22,.21,.48));
    for(const [side,x] of [['left',-.87],['right',.87]]){
     named('silt-'+side+'-rail',box(g,light,x,.57,.22,.09,.09,2.71));
     if(detailed){
      for(const z of [-.89,.83])box(g,dark,x,.42,z,.075,.35,.075);
      box(g,rescue,x,.30,-.68,.11,.16,.76);
     }
    }
    if(detailed){box(g,light,0,.88,-.41,.35,.09,.15);box(g,shell,0,.46,1.65,.79,.12,.25);}
   }else if(c.id==='puffer'){
    for(const [side,x] of [['left',-1.04],['right',1.04]]){
     named('puffer-'+side+'-hull',ellipsoid(g,shell,x,.03,0,.43,.40,2.10));
     named('puffer-'+side+'-stripe',box(g,light,x,.42,.37,.21,.10,1.54));
     if(detailed){
      box(g,dark,x,.40,-.90,.31,.13,.56);
      box(g,shell,x,.38,1.30,.28,.12,.42);
     }
    }
    named('puffer-bridge',box(g,dark,0,.33,.18,2.43,.28,1.73));
    named('puffer-sensor-base',box(g,shell,0,.57,-.23,.64,.29,.64));
    const head=named('puffer-survey-head',new T.Group());head.position.set(0,.72,-.23);g.add(head);
    box(head,shell,0,.21,0,.63,.43,.54);
    named('puffer-sensor-lens',box(head,glass,0,.22,-.29,.42,.27,.07));
    box(head,light,0,.46,0,.30,.08,.34);
    g.userData.survey.push(head);
    if(detailed){box(g,shell,0,.53,.85,.86,.15,.48);box(head,dark,0,.21,.30,.22,.17,.09);}
   }else{
    const ivory=mat(0xf0ead6,.65,.15),relief=mat(0x329f9f,.52,.18);
    named('albatross-waterline',ellipsoid(g,dark,0,-.14,0,1.91,.43,4.19));
    named('albatross-hull',ellipsoid(g,shell,0,.12,0,1.98,.49,4.28));
    box(g,ivory,0,.46,.12,3.08,.28,6.40);
    named('albatross-bridge',box(g,ivory,0,1.49,-1.74,2.47,1.36,1.99));
    named('albatross-windscreen',box(g,glass,0,1.84,-2.76,2.11,.34,.08));
    named('albatross-clinic',box(g,ivory,0,1.02,.09,2.72,.85,1.76));
    named('albatross-cargo-pad',box(g,relief,0,.65,2.27,2.51,.12,1.62));
    named('albatross-relief-emblem',box(g,light,0,2.23,-1.55,.84,.09,.49));
    for(const [side,x] of [['left',-1.40],['right',1.40]]){
     named('albatross-'+side+'-aid-stripe',box(g,relief,x,1.08,.06,.10,.18,1.51));
     if(detailed){
      for(const z of [-2.26,-1.44])box(g,glass,x*.91,1.85,z,.07,.34,.58);
      box(g,light,x,.66,2.20,.09,.09,1.42);
      box(g,shell,x*.64,.87,2.42,.55,.33,.55);
     }
    }
    if(detailed){box(g,dark,0,2.24,-.97,.24,.20,.20);box(g,light,0,.72,2.30,.86,.04,.12);}
   }
   break;
  }
  const large=c.style==='reliefship',twin=c.style==='catamaran';
  const length=large?4.25:twin?2.05:2.5,width=large?2.0:twin?1.4:1.2;
  if(twin){
   for(const x of [-width*.74,width*.74])ellipsoid(g,shell,x,.06,0,.44,.44,length);
   box(g,dark,0,.38,0,width*1.7,.29,length*1.36);
   const head=new T.Group();head.position.set(0,.68,-.47);g.add(head);box(head,shell,0,.20,0,.59,.46,.64);box(head,glass,0,.26,-.36,.37,.27,.09);g.userData.survey.push(head);
  }else{
   // The low tier retains the rounded original hull silhouette; high tier adds deck details.
   ellipsoid(g,shell,0,0,0,width,.52,length);
   box(g,dark,0,.31,.08,width*1.54,.25,length*1.55);
   if(large){
    box(g,shell,0,1.04,-1.64,2.52,1.25,2.50);box(g,glass,0,1.38,-2.93,2.05,.30,.08);
    box(g,shell,0,.90,.93,2.65,.81,1.93);box(g,light,0,1.38,.94,1.52,.11,.81);
    if(detailed){for(const x of [-1.32,1.32]){box(g,glass,x,1.34,-1.45,.08,.35,1.28);box(g,light,x,.5,1.32,.10,.10,2.12)}cylinder(g,dark,0,2.07,-1.03,.10,.14,.85)}
   }else{
    box(g,shell,0,.74,-.45,.86,.62,.61);box(g,glass,0,1.13,-.61,.83,.25,.09);
    duct(g,light,.52,.45,1.08,.36,.09,Math.PI/2);
    if(detailed){for(const x of [-.88,.88])box(g,light,x,.56,0,.08,.08,2.25);box(g,dark,0,.49,1.54,.75,.17,.43)}
   }
  }
  if(detailed){for(const x of [-width*.58,width*.58])box(g,light,x,.45,-length*.61,.12,.12,.34)}
  break;
 }
 case 'sub': {
  // Original compact exploration craft. A rounded observation jewel and
  // contrasting rescue markings distinguish the Deepwatch from surface craft.
  // These are imaginary scene shapes, not functional marine components.
  if(variant&&c.id==='deepwatch'){
   const named=(suffix,node)=>{node.name='deepwatch-'+suffix;return node};
   const ivory=mat(0xd9e1d3,.63,.16),amber=mat(0xeaa761,.60,.20);
   const dome=(suffix,material,x,y,z,sx,sy,sz,segments,rings)=>{
    const node=part(g,new T.SphereGeometry(1,segments,rings),material,x,y,z);node.scale.set(sx,sy,sz);return named(suffix,node);
   };
   dome('hull',shell,0,0,0,1.14,.98,3.21,detailed?20:8,detailed?10:4);
   dome('observation-jewel',glass,0,.04,-2.44,.72,.68,.83,detailed?16:8,detailed?8:4);
   named('bridge-crest',box(g,ivory,0,.90,.24,.64,.55,.96,.02));
   named('rescue-lantern',box(g,light,0,1.20,.24,.40,.14,.38));
   for(const [side,sign] of [['left',-1],['right',1]]){
    const shape=new T.Shape();
    [[.65,.88],[1.66,1.48],[1.60,2.02],[.50,1.80]].forEach(([x,z],i)=>i?shape.lineTo(sign*x,-z):shape.moveTo(sign*x,-z));shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.16,steps:1,bevelEnabled:false});geo.rotateX(-Math.PI/2);
    named(side+'-relief-fin',part(g,geo,ivory,0,-.08,0));
    named(side+'-rescue-stripe',box(g,amber,sign*1.045,.13,-.22,.12,.22,1.70));
    if(detailed){
     named(side+'-vision-panel',box(g,glass,sign*.94,.30,-.84,.10,.21,.51));
     named(side+'-lantern',box(g,light,sign*1.24,.10,1.62,.24,.085,.20));
     named(side+'-inlay',box(g,dark,sign*.96,-.29,.21,.11,.095,.97));
    }
   }
   dome('stern-collar',dark,0,0,2.64,.60,.60,.64,detailed?12:8,detailed?6:3);
   named('stern-halo',part(g,new T.TorusGeometry(.55,.10,detailed?6:3,detailed?24:10),ivory,0,0,3.19));
   named('stern-emblem',ringSpinner(0,0,3.24,.42));
   if(detailed){named('bow-emblem',box(g,light,0,.34,-3.01,.26,.07,.12));named('stern-trim',part(g,new T.TorusGeometry(.55,.035,3,16),amber,0,0,3.29));}
   break;
  }
  ellipsoid(g,shell,0,0,0,1.1,1,3.5);box(g,shell,0,1.05,.1,.75,.9,1.0);box(g,dark,0,1.7,.1,.14,.65,.14);
  for(const x of [-1.2,1.2]){box(g,shell,x,0,1.85,.85,.14,1.2);ellipsoid(g,light,x*.6,-.1,-2.05,.17,.17,.12)}
  if(variant){duct(g,dark,0,0,3.52,.62,.12);ringSpinner(0,0,3.55,.47)}
  else duct(g,dark,0,0,2.95,.62,.12);
  if(detailed){for(const x of [-.94,.94]){box(g,light,x,.31,-.25,.09,.13,2.15);box(g,dark,x,.36,1.25,.1,.35,.85)}box(g,glass,0,1.33,-.43,.50,.24,.07)}
  break;
 }
 }
 return g;
}
export const vehicleModelBudget=root=>{
 let triangles=0,meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 return {triangles,meshes};
};
export function createVehicleLOD(c){
 const root=new T.Group(),high=aircraft(c,'detailed'),low=aircraft(c,'reduced');
 root.add(high,low);low.visible=false;
 root.userData={high,low,level:'detailed',budgets:{detailed:vehicleModelBudget(high),reduced:vehicleModelBudget(low)}};
 return root;
}
export function setVehicleLOD(root,mode,distance){
 // Hysteresis prevents tier oscillation at the transition; explicit modes override distance.
 const data=root.userData;
 const level=mode==='detailed'||mode==='reduced'?mode:
  data.level==='detailed'?(distance>44?'reduced':'detailed'):(distance<36?'detailed':'reduced');
 data.high.visible=level==='detailed';data.low.visible=level==='reduced';data.level=level;
 return level;
}
export function mobilityQuality(mode,coarse,dpr){
 const preference=['auto','detailed','reduced'].includes(mode)?mode:'auto';
 const tier=preference==='auto'?(coarse?'reduced':'auto'):preference;
 return {preference,tier,pixelRatio:Math.min(Math.max(.5,Number.isFinite(dpr)&&dpr>0?dpr:1),tier==='reduced'?1:1.4)};
}
export function animateVehicleLOD(root,time,distance=0){
 // Drive both variants from the same simulation clock and travelled game distance.
 for(const mesh of [root.userData.high,root.userData.low]){
  for(const rotor of mesh.userData.spin)rotor.rotation[rotor.userData.spinAxis||'y']=time*9;
  // Routes advance in -Z; the visible contact edge rolls toward +Z.
  for(const wheel of mesh.userData.wheels)wheel.rotation.x=-distance*2.2;
  for(const head of mesh.userData.survey){
   if(head.userData.inspection)head.rotation.x=Math.sin(time*1.2)*.12;
   else head.rotation.y=Math.sin(time*1.4)*.55;
  }
 }
}


// Batch repeated *fictional* cavern scenery by geometry/material and adjacent
// section pairs. Local pair bounds preserve coarse frustum culling while
// sharing the same PBR materials, geometry and exact original transforms.
export function createCaveScenery(color){
 const root=new T.Group();
 const rock=mat(color,.92,.05),metal=mat(0x374b52,.6,.44),glow=mat(0x99eed8,.45,.2,0x65d5c6);
 const sphere=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry(1,1,1),column=new T.CylinderGeometry(1.5,2.3,31,10);
 const transform=new T.Object3D();
 const batch=(name,geo,material,placements)=>{
  const mesh=new T.InstancedMesh(geo,material,placements.length);mesh.name=name;
  for(let i=0;i<placements.length;i++){
   const [x,y,z,sx,sy,sz,rz=0]=placements[i];
   transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.rotation.set(0,0,rz);transform.updateMatrix();
   mesh.setMatrixAt(i,transform.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
 };
 for(let start=0;start<10;start+=2){
  const rocks=[],beams=[],panels=[],columns=[];
  for(let i=start;i<start+2;i++){
   const z=-i*58-26;
   for(const sign of [-1,1]){
    rocks.push([sign*(63+(i%3)*4),20,z,24,29,35,sign*.12]);
    beams.push([sign*31,3,z,25,6,24]);panels.push([sign*31,6.2,z,18,.18,4]);
    for(let j=0;j<3;j++){beams.push([sign*(23+j*7),10,z-7,4,8,5]);panels.push([sign*(23+j*7),13,z-4.4,2.8,1.3,.15])}
    columns.push([sign*49,17,z,1,1,1]);
   }
   rocks.push([0,41,z,85,12,36,i%2?.07:-.07]);
   panels.push([0,34,z,30,.28,.45]);beams.push([0,.05,z,105,.12,1.2]);
  }
  batch('cave-rock-'+start,sphere,rock,rocks);
  batch('cave-structure-'+start,cube,metal,beams);
  batch('cave-light-'+start,cube,glow,panels);
  batch('cave-column-'+start,column,metal,columns);
 }
 root.userData.stats={instances:root.children.reduce((sum,m)=>sum+m.count,0),batches:root.children.length};
 return root;
}

// Open environments use the same static placements as the original route.
// Small adjacent chunks preserve coarse frustum culling (unlike one route-wide batch).
export function createOpenScenery(kind){
 const root=new T.Group(),sub=kind==='sub',surf=kind==='surface',ground=kind==='ground';
 if(kind==='land')return root;
 const transform=new T.Object3D();
 const batch=(name,geo,material,items)=>{
  if(!items.length)return;
  const mesh=new T.InstancedMesh(geo,material,items.length);mesh.name=name;
  for(let i=0;i<items.length;i++){
   const [x,y,z,sx,sy,sz]=items[i];
   transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
 };
 if(sub){
  const sphere=new T.SphereGeometry(1,12,8),reef=mat(0x557b75,.84),light=mat(0x99dcea,.6,.1,0x71b7ca);
  for(let start=0;start<40;start+=10){
   const rocks=[],markers=[];
   for(let i=start;i<start+10;i++){
    const x=((i*47)%220)-110,z=-18-i*16;
    rocks.push([x,-59,z,5+(i%6),4+i%5,6]);
    if(i%3===0)markers.push([x,-49-i%7,z,.5,.5,.5]);
   }
   batch('reef-'+start,sphere,reef,rocks);batch('reef-light-'+start,sphere,light,markers);
  }
 }else{
  const cone=new T.ConeGeometry(1,1,7),terrain=mat(surf?0x7e9277:0x968b71,.95);
  for(let start=0;start<30;start+=10){
   const hills=[];
   for(let i=start;i<start+10;i++){
    const x=(i%2?1:-1)*(125+(i*37)%160),z=-i*29,h=surf?8+i%5:15+(i*13)%45,r=18+(i%6)*4;
    hills.push([x,h*.5,z,r,h,r]);
   }
   batch('hills-'+start,cone,terrain,hills);
  }
  if(!surf&&!ground){
   const sphere=new T.SphereGeometry(1,12,8),cloud=mat(0xe0eef0,.9);
   for(let start=0;start<16;start+=8){
    const clouds=[];
    for(let i=start;i<start+8;i++)clouds.push([((i*47)%320)-160,104+((i*17)%35),-i*39-35,14+(i%4)*6,4,8]);
    batch('clouds-'+start,sphere,cloud,clouds);
   }
  }
  if(surf){
   const cube=new T.BoxGeometry(1,1,1),wake=mat(0x8abbbd,.55);
   for(let start=0;start<26;start+=9){
    const ripples=[];
    for(let i=start;i<Math.min(start+9,26);i++)ripples.push([(i*23)%140-70,.01,-i*25,12,.04,.2]);
    batch('ripples-'+start,cube,wake,ripples);
   }
  }
 }
 root.userData.stats={instances:root.children.reduce((sum,m)=>sum+m.count,0),batches:root.children.length};
 return root;
}

function dispose(root){const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))ms.add(m)});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());root.clear()}
export class MobilityRenderer{
 constructor(host,quality='auto',onGraphicsChange,onViewportChange){
  this.quality=mobilityQuality(quality,matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:700px)').matches,devicePixelRatio);this.host=host;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(this.quality.pixelRatio);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;host.append(this.renderer.domElement);
  this.renderer.domElement.setAttribute('aria-label','3D fictional mobility simulation');this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(66,1,.1,1100);this.scene.add(this.camera);this.root=new T.Group();this.scene.add(this.root);this.station=new T.Group();this.camera.add(this.station);
  this.onViewportChange=onViewportChange;
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  // Three.js installs its restoration handlers first. Observe only after it.
  this.graphics=watchMobilityGraphics(this.renderer.domElement,()=>this.renderer.getContext(),onGraphicsChange);
 }
 resize(){
  const w=Math.max(this.host.clientWidth,1),h=Math.max(this.host.clientHeight,1);
  // setSize clears the drawing buffer even at the same dimensions. Avoid
  // redundant work, particularly while a completed course remains static.
  if(w===this.viewportWidth&&h===this.viewportHeight)return;
  this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  this.viewportWidth=w;this.viewportHeight=h;this.onViewportChange?.();
 }
 setup(s){
  dispose(this.root);dispose(this.station);
  const cave=s.craft.kind==='land',groundRoute=s.craft.kind==='ground',sub=s.craft.kind==='sub',surf=s.craft.kind==='surface';
  const sky=cave?0x15232a:sub?0x123a4d:0x9bbed0;
  this.scene.background=new T.Color(sky);this.scene.fog=new T.Fog(sky,cave?35:sub?40:190,cave?340:sub?180:850);
  const hemi=new T.HemisphereLight(cave?0xa9c9cf:0xe8f1f6,cave?0x3c2d25:0x5a6956,cave?1.9:2.8);this.root.add(hemi);
  const sun=new T.DirectionalLight(sub?0x94cce0:0xffe2b7,2.3);sun.position.set(40,95,25);this.root.add(sun);this.sun=sun;
  const ground=mat(cave?0x504a40:sub?0x476b6b:surf?0x356d82:0x847e64,.86,.1);
  box(this.root,ground,0,sub?-67:-.8,-250,740,1,900);
  this.gateMeshes=[];const gateMat=mat(0xc3f7dc,.45,.15,0x57ad90);
  for(const g of s.gates){
   // Independent ring material only for support routes; legacy routes retain their shared material.
   const ring=loop(this.root,s.support?gateMat.clone():gateMat,g.x,g.y,g.z,g.r,cave?.7:.52);this.gateMeshes.push(ring)
  }
  if(s.support)gateMat.dispose();
  this.caveScenery=null;this.openScenery=null;
  if(cave){
    this.caveScenery=createCaveScenery(s.cave.color);this.root.add(this.caveScenery);
  }else{
    this.openScenery=createOpenScenery(s.craft.kind);this.root.add(this.openScenery);
    if(groundRoute){
     // Generic relief corridor. No actual map or facility geometry; no traffic obstacles.
     const lane=mat(0x625d50,.94,.02),edge=mat(0xd6c58c,.8,.03);
     box(this.root,lane,0,-.27,-250,156,.08,650);
     const placements=new T.InstancedMesh(new T.BoxGeometry(.30,.05,4),edge,48),m=new T.Matrix4();
     for(let i=0;i<24;i++)for(const j of [0,1]){m.makeTranslation(j?77:-77,-.18,-i*25);placements.setMatrixAt(i*2+j,m)}
     placements.instanceMatrix.needsUpdate=true;placements.computeBoundingSphere();this.root.add(placements);
    }
  }
  this.player=createVehicleLOD(s.craft);this.wing=createVehicleLOD(s.craft);this.root.add(this.player,this.wing);
  // Camera-local original station: separate mesh tier, class-specific grip
  // silhouette and live abstract power/reserve readouts.
  this.stationModel=createMobilityStation(s.craft,this.quality.tier==='reduced'?'reduced':'detailed');
  this.station.add(this.stationModel);
  this.stationBudget=vehicleModelBudget(this.stationModel);
  this.aux=loop(this.root,mat(0x9be9df,.45,.2,0x6ae1d3),0,0,0,5,.12);this.aux.visible=false;
  this.pulse=new T.Group();const pulseMat=mat(0x86d4dd,.4,.15,0x62d4df);for(let i=0;i<3;i++)oval(this.pulse,pulseMat,0,0,-i*1.4,.09,.09,.45);this.root.add(this.pulse);this.pulse.visible=false;
  this.render(s);
 }
 canRender(){return this.graphics.ready()}
 render(s){
  if(!this.canRender())return false;
  for(const [obj,p] of [[this.player,s.player],[this.wing,s.wing]]){obj.position.set(p.x,p.y,p.z);obj.rotation.set(s.pitch*.5,0,s.bank*.7);animateVehicleLOD(obj,s.time,-p.z)}
  const first=s.view==='station';this.player.visible=!first;this.station.visible=first;if(first)updateMobilityStation(this.stationModel,s);
  if(first){this.camera.position.set(s.player.x,s.player.y+(s.craft.kind==='ground'?1.7:['offshore','harbor-relief','shoreline-carrier'].includes(s.craft.style)?2.6:['skiff','catamaran','reliefship'].includes(s.craft.style)?1.55:.45),s.player.z-.25);this.camera.rotation.set(s.pitch*.25,0,s.bank*.35)}
  else{const support=Boolean(s.support);
   this.camera.position.set(s.player.x,s.player.y+(support?5.8:7),s.player.z+(support?12:17));
   this.camera.lookAt(s.player.x,s.player.y+(support ? .5 : 1),s.player.z+(support ? .5 : -15))}
  
  for(const obj of [this.player,this.wing])setVehicleLOD(obj,this.quality.tier,obj.position.distanceTo(this.camera.position));
  const support=supportStatus(s);
  for(let i=0;i<this.gateMeshes.length;i++){
   const ring=this.gateMeshes[i];ring.visible=i>=s.gate;
   if(support&&i===s.gate){const color=support.phase==='ready'?0xf5c873:support.phase==='marked'?0x7be5ab:0xc3f7dc;ring.material.color.setHex(color);ring.material.emissive.setHex(color)}
  }
  this.sun.intensity=s.lights?2.3:.65;this.pulse.visible=s.auxTime>0&&s.craft.kind==='land';this.pulse.position.set(s.player.x,s.player.y+1,s.player.z-5-(.8-s.auxTime)*8);this.aux.material.color.setHex(s.auxMode==='rescue'?0xf4bc7d:0x9be9df);this.aux.visible=s.auxTime>0&&s.craft.kind!=='land';this.aux.position.set(s.player.x,s.player.y,s.player.z-8);this.aux.scale.setScalar(1+(1-s.auxTime/.8)*2);
  this.renderer.render(this.scene,this.camera);
  return this.canRender();
 }
 telemetry(){
  if(!this.canRender())return null;
  const describe=o=>({level:o.userData.level,visible:o.visible,...o.userData.budgets[o.userData.level]});
  return {quality:this.quality.preference,tier:this.quality.tier,pixelRatio:this.renderer.getPixelRatio(),player:describe(this.player),partner:describe(this.wing),station:{profile:this.stationModel.userData.profile,tier:this.stationModel.userData.tier,visible:this.station.visible,...this.stationBudget},sceneTriangles:this.renderer.info.render.triangles,drawCalls:this.renderer.info.render.calls,caveScenery:this.caveScenery?{...this.caveScenery.userData.stats}:null,openScenery:this.openScenery?{...this.openScenery.userData.stats}:null};
 }
 close(){this.graphics.close();this.observer.disconnect();dispose(this.root);dispose(this.station);this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove()}
}


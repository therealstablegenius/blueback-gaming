import {SurrealRigBank} from './SurrealRigBank.js';
/** Side-of-path, non-colliding visual set pieces. Original objective and enemy code is untouched. */
export function createLevelSurreal(owner,index){
  const bank=new SurrealRigBank(owner);let dissolve=null;
  const put=(object,x,z,rot=0)=>{object.position.set(x,0,z);object.rotation.y=rot;};
  const threshold=(name,x,z,c)=>{const t=bank.createThresholdFrame(name,{colorB:c,width:1.8,height:2.7});put(t.group,x,z);return t;};
  const totem=(name,x,z,type,color)=>{const t=bank.createMemoryTotem(name,{type,color,size:.8});put(t.group,x,z);return t;};
  switch(index){
    case 0: totem('forgotten_cassette',-8.3,12,'cassette',0xe6a66e);break;
    case 1: threshold('rowhouse_threshold',8.4,-15,0xa64a4a);break;
    case 2: threshold('cistern_echo_threshold',-8.5,-15,0x49ab85);break;
    case 3: {const r=bank.createSilhouetteRig('ward_memory_one',{color:0x8cb9df,opacity:.62});put(r.root,-8.1,4,.35);threshold('rail_threshold',8.4,-15,0x6589b7);break;}
    case 4: {for(const [x,z] of [[-8.3,3.5],[8.3,-5.5]]){const r=bank.createSilhouetteRig('ward_silhouette_'+x,{color:0xc7d1d6,opacity:.68});put(r.root,x,z,x<0?.35:-.35);}totem('gallery_record',-8.2,11,'record',0xe1b47a);break;}
    case 5: {const r=bank.createSilhouetteRig('boiler_ward_echo',{color:0xbbafaf,opacity:.6});put(r.root,-8.4,5);threshold('boiler_threshold',8.5,-16,0xb87d61);break;}
    case 6: {const m=bank.createLimestoneMirror('chapel_limestone_echo',{color:0xbab0eb});put(m.group,-8.5,4,.15);totem('chapel_record',8.3,11,'record',0xb5a8dc);break;}
    case 7: {const m=bank.createLimestoneMirror('foundry_limestone_echo',{color:0xa8dae2});put(m.group,8.4,5,-.15);threshold('foundry_threshold',-8.4,-15,0xd16a42);break;}
    case 8: {dissolve=bank.createDissolvePlane('sanctum_stage_dissolve',{width:3.6,height:3.5,progress:.12,color:0x72c0eb});put(dissolve.group,7.5,-15,-.15);totem('final_record',-8.3,12,'record',0x9bcfe6);threshold('dawn_threshold',-8.4,-15,0x4eaed8);break;}
  }
  return {bank,update(dt,reducedMotion=false,progress=0){bank.update(dt,{reducedMotion});if(dissolve)dissolve.setProgress(.12+.88*progress);},dispose(){bank.dispose();}};
}

import * as T from 'three';
import {AxiomHighFidelityPipeline} from '../graphics/AxiomHighFidelityPipeline.js';
import {ResourceScope} from '../graphics/ResourceScope.js';
import {runNineRoomAudit,inspectPrograms} from './verify-nine-rooms-webgl.mjs';
import {LEVELS} from '../public/no-one-can-hear-you-scream/src/levels.js';
import {makeWorld} from '../public/no-one-can-hear-you-scream/src/world.js';
import {objectivePositions} from '../public/no-one-can-hear-you-scream/src/systems/Adventure.js';
import {createLevelSurreal} from '../public/no-one-can-hear-you-scream/src/graphics/SceneSurreal.js';
if(new URLSearchParams(location.search).get('audit')==='1')window.__AXIOM_AUDIT__=async()=>{
 const renderer=new T.WebGLRenderer(),scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1.6,.1,100),engine={renderer,scene,camera};
 renderer.setSize(256,160);renderer.info.autoReset=false;
 camera.position.set(0,3,19);camera.lookAt(0,1,0);scene.add(new T.HemisphereLight(0xffffff,0x888888,2));
 const root=new ResourceScope('shared'),pipeline=new AxiomHighFidelityPipeline(engine,root).init();
 let stage;
 try{
  const rooms=['opening_menu',...LEVELS.map(l=>'L'+l.id+'_'+l.theme)];
  const report=await runNineRoomAudit(engine,{
   rooms,createScope:id=>new ResourceScope(id,root),
   mountRoom(id,scope){
    const index=Math.max(0,rooms.indexOf(id)-1),world=makeWorld(LEVELS[index],objectivePositions(index));
    scene.add(world.group);scope.track(world,()=>world.group.removeFromParent());
    world.group.traverse(o=>{if(o.geometry)scope.track(o.geometry);if(o.material){scope.track(o.material);if(o.material.map)scope.track(o.material.map);}});
    stage=createLevelSurreal(scope,index);scene.add(stage.bank.group);
    const tile=new T.Mesh(scope.track(new T.BoxGeometry(1,1,1)),pipeline.createProceduralPBRMaterial(['limestone','walnut','plaster','brushedMetal'][index%4],{size:64,scope}));
    tile.position.set(2,1,5);world.group.add(tile);
   },
   renderFrame(){renderer.info.reset();stage?.update(.016,false,.3);pipeline.render();},
   checkPasses({scene,camera,renderer},row,scope){
    const rigs=[];scene.traverse(o=>{if(o.isSkinnedMesh)rigs.push(o);});
    for(const rig of rigs){
     if(rig.skeleton.bones.length!==3||rig.morphTargetInfluences.length!==2)throw Error('Rig mismatch');
     const original=rig.material;
     try{
      for(const mat of [original,scope.track(new T.MeshDepthMaterial()),scope.track(new T.MeshDistanceMaterial())]){
       rig.material=mat;renderer.compile(scene,camera);
       const program=renderer.properties.get(mat).currentProgram;
       const gl=renderer.getContext(),src=gl.getShaderSource(program.vertexShader);
       if(!src.includes('#define USE_SKINNING')||!src.includes('#define USE_MORPHTARGETS')||!src.includes('#define MORPHTARGETS_COUNT 2'))throw Error('Missing skin or morph defines '+mat.type);
      }
     }finally{rig.material=original;}
    }
    row.rigs=rigs.length;
   },
   unmountRoom(){stage?.dispose();stage=null;}
  });
  const still=await pipeline.captureStill(320,180);report.captureBytes=still.size;report.viewport=[renderer.domElement.width,renderer.domElement.height];return report;
 }finally{pipeline.dispose();root.dispose();renderer.dispose();}
};

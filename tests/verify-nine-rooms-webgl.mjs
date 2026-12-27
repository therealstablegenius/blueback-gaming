export const DEFAULT_ROOMS=['cold_open','L1_prospect','L2_crosswalks','L3_appointment','L4_facility','L5_prospect_rain','L6_waterline','L7_limestone','L8_skyline','L9_stage'];
export function auditRendererState({renderer:r},label='check',log=true){
 const gl=r.getContext(),i=r.info,errors=[];
 for(let n=0;n<32;n++){const e=gl.getError();if(!e)break;errors.push(e);}
 const s={label,geometries:i.memory.geometries,textures:i.memory.textures,calls:i.render.calls,triangles:i.render.triangles,programs:i.programs?.length??null,glError:errors[0]||0,errors,contextLost:gl.isContextLost()};
 if(log)console.table([s]);return s;
}
export function inspectPrograms(renderer){
 const gl=renderer.getContext(),issues=[],variants=[];
 for(const entry of renderer.info.programs||[]){
  const p=entry.program;if(!p)continue;
  const linkOk=gl.getProgramParameter(p,gl.LINK_STATUS),log=gl.getProgramInfoLog(p)||'';
  if(!linkOk||log.trim())issues.push({stage:'link',failed:!linkOk,log});
  for(const shader of gl.getAttachedShaders(p)||[]){
   const ok=gl.getShaderParameter(shader,gl.COMPILE_STATUS),message=gl.getShaderInfoLog(shader)||'';
   if(!ok||message.trim())issues.push({stage:gl.getShaderParameter(shader,gl.SHADER_TYPE),failed:!ok,log:message});
   const src=gl.getShaderSource(shader)||'';
   if(/#define USE_SKINNING\b/.test(src))variants.push({name:entry.name,morph:/#define USE_MORPHTARGETS\b/.test(src),two:/#define MORPHTARGETS_COUNT 2\b/.test(src)});
  }
 }
 return {issues,variants};
}
export async function runNineRoomAudit(engine,hooks){
 const {renderer,scene,camera}=engine;
 const snap=label=>auditRendererState(engine,label,false),frame=async()=>{await new Promise(requestAnimationFrame);await (hooks.renderFrame?hooks.renderFrame(engine):renderer.render(scene,camera));};
 const delta=(a,b)=>({geometries:b.geometries-a.geometries,textures:b.textures-a.textures});
 const bad=s=>s.contextLost||(hooks.strictGlErrors!==false&&s.glError!==0);
 const rooms=[],failures=[];
 for(let n=0;n<(hooks.warmupFrames??2);n++)await frame();
 const baseline=snap('baseline');
 for(const roomId of hooks.rooms??DEFAULT_ROOMS){
  const scope=hooks.createScope(roomId),row={roomId,beforeMount:snap('beforeMount'),errors:[],shaderIssues:[]},helpers=[];
  try{
   await hooks.mountRoom(roomId,scope,engine);
   scene.traverse(o=>{
    if(o.isSkeletonHelper||o.type==='SkeletonHelper'||o.userData?.isDebugHelper){helpers.push([o,o.visible]);o.visible=false;}
    for(const m of [o.material].flat())if(m?.isShaderMaterial){
     for(const match of (m.vertexShader+'\n'+m.fragmentShader).matchAll(/uniform\s+\w+\s+(\w+)/g))if(!m.uniforms[match[1]])row.errors.push('Missing uniform '+match[1]);
    }
   });
   renderer.compile(scene,camera);row.afterMount=snap('afterMount');
   await frame();row.afterFrame=snap('afterFrame');
   await hooks.checkPasses?.(engine,row,scope);
   const diagnostics=inspectPrograms(renderer);row.shaderIssues=diagnostics.issues;row.variants=diagnostics.variants;
   if(!row.afterFrame.calls)row.errors.push('No draw calls');
  }catch(e){row.errors.push(String(e));}
  finally{
   for(const [obj,visible] of helpers)obj.visible=visible;
   for(const step of [()=>hooks.unmountRoom?.(roomId,scope,engine),()=>scope.dispose(),()=>scope.dispose(),frame]){
    try{await step();}catch(e){row.errors.push(String(e));}
   }
   row.afterDispose=snap('afterDispose');
  }
  row.leaked=delta(row.beforeMount,row.afterDispose);
  row.passed=!row.errors.length&&!row.shaderIssues.some(x=>x.failed)&&![row.beforeMount,row.afterMount,row.afterFrame,row.afterDispose].filter(Boolean).some(bad)&&row.leaked.geometries<=0&&row.leaked.textures<=0;
  if(!row.passed)failures.push(row);rooms.push(row);
 }
 const finalSnapshot=snap('final'),totalBaselineDelta=delta(baseline,finalSnapshot);
 const passed=rooms.length>0&&!bad(baseline)&&!bad(finalSnapshot)&&!failures.length&&totalBaselineDelta.geometries<=0&&totalBaselineDelta.textures<=0;
 console.table(rooms.map(r=>({room:r.roomId,passed:r.passed,...r.leaked,programs:r.afterDispose.programs})));
 return {passed,baseline,finalSnapshot,totalBaselineDelta,rooms,failures};
}
export default runNineRoomAudit;

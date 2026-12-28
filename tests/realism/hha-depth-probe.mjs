// Extract the actual classic-script renderer without starting the DOM/audio loop.
export const poses = [
  {
    "scene": 1,
    "goal": 1,
    "x": 13.5,
    "y": 8.5,
    "angle": 2.2689280275926285,
    "far": "door",
    "near": "figure"
  },
  {
    "scene": 6,
    "goal": 1,
    "x": 10.5,
    "y": 13.5,
    "angle": 3.0543261909900767,
    "far": "mark",
    "near": "debris"
  },
  {
    "scene": 7,
    "goal": 0,
    "x": 7.5,
    "y": 8.5,
    "angle": 1.658062789394613,
    "far": "reeds",
    "near": "roots"
  },
  {
    "scene": 14,
    "goal": 1,
    "x": 6.5,
    "y": 10.5,
    "angle": 6.19591884457987,
    "far": "rock",
    "near": "reeds"
  },
  {
    "scene": 17,
    "goal": 0,
    "x": 10.5,
    "y": 8.5,
    "angle": 1.0471975511965976,
    "far": "lamp",
    "near": "figure"
  },
  {
    "scene": 20,
    "goal": 1,
    "x": 7.5,
    "y": 8.5,
    "angle": 4.799655442984406,
    "far": "table",
    "near": "figure"
  }
];
export const profiles = [{name:'desktop',W:800,H:504},{name:'touch',W:320,H:591}];

function cut(source, a, b) {
  const i=source.indexOf(a), j=source.indexOf(b,i+1);
  if(i<0||j<=i)throw Error('Renderer source anchors changed: review test');
  return source.slice(i,j);
}
export function record(source, pose, W, H) {
  const defs=cut(source,'const SOURCE=','const input=');
  const goals=cut(source,'function goalPoint()','function walkable(');
  const utilities=cut(source,'function rgba(','const textures=');
  const renderSource=cut(source,'function render(){','function loop(');
  const columns=Array.from({length:W},()=>[]);
  const gradient={addColorStop(){}};
  const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    drawImage(img,_sx,_sy,_sw,_sh,x){if(img.kind&&Number.isInteger(x)&&x>=0&&x<W)columns[x].push(img.kind);}
  },{get(target,k){return k in target?target[k]:()=>{};}});
  const execute=new Function('ctx','pose','W','H',defs+goals+utilities+`
    const state={scene:pose.scene,goal:pose.goal,x:pose.x,y:pose.y,angle:pose.angle,
      map:buildMap(S[pose.scene]),crouch:false,time:2,dread:30};
    const reduced=true,paused=false,elapsed=0,bump=0,zbuf=new Float32Array(W);
    const texture=()=>({}),sprite=kind=>({kind});
    `+renderSource+`
    if(state.map[Math.floor(state.y)][Math.floor(state.x)]!==0)throw Error('Pose inside wall');
    render();
    return {sceneCount:S.length,wallDepth:Array.from(zbuf),objects:S[state.scene].props.map(o=>({...mk(o[0],o[1]),kind:o[2]})).concat([{...goalPoint(),kind:goalPoint().type}],cluePoint()?[{...cluePoint(),kind:S[state.scene].clue_id||'ledger'}]:[])};
  `);
  const meta=execute(ctx,pose,W,H);
  if(!pose.far||!pose.near)return {scene:pose.scene+1,columns,wallDepth:meta.wallDepth,sceneCount:meta.sceneCount};
  const pairs=meta.objects.filter(o=>o.kind===pose.far||o.kind===pose.near);
  if(pairs.length!==2)throw Error('Expected two distinct authored objects');
  const forward=o=>(o.x-pose.x)*Math.cos(pose.angle)+(o.y-pose.y)*Math.sin(pose.angle);
  const far=pairs.find(o=>o.kind===pose.far),near=pairs.find(o=>o.kind===pose.near);
  if(!(forward(far)>forward(near)))throw Error('Fixture no longer has expected forward depth');
  let shared=0,correct=0,inverted=0;
  for(const c of columns){const f=c.indexOf(pose.far),n=c.indexOf(pose.near);
    if(f>=0&&n>=0){shared++;if(f<n)correct++;else inverted++;}}
  return {scene:pose.scene+1,shared,correct,inverted,columns,wallDepth:meta.wallDepth,depths:[forward(far),forward(near)],sceneCount:meta.sceneCount};
}

export function starts(source) {
  const defs=cut(source,'const SOURCE=','const input=');
  return new Function(defs+`
    return S.map((s,scene)=>{const a=mk(...s.path[0]),b=mk(...s.path[1]);return {scene,goal:0,...a,angle:Math.atan2(b.y-a.y,b.x-a.x)};});
  `)();
}

// Presentation only: depict existing deterministic fictional companion recovery.
// No new movement, hit points, relationship state, or save behavior.
import {distance,COMPANION_RECOVERY_RANGE,COMPANION_RECOVERY_TARGET} from './game-core.js';

export function companionRecoveryPresentation(s){
  if(s.ally.hp>0)return {state:'active',percent:0,text:'',hint:''};
  const amount=Number.isFinite(s.ally.reviveProgress)?s.ally.reviveProgress:0;
  // Do not display 100% until core has actually returned the companion to active HP.
  const percent=Math.max(0,Math.min(99,Math.floor(100*amount/COMPANION_RECOVERY_TARGET+1e-9)));
  const near=distance(s.player,s.ally)<COMPANION_RECOVERY_RANGE;
  const state=near?'recovering':'separated';
  return {
    state,percent,
    text:(near?'Recovering':'Move closer')+' · '+percent+'%',
    hint:near?'Stay close to your companion until recovery completes.':'Move closer to the hollow companion marker to resume recovery.'
  };
}

// Hide the additional row during ordinary gameplay. The existing HP bar
// continues to show actual HP (including zero while recovery accumulates).
export function updateRecoveryHud(element,presentation){
  const hidden=presentation.state==='active';
  if(element.hidden!==hidden)element.hidden=hidden;
  if(element.textContent!==presentation.text)element.textContent=presentation.text;
}

// The downed marker is distinct by shape as well as color; no new arena data.
export function drawCompanionRadar(ctx,x,y,presentation){
  ctx.save();
  ctx.beginPath();
  if(presentation.state==='active'){
    ctx.arc(x,y,3,0,Math.PI*2);
    ctx.fillStyle='#e8bd6d';
    ctx.fill();
  }else{
    ctx.arc(x,y,5,0,Math.PI*2);
    ctx.strokeStyle='#ff9977';
    ctx.lineWidth=1.5;
    ctx.stroke();
  }
  ctx.restore();
}

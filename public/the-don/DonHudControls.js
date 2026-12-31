// Existing MobilityInput owns gamepad polling; this adapter consumes its edge events.
// Do not start a second poller or duplicate A/Cross actions.
export function createRankNavigator({getButtons,getActive,now=()=>performance.now()}={}){
 let lastMove=-Infinity,axisHeld=0;
 return {reset(){lastMove=-Infinity;axisHeld=0},navigate(pad={}){
  const buttons=getButtons().filter(b=>!b.disabled&&!b.hidden);if(!buttons.length)return false;
  const e=pad.edges||[],axis=Number(pad.x)||0,dpad=(e.includes(15)||e.includes(13)?1:0)-(e.includes(14)||e.includes(12)?1:0);
  const dir=dpad||(axis>.5?1:axis<-.5?-1:0),t=now();
  const shouldMove=dir&&(dpad||dir!==axisHeld||t-lastMove>=220);
  if(shouldMove){const index=buttons.indexOf(getActive());buttons[index<0?(dir>0?0:buttons.length-1):(index+dir+buttons.length)%buttons.length].focus();lastMove=t}
  axisHeld=dir;
  if(e.includes(0)){const target=buttons.includes(getActive())?getActive():buttons[0];target.focus();target.click()}
  return true;
 }};
}
export function installDonHudControls({document:doc=window.document,Comms}={}){
 const btn=doc.getElementById('btn-toggle-voice'),card=doc.getElementById('op-complete-card');
 const sync=()=>{if(!btn)return;const on=Comms.voiceEnabled&&Comms.voiceAvailable;btn.textContent=on?'Voice comms on':'Voice comms off';btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',String(on));btn.disabled=!Comms.voiceAvailable;if(btn.disabled)btn.title='Browser speech is unavailable; text radio remains available.'};
 sync();btn?.addEventListener('click',()=>{Comms.setVoiceEnabled(!Comms.voiceEnabled);sync()});
 const getButtons=()=>card&&!card.hidden?[...card.querySelectorAll('.rank-actions button')]:[];
 const navigator=createRankNavigator({getButtons,getActive:()=>doc.activeElement});
 return {reset:()=>navigator.reset(),focusRankCard(){navigator.reset();getButtons()[0]?.focus()},handleRankCard(pad){return navigator.navigate(pad)}};
}

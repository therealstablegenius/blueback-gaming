// Controller-only navigation for campaign menus and the equipment locker.
// Reuse the vehicle operation's standard gamepad edge/neutral contract. No
// new animation loop, virtual keyboard, inventory, or gameplay input mapping.
import {MobilityInput} from './mobility-input.js';

const enabled=element=>!element.disabled&&element.getAttribute('aria-disabled')!=='true'&&element.tabIndex>=0&&!element.closest('[hidden],[inert]')&&element.getClientRects().length>0;
export function menuControls(root){
 return [...root.querySelectorAll('button,select,a[href]')].filter(enabled);
}

// At most one command per fresh edge. Up/down changes focus; left/right
// adjusts native select options (or moves focus elsewhere); A activates the
// actual existing button/link. Back takes priority over every other edge.
export function navigateMenu(root,edges,back){
 if(!edges.length)return false;
 if(edges.includes(1)){back?.();return true;}
 const controls=menuControls(root),doc=root.ownerDocument;
 if(!controls.length)return false;
 const index=controls.indexOf(doc.activeElement);
 const up=edges.includes(12),down=edges.includes(13),left=edges.includes(14),right=edges.includes(15);
 const vertical=up!==down,horizontal=left!==right,accept=edges.includes(0);
 if(!vertical&&!horizontal&&!accept)return false;
 if(index<0){controls[0].focus();return true;} // never activate on entry
 const target=controls[index];
 if(vertical){controls[(index+(down?1:-1)+controls.length)%controls.length].focus();return true;}
 if(horizontal){
  if(target.tagName==='SELECT'){
   const next=target.selectedIndex+(right?1:-1);
   if(next>=0&&next<target.options.length&&!target.options[next].disabled){
    target.selectedIndex=next;target.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }else controls[(index+(right?1:-1)+controls.length)%controls.length].focus();
  return true;
 }
 if(accept&&target.tagName!=='SELECT')target.click();
 return accept;
}

export function createCampaignMenuPad({doc,getScope,getPads}){
 const pad=new MobilityInput();let scope=null,notice=null;
 function showHint(root,connected,armed){
  if(!connected){if(notice){notice.remove();notice=null;delete root.dataset.menuController;}return;}
  if(root.dataset.menuController!=='true')root.dataset.menuController='true';
  if(!notice){
   notice=doc.createElement('p');notice.className='menu-pad-help';
   notice.setAttribute('role','status');
   (root.querySelector('.panel,.intro')||root).prepend(notice);
  }
  const text=armed?'Controller: D-pad up/down moves focus; left/right changes options; A opens or equips · B goes back.':'Release controller controls to continue.';
  if(notice.textContent!==text)notice.textContent=text;
 }
 function clearScope(){
  if(scope){delete scope.root.dataset.menuController;notice?.remove();}
  notice=null;scope=null;pad.reset();
 }
 return {
  poll(){
   const next=doc.hidden||!doc.hasFocus()?null:getScope();
   if(!next){if(scope)clearScope();return;}
   if(scope?.root!==next.root){clearScope();scope=next;}
   let pads;try{pads=getPads();}catch{pads=[];}
   const reading=pad.poll(pads);
   showHint(scope.root,reading.connected,reading.armed);
   if(reading.armed)navigateMenu(scope.root,reading.edges,next.back);
  },
  reset:clearScope
 };
}

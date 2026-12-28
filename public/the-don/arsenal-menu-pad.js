// Controller-only navigation for campaign menus and the equipment locker.
// Reuse the vehicle operation's standard gamepad edge/neutral contract. No
// new animation loop, virtual keyboard, inventory, or gameplay input mapping.
import {MobilityInput,menuDirection} from './mobility-input.js';

const sectionSelector='#equipment-catalog section';
const enabled=element=>!element.disabled&&element.getAttribute('aria-disabled')!=='true'&&element.tabIndex>=0&&!element.closest('[hidden],[inert]')&&element.getClientRects().length>0;
export function menuControls(root){
 return [...root.querySelectorAll('button,select,a[href]')].filter(enabled);
}

// Shoulder shortcuts are locker-only. Build the ordered domain list from
// visible enabled actions (not raw catalog data), so current filters, hidden
// sections and disabled rows are respected. Jumping never clicks an action.
function jumpDomain(controls,active,direction){
 const sections=new Map();
 for(const control of controls){
  const section=control.closest(sectionSelector);
  if(section&&!sections.has(section))sections.set(section,control);
 }
 const groups=[...sections.keys()];
 if(!groups.length)return false;
 if(!direction)return true; // opposing shoulder edges cancel, including A
 const from=groups.indexOf(active?.closest(sectionSelector));
 const next=from<0?(direction>0?0:groups.length-1):(from+direction+groups.length)%groups.length;
 sections.get(groups[next]).focus();
 return true;
}

// At most one command per fresh edge. Up/down changes focus; left/right
// adjusts native select options (or moves focus elsewhere); A activates the
// actual existing button/link. Back takes priority over every other edge.
export function navigateMenu(root,edges,back,buttons){
 if(!edges.length)return false;
 if(edges.includes(1)){back?.();return true;}
 const controls=menuControls(root),doc=root.ownerDocument;
 if(!controls.length)return false;
 const previousDomain=edges.includes(4),nextDomain=edges.includes(5);
 const opposingDomains=buttons?buttons[4]&&buttons[5]:previousDomain&&nextDomain;
 if((previousDomain||nextDomain||opposingDomains)&&jumpDomain(controls,doc.activeElement,opposingDomains?0:Number(nextDomain)-Number(previousDomain)))return true;
 const index=controls.indexOf(doc.activeElement);
 const direction=menuDirection(edges,buttons),accept=edges.includes(0);
 if(direction==='cancel')return true;
 if(!direction&&!accept)return false;
 if(index<0){
  // Pointer, keyboard and touch can focus the locker search input or an
  // inspection heading, neither of which is a controller action. Continue
  // from that position in the same scope, not the top of a long briefing.
  // Leave A as a focus-only entry and never move relative to an outside node.
  const active=doc.activeElement;
  if(direction&&active&&root.contains?.(active)&&active.compareDocumentPosition){
   const backwards=direction==='up'||direction==='left';
   // DOM position flags: 2 = preceding, 4 = following. Use the already
   // filtered control order, with wrap, rather than walking hidden rows.
   const bit=backwards?2:4;
   let nearest;
   for(let i=0;i<controls.length;i++){
    const control=controls[backwards?controls.length-1-i:i];
    if(active.compareDocumentPosition(control)&bit){nearest=control;break}
   }
   (nearest??controls[backwards?controls.length-1:0]).focus();
  }else controls[0].focus();
  return true;
 } // never activate on entry
 const target=controls[index];
 if(direction==='up'||direction==='down'){controls[(index+(direction==='down'?1:-1)+controls.length)%controls.length].focus();return true;}
 if(direction){
  const delta=direction==='right'?1:-1;
  if(target.tagName==='SELECT'){
   let next=target.selectedIndex+delta;
   while(next>=0&&next<target.options.length&&target.options[next].disabled)next+=delta;
   if(next>=0&&next<target.options.length){
    target.selectedIndex=next;target.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }else controls[(index+delta+controls.length)%controls.length].focus();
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
  const lockerOpen=!!root.querySelector('#equipment-catalog:not([hidden])');
  const text=armed?'Controller: D-pad up/down moves focus; left/right changes options; A opens or equips · B goes back.'+
   (lockerOpen?' LB/RB jumps between visible equipment domains.':''):'Release controller controls to continue.';
  if(notice.textContent!==text)notice.textContent=text;
 }
 function clearScope(){
  if(scope){delete scope.root.dataset.menuController;notice?.remove();}
  notice=null;scope=null;
 }
 // Menu-to-menu navigation is not a device handoff. Release stale edges
 // while retaining the active controller; only leaving the menu system or
 // an explicit blur/reset relinquishes ownership.
 function reset(){clearScope();pad.reset()}
 return {
  poll(){
   const next=doc.hidden||!doc.hasFocus()?null:getScope();
   if(!next){if(scope)reset();return;}
   if(scope?.root!==next.root){clearScope();pad.requireNeutral();scope=next;}
   let pads;try{pads=getPads();}catch{pads=[];}
   const reading=pad.poll(pads);
   showHint(scope.root,reading.connected,reading.armed);
   if(reading.armed)navigateMenu(scope.root,reading.edges,next.back,reading.buttons);
  },
  reset
 };
}

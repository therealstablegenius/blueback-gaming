import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaignMenuPad,menuControls,navigateMenu} from '../public/the-don/arsenal-menu-pad.js';

function fixture(){
 const doc={activeElement:null,hidden:false,focused:true,hasFocus(){return this.focused},
  createElement(){return {setAttribute(){},textContent:'',remove(){this.removed=true}}}};
 const element=(tag,props={})=>Object.assign(new class extends EventTarget{
  tagName=tag;tabIndex=0;disabled=false;hidden=false;inert=false;ariaDisabled=false;clicks=0;
  getAttribute(key){return key==='aria-disabled'&&this.ariaDisabled?'true':null}
  closest(){return this.hidden||this.inert?this:null}
  getClientRects(){return this.zeroSize?[]:[{}]}
  focus(){doc.activeElement=this}
  click(){this.clicks++}
 },props);
 const root=items=>({ownerDocument:doc,dataset:{},items,querySelectorAll(){return this.items},
  querySelector(){return null},prepend(n){this.notice=n}});
 const select=element('SELECT',{selectedIndex:1,options:[{}, {}, {}]});
 const preview=element('BUTTON'),hidden=element('BUTTON',{hidden:true}),link=element('A'),
  disabled=element('BUTTON',{disabled:true}),inert=element('BUTTON',{inert:true}),
  ariaDisabled=element('BUTTON',{ariaDisabled:true}),zero=element('BUTTON',{zeroSize:true});
 const main=root([select,hidden,disabled,ariaDisabled,inert,zero,preview,link]);
 const close=element('BUTTON'),turn=element('BUTTON'),inspection=root([close,turn]);
 const device={mapping:'standard',connected:true,index:0,id:'virtual',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 let selectedScope={root:main,back:()=>{main.backs=(main.backs||0)+1}};
 const pads=[device];const menu=createCampaignMenuPad({doc,getScope:()=>selectedScope,getPads:()=>pads});
 const set=(...buttons)=>{device.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=Number(b.pressed)});menu.poll()};
 return {doc,main,inspection,select,preview,link,close,turn,pads,device,menu,set,scope(value){selectedScope=value}};
}

test('focused menu moves only among visible enabled controls, adjusts native selects, and activates real controls',()=>{
 const f=fixture(),{main,doc,select,preview,link}=f;
 assert.deepEqual(menuControls(main),[select,preview,link]);
 let changes=0;select.addEventListener('change',e=>{assert.equal(e.bubbles,true);changes++});
 navigateMenu(main,[0]);assert.equal(doc.activeElement,select);assert.equal(select.clicks,0);
 navigateMenu(main,[15]);assert.equal(select.selectedIndex,2);assert.equal(changes,1);
 navigateMenu(main,[15]);assert.equal(select.selectedIndex,2);assert.equal(changes,1);
 navigateMenu(main,[14]);assert.equal(select.selectedIndex,1);assert.equal(changes,2);
 navigateMenu(main,[0]);assert.equal(select.clicks,0);
 navigateMenu(main,[13]);assert.equal(doc.activeElement,preview);
 navigateMenu(main,[0]);assert.equal(preview.clicks,1);
 navigateMenu(main,[15]);assert.equal(doc.activeElement,link);
 navigateMenu(main,[0]);assert.equal(link.clicks,1);
 navigateMenu(main,[13]);assert.equal(doc.activeElement,select);
 navigateMenu(main,[12]);assert.equal(doc.activeElement,link);
 navigateMenu(main,[1,0,13],()=>main.backs=1);assert.equal(main.backs,1);assert.equal(link.clicks,1);
});
test('menu uses fresh standard controller edges, neutral on scope changes, blur, device swap and disconnect',()=>{
 const f=fixture(),{doc,main,inspection,select,preview,close,turn,device,menu,set}=f;
 set(0);assert.equal(doc.activeElement,null);assert.match(main.notice.textContent,/Release/);
 set();assert.match(main.notice.textContent,/moves focus/);
 set(13);assert.equal(doc.activeElement,select);set(13);assert.equal(doc.activeElement,select);
 set();set(13);assert.equal(doc.activeElement,preview);set();set(0);assert.equal(preview.clicks,1);
 let backs=0;f.scope({root:inspection,back:()=>backs++});set(0);
 assert.equal(doc.activeElement,preview);assert.equal(close.clicks,0);assert.equal(main.dataset.menuController,undefined);
 set();set(0);assert.equal(doc.activeElement,close);assert.equal(close.clicks,0);
 set();set(13);assert.equal(doc.activeElement,turn);set();set(0);assert.equal(turn.clicks,1);set(0);assert.equal(turn.clicks,1);
 set();set(1,0);assert.equal(backs,1);assert.equal(turn.clicks,1);
 doc.focused=false;set(0);assert.equal(inspection.dataset.menuController,undefined);
 doc.focused=true;set(0);assert.equal(turn.clicks,1);set();set(0);assert.equal(turn.clicks,2);
 device.id='replacement';set(1);assert.equal(backs,1);set();set(1);assert.equal(backs,2);
 device.connected=false;set();assert.equal(inspection.dataset.menuController,undefined);
 device.connected=true;set(0);assert.equal(turn.clicks,2);set();set(0);assert.equal(turn.clicks,3);
 device.mapping='unknown';set();assert.equal(inspection.dataset.menuController,undefined);
 f.scope(null);set(0);assert.equal(turn.clicks,3);assert.equal(inspection.dataset.menuController,undefined);
});

test('shoulder edges jump to first enabled action per visible locker domain without activating',()=>{
 const f=fixture(),{main,doc,select,preview,link}=f;
 const a={id:'Infantry'},b={id:'Protection'},c={id:'Air'};
 const section=(control,group)=>{const prior=control.closest.bind(control);control.closest=selector=>selector==='#equipment-catalog section'?group:prior(selector);return control};
 section(preview,a);
 section(link,b);
 const hidden=main.items[1],disabled=main.items[2],inert=main.items[4];
 section(hidden,c);section(disabled,c);section(inert,c);
 // Initial focus outside catalog: RB goes to first visible domain; held
 // input must never repeat or click a link.
 select.focus();
 f.set();f.set(5);assert.equal(doc.activeElement,preview);
 f.set(5);assert.equal(doc.activeElement,preview);
 f.set();f.set(5,0);assert.equal(doc.activeElement,link);assert.equal(link.clicks,0);
 f.set();f.set(5);assert.equal(doc.activeElement,preview);
 f.set();f.set(4);assert.equal(doc.activeElement,link);
 f.set();f.set(4,5,0);assert.equal(doc.activeElement,link);assert.equal(link.clicks,0);
 f.set();f.set(1,4,0);assert.equal(main.backs,1);assert.equal(link.clicks,0);
 // Filters hide the other matching domain: jumps stay in the sole group.
 link.hidden=true;
 select.focus();
 f.set();f.set(4);assert.equal(doc.activeElement,preview);
 f.set();f.set(5);assert.equal(doc.activeElement,preview);
 preview.hidden=true;
 select.focus();
 f.set();f.set(5);assert.equal(doc.activeElement,select);
 // Shoulder shortcuts do not hijack ordinary campaign or preview controls.
 f.scope({root:f.inspection,back:()=>{}});
 f.set();f.close.focus();f.set(5);assert.equal(doc.activeElement,f.close);
 f.set();f.set(0);assert.equal(f.close.clicks,1);
});

test('conflicting D-pad chords consume the action edge, and select changes skip disabled choices',()=>{
 const f=fixture(),{main,doc,select,preview}=f;
 preview.focus();
 for(const edges of [[0,12,13],[0,14,15],[0,12,13,14,15]]){
  assert.equal(navigateMenu(main,edges),true);
  assert.equal(doc.activeElement,preview);assert.equal(preview.clicks,0);
 }
 navigateMenu(main,[0]);assert.equal(preview.clicks,1);
 select.focus();select.options=[{}, {disabled:true}, {}, {}];select.selectedIndex=0;let changes=0;
 select.addEventListener('change',()=>changes++);
 navigateMenu(main,[0,14,15]);assert.equal(select.selectedIndex,0);assert.equal(changes,0);
 navigateMenu(main,[13,15]);assert.equal(doc.activeElement,preview);assert.equal(changes,0);
 select.focus();navigateMenu(main,[15]);assert.equal(select.selectedIndex,2);assert.equal(changes,1);
 navigateMenu(main,[14]);assert.equal(select.selectedIndex,0);assert.equal(changes,2);
 navigateMenu(main,[14]);assert.equal(select.selectedIndex,0);assert.equal(changes,2);
});

test('locker opposing direction and shoulder chords remain canceled when pressed on different polls',()=>{
 const f=fixture(),{main,doc,select,preview,link}=f;
 const a={id:'Infantry'},b={id:'Protection'};
 for(const [control,group] of [[preview,a],[link,b]]){
  const prior=control.closest.bind(control);control.closest=selector=>selector==='#equipment-catalog section'?group:prior(selector);
 }
 const pairs=[[14,15],[15,14],[12,13],[13,12],[4,5],[5,4]];
 for(const [first,second] of pairs){
  f.set();select.focus();f.set(first);
  preview.focus();const focused=doc.activeElement;
  f.set(first,second);assert.equal(doc.activeElement,focused);
  f.set(first,second,0);assert.equal(preview.clicks,0);
  f.set(first,second);f.set(first,second,0);assert.equal(preview.clicks,0);
  f.set(0);assert.equal(preview.clicks,0,'releasing only directions must not activate held A');
  f.set();assert.equal(doc.activeElement,preview);
 }
 f.set(0);assert.equal(preview.clicks,1);
 f.set();f.set(4,5);f.set(4,5,1,0);assert.equal(main.backs,1);assert.equal(preview.clicks,1);
});

test('locker focus and Back actions belong to the active controller, not a guest plugged into a lower slot',()=>{
 const f=fixture(),{doc,main,preview,link,device,pads,menu}=f;
 device.index=2;device.id='owner';
 f.set();preview.focus();
 const guest={mapping:'standard',connected:true,index:0,id:'guest',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 const guestButtons=(...buttons)=>guest.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=Number(b.pressed)});
 pads.unshift(guest);
 guestButtons(0,1,13);f.set(13);
 assert.equal(doc.activeElement,link);assert.equal(preview.clicks,0);assert.equal(main.backs,undefined);
 f.set();f.set(0);assert.equal(link.clicks,1);assert.equal(main.backs,undefined);
 // After owner disconnects the guest cannot perform its already-held actions.
 device.connected=false;menu.poll();assert.match(main.notice.textContent,/Release/);
 menu.poll();assert.equal(link.clicks,1);assert.equal(main.backs,undefined);
 guestButtons();menu.poll();assert.match(main.notice.textContent,/moves focus/);
 guestButtons(1);menu.poll();assert.equal(main.backs,1);
});

test('active locker controller keeps ownership when opening and closing inspection scopes',()=>{
 const f=fixture(),{doc,main,inspection,preview,close,turn,device,pads,menu}=f;
 device.index=2;device.id='owner';f.set();preview.focus();
 const guest={mapping:'standard',connected:true,index:0,id:'guest',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 function guestButtons(...buttons){guest.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=Number(b.pressed)})}
 pads.unshift(guest);
 guestButtons(1,0,13);
 // Model the actual inspection opener and Back callbacks changing root.
 let closes=0;
 preview.click=()=>{preview.clicks++;f.scope({root:inspection,back:()=>{closes++;f.scope({root:main,back:()=>main.backs=(main.backs||0)+1});preview.focus()}})};
 f.set(0);assert.equal(preview.clicks,1);
 f.set(0);assert.match(inspection.notice.textContent,/Release/);assert.equal(main.dataset.menuController,undefined);
 f.set();assert.match(inspection.notice.textContent,/moves focus/);
 f.set(13);assert.equal(doc.activeElement,close);assert.equal(closes,0);
 f.set();f.set(13);assert.equal(doc.activeElement,turn);
 f.set();f.set(0);assert.equal(turn.clicks,1);
 f.set();f.set(1);assert.equal(closes,1);assert.equal(doc.activeElement,preview);
 f.set(1);assert.match(main.notice.textContent,/Release/);assert.equal(inspection.dataset.menuController,undefined);
 f.set();assert.match(main.notice.textContent,/moves focus/);
 // Neither a held Back from the owner nor fresh guest actions cascade.
 guestButtons();menu.poll();guestButtons(1,0);menu.poll();assert.equal(main.backs,undefined);
 f.set(13);assert.equal(doc.activeElement,f.link);
 f.set();f.set(0);assert.equal(f.link.clicks,1);assert.equal(main.backs,undefined);
});

test('real controller loss during inspection scope change requires neutral handoff; explicit reset relinquishes ownership',()=>{
 const f=fixture(),{doc,main,inspection,close,turn,device,pads,menu}=f;
 device.index=2;device.id='owner';f.set();
 const guest={mapping:'standard',connected:true,index:0,id:'guest',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 function guestButtons(...buttons){guest.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=Number(b.pressed)})}
 pads.unshift(guest);
 let closes=0;
 f.scope({root:inspection,back:()=>closes++});
 device.connected=false;guestButtons(1,0);menu.poll();
 assert.match(inspection.notice.textContent,/Release/);assert.equal(closes,0);
 guestButtons();menu.poll();assert.match(inspection.notice.textContent,/moves focus/);
 guestButtons(13);menu.poll();assert.equal(doc.activeElement,close);
 // A reconnect cannot take ownership from the guest after a real handoff.
 device.connected=true;f.set(1,0);assert.equal(closes,0);
 guestButtons();menu.poll();guestButtons(13);menu.poll();assert.equal(doc.activeElement,turn);
 // Full reset (also used upon blur) intentionally allows a new owner.
 menu.reset();assert.equal(inspection.dataset.menuController,undefined);
 pads.reverse();f.set(1,0);assert.match(inspection.notice.textContent,/Release/);
 f.set();assert.match(inspection.notice.textContent,/moves focus/);
 f.set(1);assert.equal(closes,1);
 // Leaving all menus also releases ownership and cannot leak a held action.
 f.scope(null);menu.poll();assert.equal(inspection.dataset.menuController,undefined);
 pads.reverse();guestButtons(1);f.scope({root:main,back:()=>main.backs=(main.backs||0)+1});menu.poll();
 assert.match(main.notice.textContent,/Release/);assert.equal(main.backs,undefined);
 guestButtons();menu.poll();guestButtons(1);menu.poll();assert.equal(main.backs,1);
});

test('neutral guest cannot become menu owner during a pointer-driven scope transition',()=>{
 const f=fixture(),{doc,main,inspection,close,turn,device,pads,menu}=f;
 device.index=2;device.id='owner';f.set();
 const guest={mapping:'standard',connected:true,index:0,id:'guest',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 pads.unshift(guest);let closes=0;
 f.scope({root:inspection,back:()=>closes++});menu.poll();
 assert.match(inspection.notice.textContent,/moves focus/);
 guest.buttons[1].pressed=true;guest.buttons[1].value=1;menu.poll();
 assert.equal(closes,0);
 f.set(13);assert.equal(doc.activeElement,close);
 f.set();f.set(13);assert.equal(doc.activeElement,turn);
 f.set();f.set(0);assert.equal(turn.clicks,1);
 // Closing by a pointer/callback also requires the owner's next fresh action.
 f.scope({root:main,back:()=>main.backs=(main.backs||0)+1});menu.poll();
 assert.match(main.notice.textContent,/Release/);
 f.set();assert.match(main.notice.textContent,/moves focus/);
 f.set(13);assert.equal(doc.activeElement,f.select);
 f.set();f.set(1);assert.equal(main.backs,1);
});


// Match native document position flags without making the non-action
// element part of the button/select/link list returned by querySelectorAll.
function documentOrder(root,ordered){
 root.contains=element=>ordered.includes(element);
 for(const [index,element] of ordered.entries())element.compareDocumentPosition=other=>{
  const otherIndex=ordered.indexOf(other);
  return otherIndex===-1?1:otherIndex<index?2:otherIndex>index?4:0;
 };
}

test('controller resumes beside locker search after keyboard or touch filters, skipping unusable controls',()=>{
 const f=fixture(),{main,doc,select,preview,link}=f;
 const search={tagName:'INPUT',focus(){doc.activeElement=this}};
 const hidden=main.items[1],disabled=main.items[2],zero=main.items[5];
 documentOrder(main,[select,hidden,search,disabled,zero,preview,link]);
 f.set();
 search.focus();f.set(13);assert.equal(doc.activeElement,preview);
 f.set();search.focus();f.set(12);assert.equal(doc.activeElement,select);
 f.set();search.focus();f.set(15,0);assert.equal(doc.activeElement,preview);assert.equal(preview.clicks,0);
 f.set();search.focus();f.set(14,0);assert.equal(doc.activeElement,select);assert.equal(preview.clicks,0);
 f.set();search.focus();f.set(0);assert.equal(doc.activeElement,select);assert.equal(select.clicks,0);
 assert.equal(preview.clicks,0);assert.equal(link.clicks,0);
});

test('directional scope entry from inspection heading wraps around enabled controls only',()=>{
 const f=fixture(),{doc,inspection,close,turn}=f;
 const title={focus(){doc.activeElement=this}},stats={focus(){doc.activeElement=this}};
 documentOrder(inspection,[title,close,turn,stats]);
 f.scope({root:inspection,back:()=>{}});f.set();
 title.focus();f.set(13);assert.equal(doc.activeElement,close);
 f.set();title.focus();f.set(12);assert.equal(doc.activeElement,turn);
 f.set();stats.focus();f.set(13);assert.equal(doc.activeElement,close);
 f.set();stats.focus();f.set(12);assert.equal(doc.activeElement,turn);
 f.set();title.focus();f.set(0);assert.equal(doc.activeElement,close);assert.equal(close.clicks,0);
 assert.equal(turn.clicks,0);
});

test('recovery from an outside or detached focus anchor remains first-control only',()=>{
 const f=fixture(),{main,doc,select,preview,link}=f;
 const outside={compareDocumentPosition(){throw Error('Outside or detached node must not be compared')}};
 documentOrder(main,[select,preview,link]);
 f.set();doc.activeElement=outside;f.set(12);assert.equal(doc.activeElement,select);
 f.set();doc.activeElement=outside;f.set(0);assert.equal(doc.activeElement,select);assert.equal(select.clicks,0);
 f.set();doc.activeElement=null;f.set(15);assert.equal(doc.activeElement,select);
 assert.equal(preview.clicks,0);assert.equal(link.clicks,0);
});

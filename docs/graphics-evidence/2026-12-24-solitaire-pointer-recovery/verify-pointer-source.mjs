// Runs the exact pointer input fragment with stubbed card DOM and rule adapter.
// No browser, deal, account, game server, audio or network activity.
import { readFileSync } from 'node:fs';
export function runCandidate(source) {
  const start=source.indexOf('/* ---------- pointer input:');
  const end=source.indexOf('/* ---------- controls ---------- */',start);
  if(start<0||end<=start) throw Error('Pointer source boundary missing');
  const fragment=source.slice(start,end);
  const make=()=>{
    const events={}, calls={capture:[],draw:0,move:0,apply:0,render:0,shake:0};
    const initial=[{x:10,y:10},{x:10,y:30}];
    const els=new Map(initial.map((pos,id)=>{
      const classes=new Set();
      return [id,{style:{transform:'translate('+pos.x+'px,'+pos.y+'px)',zIndex:id+1},classList:{add:val=>classes.add(val),remove:val=>classes.delete(val),contains:val=>classes.has(val)}}];
    }));
    const stock={closest:s=>s==='.slot'?{dataset:{slot:'stock'}}:null};
    const card={closest:s=>s==='.card'?{dataset:{id:'0'}}:null};
    const noCard={closest:()=>null};
    const board={addEventListener:(n,fn)=>{if(events[n])throw Error('duplicate listener');events[n]=fn},setPointerCapture:id=>calls.capture.push(id),getBoundingClientRect:()=>({left:0,top:0,right:500,bottom:500})};
    const where=new Map([[0,{kind:'tab',i:0,index:0}]]);
    const S={won:false};let canMove=true;
    const R={cardId:c=>c.id,pickable:()=>[{id:0},{id:1}],drawStock:()=>{calls.draw++;return {}},legal:()=>canMove,move:()=>{calls.move++;return {}},autoTarget:()=>canMove?{kind:'found',i:0}:null};
    const sfx={draw(){},found(){},place(){}};
    const render=()=>{calls.render++;for(const [i,el] of els) {el.style.transform='translate('+initial[i].x+'px,'+initial[i].y+'px)';el.style.zIndex=i+1}};
    const apply=()=>{calls.apply++;render();return true};
    const shake=()=>{calls.shake++};
    const L={cw:50,ch:70,x:i=>10+60*i,topY:10,tabY:100,H:490};
    const getPress=new Function('board','where','els','S','R','L','render','apply','shake','sfx','let press=null,finishing=false;'+fragment+'\nreturn ()=>press;')(board,where,els,S,R,L,render,apply,shake,sfx);
    const fire=(n,opts={})=>events[n]?.({button:0,pointerId:11,clientX:15,clientY:15,target:board,...opts});
    const down=(target=card,opts={})=>fire('pointerdown',{target,...opts});
    const drag=(opts={})=>fire('pointermove',{clientX:195,clientY:15,...opts});
    const up=(opts={})=>fire('pointerup',{clientX:195,clientY:15,...opts});
    const clean=()=>[...els.values()].every(e=>!e.classList.contains('dragging'));
    const atHome=()=>[...els.values()].every((e,i)=>e.style.transform==='translate('+initial[i].x+'px,'+initial[i].y+'px)'&&e.style.zIndex===i+1);
    return {calls,board,stock,card,noCard,fire,down,drag,up,clean,atHome,getPress,els,deny:()=>{canMove=false}};
  };
  const results=[];
  const test=(name,f)=>{try{results.push({name,pass:!!f(make())})}catch(e){results.push({name,pass:false,error:String(e)})}};
  test('Ordinary tap applies one existing auto-target move',q=>{q.down();q.up({clientX:15});return q.calls.move===1&&q.calls.apply===1&&q.clean()&&!q.getPress()});
  test('Ordinary legal drag moves both cards visually and applies one move',q=>{q.down();q.drag();if(q.clean())return false;q.up();return q.calls.move===1&&q.clean()&&q.atHome()&&!q.getPress()});
  test('Below threshold motion does not enter drag',q=>{q.down();q.drag({clientX:19});return q.clean()&&!q.getPress().moved});
  test('Illegal drag restores original visual state without applying',q=>{q.deny();q.down();q.drag();q.up();return q.clean()&&q.atHome()&&!q.getPress()&&q.calls.apply===0});
  test('Cancelled active drag clears both drag classes and restores layout',q=>{q.down();q.drag();q.fire('pointercancel');return q.clean()&&q.atHome()&&!q.getPress()&&q.calls.apply===0});
  test('Cancelled gesture release cannot apply a move',q=>{q.down();q.drag();q.fire('pointercancel');q.up();return q.clean()&&q.calls.apply===0});
  test('Capture loss on board cancels and restores active drag',q=>{q.down();q.drag();q.fire('lostpointercapture');return q.clean()&&q.atHome()&&!q.getPress()&&q.calls.apply===0});
  test('Child implicit capture transfer does not cancel board gesture',q=>{q.down();q.fire('lostpointercapture',{target:q.card});q.drag();q.up();return q.calls.apply===1&&q.clean()});
  test('Capture loss after ordinary release does not apply or restore twice',q=>{q.down();q.up();const count=q.calls.render;q.fire('lostpointercapture');return q.calls.render===count&&q.calls.apply===1&&!q.getPress()});
  test('Other pointer cannot replace active drag',q=>{q.down();q.drag();const a=q.getPress();q.down(q.stock,{pointerId:22});return q.getPress()===a&&q.calls.capture.length===1});
  test('Other pointer cannot move active cards',q=>{q.down();const before=q.els.get(0).style.transform;q.drag({pointerId:22});return q.clean()&&q.els.get(0).style.transform===before});
  test('Other pointer cannot commit active drag',q=>{q.down();q.drag();q.up({pointerId:22});return q.calls.apply===0&&!!q.getPress()&&!q.clean()});
  test('Other pointer cancellation cannot clear active gesture',q=>{q.down();q.drag();q.fire('pointercancel',{pointerId:22});return !!q.getPress()&&!q.clean()});
  test('Stock tap captures and draws exactly once on release',q=>{q.down(q.stock);q.up({clientX:15});q.up({clientX:15});return q.calls.capture.length===1&&q.calls.draw===1&&q.calls.apply===1&&!q.getPress()});
  test('Stock release outside board does not draw or leave stale press',q=>{q.down(q.stock);q.up({clientX:-1});return q.calls.apply===0&&q.calls.draw===0&&!q.getPress()});
  test('Stock cancellation does not draw and next stock tap works',q=>{q.down(q.stock);q.fire('pointercancel');q.up();q.down(q.stock);q.up();return q.calls.draw===1&&q.calls.apply===1&&!q.getPress()});
  test('Non-primary mouse button does not start a gesture',q=>{q.down(q.card,{button:2});q.up();return !q.getPress()&&q.calls.apply===0&&q.calls.capture.length===0});
  return results;
}

const current=readFileSync(new URL('../../../portal/solitaire/game.js',import.meta.url),'utf8');
if(process.argv[2]){
  const baseline=runCandidate(readFileSync(process.argv[2],'utf8'));
  console.log('Baseline:',JSON.stringify(baseline,null,2));
}
const result=runCandidate(current);
for(const r of result)console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.error?' — '+r.error:''));
if(result.some(r=>!r.pass))process.exitCode=1;

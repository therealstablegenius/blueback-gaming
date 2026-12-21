// Where every card and tile sits (pure: no Three.js, tested in Node). World units; `px` is screen pixels per unit.
// Items keep one key for as long as the thing exists, so the renderer can move, flip, deal or remove exactly what changed.
export const TOUCH=44;                      // the smallest comfortable thumb target, in CSS pixels
export const TWO_ZONE=new Set(['blackjack','dominoes','baccarat','poker']);
/** Table size for a stage of this shape: as wide as the stage allows. */
export function tableSize(game,aspect){const h=TWO_ZONE.has(game)?2.7:game==='roulette'?2.3:2.07,w=Math.max(5.2,Math.min(9,h*aspect));return {w,h:Math.max(h,w/aspect)}}
const perRow=(w)=>Math.max(1,Math.floor(w/(TOUCH*1.04)+1e-6));
/** Stage height in CSS pixels that keeps every tile or card a thumb wide; null = the page's own height is enough. */
export function stageHeight(game,n,widthPx){
 if(TWO_ZONE.has(game)&&game!=='dominoes'||game==='craps'||game==='roulette'||!n)return null;
 const rows=Math.min(3,Math.ceil(n/perRow(widthPx*.92)));
 return Math.round(game==='dominoes'?96+rows*TOUCH*1.92*1.08:rows>1?30+rows*TOUCH*1.5*1.12:0)||null;
}

/** One hand in as many rows as it needs: cards may overlap like a real fan, but never closer than a thumb. */
export function hand(n,{w,y,h,ratio,max,px,overlap=1,rows:maxRows=2}){
 if(!n)return [];
 const touch=TOUCH/px*.98;let best=null;
 for(let r=1;r<=maxRows;r++){
  const per=Math.ceil(n/r);let size=Math.min(max,h/r/ratio*(r>1?.97:1));if(overlap===1)size=Math.min(size,w/(per*1.04));
  const step=per>1?Math.min(size*1.04,(w-size)/(per-1)):size,reach=Math.min(size,step);
  if(!best||reach>best.reach+1e-6)best={rows:r,size,step,reach};if(reach>=touch)break;
 }
 const {rows,size,step}=best,per=Math.ceil(n/rows),out=[];
 for(let i=0;i<n;i++){const r=Math.floor(i/per),m=Math.min(per,n-r*per),c=i%per;out.push({x:(c-(m-1)/2)*step,y:y+((rows-1)/2-r)*h/rows,w:size,h:size*ratio,z:c*.004+r*.05,step})}
 return out;
}

/** The played chain, touching end to end, doubles crosswise, snaking onto as many rows as it takes. */
export function chain(board,{w,y,h}){
 if(!board.length)return [];
 for(let u=Math.min(.34,h/2);;u*=.94){
  const out=[];let x=-w/2,row=0,dir=1;const gap=u*.06,rowH=u*2.14;
  for(const [a,b] of board){
   const dbl=a===b,len=dbl?u:u*2;
   if(x*dir+len>w/2+1e-6){row++;dir=-dir;x=dir>0?-w/2:w/2}
   out.push({x:x+dir*len/2,row,rot:dbl?0:dir>0?Math.PI/2:-Math.PI/2,w:u,h:u*2,dbl});x+=dir*(len+gap);
  }
  const rows=row+1;
  if(rows*rowH<=h+1e-6||u<.09){
   const last=out.filter(o=>o.row===0),mid=rows===1?(last[0].x+last.at(-1).x)/2:0;
   return out.map(o=>({...o,x:o.x-mid,y:y+((rows-1)/2-o.row)*rowH}));
  }
 }
}

/** state → items. kind card|tile|die; pick = index in your hand; v null = face down. */
export function layout({game,s,p=0,selection=[],size,px}){
 const {w,h}=size,items=[],W=w-.35,add=(list,places,make)=>list.forEach((v,i)=>items.push({...places[i],...make(v,i)}));
 const mine=s?.hand||s?.hands?.[p],sel=i=>selection.includes(i);
 if(game==='dominoes'){
  const tiles=mine||(s?[]:[[6,6],[5,3],[4,1],[2,2],[6,3]]),id=v=>'t'+Math.min(...v)+Math.max(...v),board=s?.board||[];
  const t=TOUCH/px,rows=Math.min(3,Math.max(1,Math.ceil(tiles.length/perRow(W*px)))),handH=Math.min(rows*Math.max(t*1.92*1.05,rows>1?0:1.18),h*.72),top=h/2-.12,floor=-h/2+.1;
  const c=chain(board,{w:W,y:(top+floor+handH+.06)/2,h:top-floor-handH-.06});
  board.forEach((v,i)=>items.push({...c[i],key:id(v),kind:'tile',v,rot:c[i].rot,end:i===0||i===board.length-1}));
  add(tiles,hand(tiles.length,{w:W,y:floor+handH/2,h:handH,ratio:1.92,max:Math.max(.6,t*1.02),px,rows}),(v,i)=>({key:id(v),kind:'tile',v,rot:0,pick:i,sel:sel(i)}));
  return items;
 }
 if(game==='craps'){(s?.dice||[5,3]).forEach((v,i)=>items.push({key:'die'+i,kind:'die',v,x:(i-.5)*1.25,y:0,w:1.05,h:1.05,z:.2,rot:(i-.5)*.42,roll:s?.rolls||0}));return items}
 const two=(up,down,upKey,downKey,pick)=>{
  const rowH=(h-.34)/2,opt={w:W,h:rowH,ratio:1.5,max:.8,px,overlap:0,rows:1};
  add(up,hand(up.length,{...opt,y:rowH/2+.05}),(v,i)=>({key:upKey(v,i),kind:'card',v,rot:0}));
  add(down,hand(down.length,{...opt,y:-rowH/2-.05}),(v,i)=>({key:downKey(v,i),kind:'card',v,rot:0,...(pick?{pick:i,sel:sel(i)}:{})}));
 };
 if(game==='blackjack'){two(s?.dealer||[null,null],mine||[0,25],(v,i)=>'d'+i,v=>'h'+v,true);return items}
 if(game==='baccarat'){two(s?.banker||[null,null],s?.player||[null,null],(v,i)=>'b'+i,(v,i)=>'p'+i);return items}
 if(game==='poker'){two(s?.hands?s.hands[1-p]:Array(5).fill(null),mine||Array(5).fill(null),(v,i)=>'o'+i,(v,i)=>v==null?'m'+i:'h'+v,true);return items}
 const list=game==='solitaire'?(s?.board?.tableau||[]).map(t=>t.cards.at(-1)).filter(v=>v!=null):(mine||[]).filter(v=>typeof v==='number');
 const cards=list.length?list:s?[]:[0,25,37,49,9];
 add(cards,hand(cards.length,{w:W,y:0,h:h-.3,ratio:1.5,max:.98,px,overlap:0,rows:2}),(v,i)=>({key:'h'+v,kind:'card',v,rot:0,pick:game==='solitaire'?undefined:i,sel:sel(i)}));
 return items;
}
/** What changed: {deal, gone, flip, move, roll}. Selection and version numbers alone change nothing here. */
export function diff(before,after){
 const a=new Map(before.map(i=>[i.key,i])),b=new Map(after.map(i=>[i.key,i])),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),out={deal:[],gone:[],flip:[],move:[],roll:[]};
 for(const [k,i] of b){const o=a.get(k);if(!o)out.deal.push(k);else if(i.kind==='die'){if(o.roll!==i.roll||o.v!==i.v)out.roll.push(k)}else if(!same(o.v,i.v)&&(o.v==null||i.v==null||i.kind==='card'))out.flip.push(k);else if(['x','y','w','rot','sel'].some(q=>o[q]!==i[q]))out.move.push(k)}
 for(const k of a.keys())if(!b.has(k))out.gone.push(k);
 return out;
}

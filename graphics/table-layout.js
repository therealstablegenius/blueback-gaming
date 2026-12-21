// Pure layout helpers for the 3D table stage. No DOM, no Three.js: unit-tested in test-table-graphics.mjs.
// Display-only: these never decide a game outcome; the server projection stays authoritative.
export const WHEEL=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const tau=Math.PI*2;
// Rotation (radians, counter-clockwise) that turns pocket n to twelve o'clock under the fixed pointer.
export const wheelAngle=n=>{const i=WHEEL.indexOf(n);return (i<0?0:i)*tau/37};
// Pocket centred at the given clockwise angle from twelve o'clock after a rotation.
export const pocketAtTop=rotation=>WHEEL[((Math.round(rotation/(tau/37))%37)+37)%37];

// Blackjack total of the visible cards (ace 1 or 11), for the felt label only.
export function bjTotal(cards){
 const pts=cards.reduce((n,c)=>n+Math.min(c%13+1,10),0),aces=cards.filter(c=>c%13===0).length;
 const soft=aces>0&&pts+10<=21,total=pts+(soft?10:0);
 return {total,soft,natural:cards.length===2&&total===21};
}
export const dominoEnds=board=>board.length?[board[0][0],board.at(-1)[1]]:[];

// Fixed-size items in a window. When they do not fit, keep their size and report a scroll range.
export function layoutTray(n,itemW,gap,windowW){
 const step=itemW+gap,width=n?n*itemW+(n-1)*gap:0;
 if(width<=windowW)return {xs:Array.from({length:n},(_,i)=>-width/2+itemW/2+i*step),overflow:false,max:0,width};
 return {xs:Array.from({length:n},(_,i)=>-windowW/2+itemW/2+i*step),overflow:true,max:width-windowW,width};
}
// Tableau column overlap: face-down cards tuck tighter than face-up ones; compress only if needed.
export function columnOffsets(downFlags,{down,up,avail}){
 const ys=[0];for(let i=1;i<downFlags.length;i++)ys.push(ys[i-1]+(downFlags[i-1]?down:up));
 const total=ys.at(-1)||0;if(total<=avail||!total)return ys;
 const k=avail/total;return ys.map(y=>y*k);
}

// Boustrophedon domino chain. Each tile keeps its server orientation [left,right]; on right-to-left
// rows the printed halves are swapped so touching pips still meet. Doubles lie crosswise.
export function snakeChain(board,{width,height,maxLen=.5,minLen=.18}){
 let len=maxLen,out;
 for(;;){
  out=lay(board,width,len);
  if(out.rows*len*.8<=height||len<=minLen)break;
  len*=.92;
 }
 return out;
}
function lay(board,width,len){
 const ext=t=>t[0]===t[1]?len/2:len,gap=len*.02,rows=[[]];let used=0;
 for(const t of board){const e=ext(t);if(used+e>width&&rows.at(-1).length){rows.push([]);used=0}rows.at(-1).push(t);used+=e+gap}
 const rowW=r=>r.reduce((n,t)=>n+ext(t)+gap,0)-gap;
 // Rows continue from the previous row's far end, so the chain reads as one line.
 let cursor=rows.length===1?-rowW(rows[0])/2:-width/2;const tiles=[];
 rows.forEach((r,ri)=>{
  const dir=ri%2?-1:1;
  r.forEach(t=>{const e=ext(t);tiles.push({tile:t,show:dir<0?[t[1],t[0]]:t,double:t[0]===t[1],x:cursor+dir*e/2,row:ri,ext:e,dir});cursor+=dir*(e+gap)});
  cursor-=dir*gap;
 });
 const first=tiles[0],last=tiles.at(-1);
 return {tiles,rows:rows.length,len,
  left:first?{x:first.x-first.ext/2-len*.28,row:0,value:board[0][0]}:null,
  right:last?{x:last.x+last.dir*(last.ext/2+len*.28),row:last.row,value:board.at(-1)[1]}:null};
}

// Craps layout regions in fractions of the printed layout (x right, y down).
export const CRAPS={
 dc:[0,.03,.11,.80],numbers:[.11,.03,.83,.33],come:[.11,.33,.83,.53],field:[.11,.53,.83,.69],dp:[.11,.69,.83,.80],pass:[0,.80,.83,.97],
 props:[.84,.03,.99,.97],
 propCells:{hard4:[0,0],hard10:[1,0],hard6:[0,1],hard8:[1,1],any7:[0,2,2],anycraps:[0,3,2],roll2:[0,4],roll3:[1,4],roll11:[0,5],roll12:[1,5],horn:[0,6],ce:[1,6]},
 points:[4,5,6,8,9,10]
};
const mid=(a,b)=>(a+b)/2;
export function crapsSpot(kind,point,LW,LH){
 const R=CRAPS,f=(x,y)=>({x:x*LW,y:y*LH}),box=n=>{const i=R.points.indexOf(n),w=(R.numbers[2]-R.numbers[0])/6;return R.numbers[0]+w*(i+.5)};
 const base=String(kind).split(':')[0],odds=String(kind).endsWith(':odds'),dx=odds?.045:0;
 if(base==='puck')return point==null?f(mid(R.dc[0],R.dc[2]),.11):f(box(point),.09);
 if(base==='pass')return f(.3+dx,mid(R.pass[1],R.pass[3]));
 if(base==='dont')return f(.3+dx,mid(R.dp[1],R.dp[3]));
 if(base==='field')return f(.3,mid(R.field[1],R.field[3]));
 if(base==='come')return point==null?f(.3,mid(R.come[1],R.come[3])):f(box(point)-.02+dx,.23);
 if(base==='dontcome')return point==null?f(mid(R.dc[0],R.dc[2]),.5):f(box(point)-.03+dx,.06);
 const m=/^(place|buy|lay)(\d+)$/.exec(base);
 if(m)return f(box(Number(m[2]))+.03,m[1]==='lay'?.13:.27);
 const cell=R.propCells[base];
 if(cell){const cw=(R.props[2]-R.props[0])/2,ch=(R.props[3]-R.props[1])/7;return f(R.props[0]+cw*(cell[2]===2?1:cell[0]+.5),R.props[1]+ch*(cell[1]+.5))}
 return f(mid(R.come[0],R.come[2]),mid(R.come[1],R.come[3]));
}

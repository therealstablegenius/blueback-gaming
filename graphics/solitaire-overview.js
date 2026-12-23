// Blueback original card-table overview; read-only projection, not a game solver.
export const BACK='back',EMPTY='empty',EDGE='edge';
const card=v=>Number.isInteger(v)&&v>=0&&v<52?v:EMPTY;
const slot=(i,row,value,count=0)=>({column:i,row,x:(i-3)*.71,y:row===0?.51:-.47,value,count});
export function solitaireAtlasSize(bufferWidth,bufferHeight,high){
 // The table occupies at most 5.4×2.07 world units; a card is .48×.69.
 // Increase only when the smaller axis indicates more than ~100 card texels.
 const pixels=Math.min(bufferWidth/5.4,bufferHeight/2.07)*.48;
 return high&&pixels>104?[832,1280]:[416,640];
}
export function solitaireOverview(board){
 // Demonstration only until an actual board arrives. No guessed opponent cards.
 const preview=!board;
 const b=board||{stockCount:24,waste:[],foundations:[[],[],[],[]],tableau:[0,17,38,51,12,27,7].map((v,i)=>({cards:[...Array(i).fill(null),v]}))};
 const safeCount=n=>Number.isInteger(n)&&n>=0&&n<=52?n:0;
 const stock=safeCount(b.stockCount),waste=Array.isArray(b.waste)?b.waste:[];
 const out=[slot(0,0,stock?BACK:EMPTY,stock),slot(1,0,card(waste.at(-1)),safeCount(waste.length))];
 for(let i=0;i<4;i++){const f=Array.isArray(b.foundations?.[i])?b.foundations[i]:[];out.push(slot(i+3,0,card(f.at(-1)),safeCount(f.length)));}
 for(let i=0;i<7;i++){const t=Array.isArray(b.tableau?.[i]?.cards)?b.tableau[i].cards:[];out.push(slot(i,1,t.length&&t.at(-1)===null?BACK:card(t.at(-1)),safeCount(t.length)));}
 return {preview,slots:out};
}
// Authored pips, paper grain and geometric Blueback card-back pattern. No borrowed artwork.
const pips={1:[[0,0]],2:[[0,-2],[0,2]],3:[[0,-2],[0,0],[0,2]],4:[[-1,-2],[1,-2],[-1,2],[1,2]],5:[[-1,-2],[1,-2],[0,0],[-1,2],[1,2]],6:[[-1,-2],[1,-2],[-1,0],[1,0],[-1,2],[1,2]],7:[[-1,-2],[1,-2],[0,-1],[-1,0],[1,0],[-1,2],[1,2]],8:[[-1,-2],[1,-2],[0,-1],[-1,0],[1,0],[0,1],[-1,2],[1,2]],9:[[-1,-2],[1,-2],[-1,-.67],[1,-.67],[0,0],[-1,.67],[1,.67],[-1,2],[1,2]],10:[[-1,-2],[1,-2],[0,-1.33],[-1,-.67],[1,-.67],[-1,.67],[1,.67],[0,1.33],[-1,2],[1,2]]};
export const solitairePips=n=>pips[n]?.length||0;
function print(ctx,v){
 const W=104,H=160;ctx.fillStyle='#f0ede5';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';
 if(v===BACK){ctx.fillStyle='#24445a';ctx.fillRect(4,4,W-8,H-8);ctx.strokeStyle='#9bafad';ctx.lineWidth=.7;
 for(let x=-H;x<W+H;x+=11){ctx.beginPath();ctx.moveTo(x,8);ctx.lineTo(x+H,H-8);ctx.stroke();ctx.beginPath();ctx.moveTo(x+H,8);ctx.lineTo(x,H-8);ctx.stroke();}
 ctx.fillStyle='#24445a';ctx.fillRect(1,1,W-2,5);ctx.fillRect(1,H-6,W-2,5);ctx.fillRect(1,1,5,H-2);ctx.fillRect(W-6,1,5,H-2);ctx.strokeStyle='#ebc997';ctx.strokeRect(7,7,W-14,H-14);
 ctx.fillStyle='#d5bc86';ctx.beginPath();ctx.moveTo(W/2,57);ctx.lineTo(74,80);ctx.lineTo(W/2,103);ctx.lineTo(30,80);ctx.closePath();ctx.fill();return;}
 const n=v%13+1,suit=['♠','♥','♦','♣'][Math.floor(v/13)],ink=(Math.floor(v/13)===1||Math.floor(v/13)===2)?'#ac2036':'#14202d',rank=['','A',2,3,4,5,6,7,8,9,10,'J','Q','K'][n];ctx.fillStyle=ink;
 const corner=()=>{ctx.font='bold 20px Georgia';ctx.fillText(rank,14,14);ctx.font='16px Georgia';ctx.fillText(suit,14,31)};
 corner();ctx.save();ctx.translate(W,H);ctx.rotate(Math.PI);corner();ctx.restore();
 if(n<=10){for(const [x,y] of pips[n]){ctx.save();ctx.translate(52+19*x,80+22*y);if(y>0)ctx.rotate(Math.PI);ctx.font=(n===1?'46':'19')+'px Georgia';ctx.fillText(suit,0,0);ctx.restore();}}
 else {ctx.strokeStyle='#a69469';ctx.strokeRect(25,35,54,90);for(let k=0;k<2;k++){ctx.save();if(k){ctx.translate(W,H);ctx.rotate(Math.PI)}ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(29,77);ctx.lineTo(38,58);ctx.lineTo(66,58);ctx.lineTo(75,77);ctx.closePath();ctx.fill();ctx.fillStyle='#c6ab76';ctx.beginPath();ctx.ellipse(52,55,10,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=ink;ctx.fillRect(41,41,22,5);ctx.font='bold 16px Georgia';ctx.fillText(rank,52,73);ctx.restore();}}
}
// One 4x4 atlas populated only from visible public tops, plus a reserved opaque paper edge tile.
// Color is encoded in the texture so both materials share their standard shader variant.
export function paintSolitaireAtlas(ctx,slots){
 const visible=[...new Set(slots.filter(s=>s.value!==EMPTY).map(s=>s.value))];
 const cw=ctx.canvas.width/4,ch=ctx.canvas.height/4;ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);const uv=new Map();
 visible.forEach((v,i)=>{const x=i%4*cw,y=Math.floor(i/4)*ch;ctx.save();ctx.translate(x,y);ctx.scale(cw/104,ch/160);print(ctx,v);ctx.restore();
  uv.set(v,[(x+.5)/ctx.canvas.width,1-(y+ch-.5)/ctx.canvas.height,(x+cw-.5)/ctx.canvas.width,1-(y+.5)/ctx.canvas.height]);});// Slot 15 is never a visible card (maximum 13). All of its texels are opaque.
 const ex=3*cw,ey=3*ch;ctx.fillStyle='#c4b7a2';ctx.fillRect(ex,ey,cw,ch);
 // Fine layered paper edge; sampled from the solid center, no transparent bleed.
 uv.set(EDGE,[(ex+.5)/ctx.canvas.width,1-(ey+ch-.5)/ctx.canvas.height,(ex+cw-.5)/ctx.canvas.width,1-(ey+.5)/ctx.canvas.height]);return uv;
}
export function paintSolitaireFelt(c,preview){
 const W=1360,H=512;c.save();c.scale(c.canvas.width/W,c.canvas.height/H);c.fillStyle='#1b3b4f';c.fillRect(0,0,W,H);
 c.fillStyle='#ffffff09';for(let x=0;x<W;x+=6)c.fillRect(x,0,1,H);c.fillStyle='#00000011';for(let y=0;y<H;y+=4)c.fillRect(0,y,W,1);
 c.strokeStyle='#a7ccd0';c.lineWidth=2;c.strokeRect(18,18,W-36,H-36);c.strokeStyle='#9abcc270';
 const xy=s=>[W/2+s.x*W/5.26,H/2-s.y*H/1.98];
 for(const s of solitaireOverview().slots){const [x,y]=xy(s),w=.50*W/5.26,h=.72*H/1.98;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,10);c.stroke();}
 c.fillStyle='#d6e2e1';c.font='bold 24px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('STOCK',W/2-2.13*W/5.26,20);c.fillText('WASTE',W/2-1.42*W/5.26,20);for(let i=0;i<4;i++)c.fillText(['♠','♥','♦','♣'][i],W/2+i*.71*W/5.26,20);
 c.font='bold 22px system-ui';c.fillText(preview?'SAMPLE TABLE':'TOP CARDS',W/2,H/2-1);c.restore();
}
// Rounded solid card/stack silhouettes batched in one draw. Top faces are mapped
// to the public atlas; edge depth is capped for a readable schematic overview.
export function solitaireMeshData(slots,uv){
 const positions=[],normals=[],texcoords=[];
 const put=(x,y,z,n,u,v)=>{positions.push(x,y,z);normals.push(...n);texcoords.push(u,v);};
 for(const s of slots){if(s.value===EMPTY||!uv.has(s.value))continue;
  const w=.48,h=.69,r=.032,base=-.18,top=base+.005*Math.min(12,Math.max(1,s.count)),[u0,v0,u1,v1]=uv.get(s.value),ring=[];
  for(let c=0;c<4;c++){const cx=(c===0||c===3?1:-1)*(w/2-r),cy=(c<2?1:-1)*(h/2-r);for(let j=0;j<=3;j++){const a=(c+j/3)*Math.PI/2;ring.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}}
  const face=(p)=>put(s.x+p[0],s.y+p[1],top,[0,0,1],u0+(p[0]/w+.5)*(u1-u0),v0+(p[1]/h+.5)*(v1-v0),false);
  for(let j=0;j<ring.length;j++){const a=ring[j],b=ring[(j+1)%ring.length];face([0,0]);face(a);face(b);
   const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,n=[dy/len,-dx/len,0];
   const [e0,f0,e1,f1]=uv.get(EDGE);
   const edge=(p,z)=>put(s.x+p[0],s.y+p[1],z,n,(e0+e1)/2,(f0+f1)/2);
   edge(a,base);edge(b,base);edge(b,top);edge(a,base);edge(b,top);edge(a,top);
  }
 }
 return {positions,normals,texcoords};
}

// Original procedural artwork for the Blueback 3D tables. All drawn in code at runtime:
// no external images, fonts or third-party designs. Card faces use standard pip layouts;
// court cards are an original Blueback framed-monogram design (no reproduced court portraits).
import {WHEEL,CRAPS} from './table-layout.js';
const tau=Math.PI*2;
export const RED_NUMBERS=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const SUITS='♠♥♦♣',RANKS='A23456789TJQK';
const isRed=v=>Math.floor(v/13)===1||Math.floor(v/13)===2;
function rng(seed){let s=seed>>>0||1;return ()=>(s=(s*1664525+1013904223)>>>0)/4294967296}
function grain(c,W,H,seed,alpha,n){const r=rng(seed);for(let i=0;i<n;i++){c.fillStyle=r()<.5?`rgba(0,0,0,${alpha*r()})`:`rgba(255,255,255,${alpha*r()})`;c.fillRect(r()*W,r()*H,1+r()*1.5,1)}}

// ---- Playing cards ---------------------------------------------------------
const PIPS={2:[[.5,.2],[.5,.8]],3:[[.5,.2],[.5,.5],[.5,.8]],4:[[.3,.2],[.7,.2],[.3,.8],[.7,.8]],
 5:[[.3,.2],[.7,.2],[.5,.5],[.3,.8],[.7,.8]],6:[[.3,.2],[.7,.2],[.3,.5],[.7,.5],[.3,.8],[.7,.8]],
 7:[[.3,.2],[.7,.2],[.5,.35],[.3,.5],[.7,.5],[.3,.8],[.7,.8]],8:[[.3,.2],[.7,.2],[.5,.35],[.3,.5],[.7,.5],[.5,.65],[.3,.8],[.7,.8]],
 9:[[.3,.18],[.7,.18],[.3,.39],[.7,.39],[.5,.5],[.3,.61],[.7,.61],[.3,.82],[.7,.82]],
 10:[[.3,.18],[.7,.18],[.5,.29],[.3,.39],[.7,.39],[.3,.61],[.7,.61],[.5,.71],[.3,.82],[.7,.82]]};
export function cardFace(c,W,H,v){
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#fffdf7');g.addColorStop(1,'#efe9dc');
 c.fillStyle=g;c.fillRect(0,0,W,H);grain(c,W,H,v*97+11,.05,1800);
 c.strokeStyle='#00000018';c.lineWidth=3;c.beginPath();c.roundRect(9,9,W-18,H-18,18);c.stroke();
 const suit=SUITS[Math.floor(v/13)],r=RANKS[v%13].replace('T','10'),ink=isRed(v)?'#b3122a':'#15181e';
 c.fillStyle=ink;
 const corner=()=>{c.font='bold '+(r.length>1?74:92)+'px Georgia, serif';c.fillText(r,r.length>1?50:46,60);c.font='66px Georgia, serif';c.fillText(suit,46,128)};
 corner();c.save();c.translate(W,H);c.rotate(Math.PI);corner();c.restore();
 const n=v%13+1,ax=100,ay=62,aw=W-2*ax,ah=H-2*ay;
 if(n===1){c.font='190px Georgia, serif';c.fillText(suit,W/2,H/2+8);
  c.strokeStyle=ink;c.globalAlpha=.25;c.lineWidth=3;c.beginPath();c.arc(W/2,H/2,104,0,tau);c.stroke();c.globalAlpha=1;return}
 if(n>10){
  // Original Blueback court frame: gilt border, suit-coloured monogram and corner suits.
  const fx=ax-8,fy=ay+8,fw=aw+16,fh=ah-16,fg=c.createLinearGradient(fx,fy,fx+fw,fy+fh);
  fg.addColorStop(0,'#f6e7bf');fg.addColorStop(.5,'#fff8e6');fg.addColorStop(1,'#ecd8a6');
  c.fillStyle=fg;c.beginPath();c.roundRect(fx,fy,fw,fh,14);c.fill();
  c.strokeStyle='#b88a34';c.lineWidth=5;c.stroke();c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.roundRect(fx+9,fy+9,fw-18,fh-18,10);c.stroke();
  c.fillStyle=ink;c.font='bold 150px Georgia, serif';c.fillText(r,W/2,H/2-6);
  c.font='44px Georgia, serif';c.fillText(suit,fx+30,fy+36);c.save();c.translate(fx+fw-30,fy+fh-36);c.rotate(Math.PI);c.fillText(suit,0,0);c.restore();
  c.font='600 20px Georgia, serif';c.fillStyle='#8a6a2a';c.fillText(['JACK','QUEEN','KING'][n-11],W/2,fy+fh-30);
  return;
 }
 c.font=(n>8?56:62)+'px Georgia, serif';
 for(const [px,py] of PIPS[n]){c.save();c.translate(ax+px*aw,ay+py*ah);if(py>.55)c.rotate(Math.PI);c.fillText(suit,0,4);c.restore()}
}
export function cardBack(c,W,H){
 c.fillStyle='#fbf8f1';c.fillRect(0,0,W,H);
 const x=16,y=16,w=W-32,h=H-32,g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#12336f');g.addColorStop(1,'#0a1f47');
 c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,14);c.fill();
 c.save();c.beginPath();c.roundRect(x+8,y+8,w-16,h-16,10);c.clip();
 c.strokeStyle='#d8b4654d';c.lineWidth=2;
 for(let k=-H;k<W+H;k+=26){c.beginPath();c.moveTo(k,0);c.lineTo(k+H,H);c.stroke();c.beginPath();c.moveTo(k,H);c.lineTo(k+H,0);c.stroke()}
 c.restore();
 c.strokeStyle='#e2be6f';c.lineWidth=3;c.beginPath();c.roundRect(x+8,y+8,w-16,h-16,10);c.stroke();
 c.fillStyle='#0b2150';c.beginPath();c.arc(W/2,H/2,58,0,tau);c.fill();c.strokeStyle='#e2be6f';c.lineWidth=4;c.stroke();
 c.fillStyle='#f0cf86';c.font='italic bold 72px Georgia, serif';c.fillText('B',W/2,H/2+4);
}

// ---- Dominoes (512x256, halves left/right) ---------------------------------------
export function dominoFace(c,W,H,v){
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#fffdf6');g.addColorStop(1,'#e8e0cf');
 c.fillStyle=g;c.fillRect(0,0,W,H);grain(c,W,H,v[0]*7+v[1]*13+5,.035,1200);
 c.fillStyle='#4b443a';c.fillRect(W/2-3,22,6,H-44);
 const sp=c.createRadialGradient(W/2-2,H/2-2,1,W/2,H/2,11);sp.addColorStop(0,'#fff3c4');sp.addColorStop(1,'#a77a2c');
 c.fillStyle=sp;c.beginPath();c.arc(W/2,H/2,10,0,tau);c.fill();
 const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
 for(let k=0;k<2;k++)for(const j of dots[v[k]]){
  const x=W/4+k*W/2+(j%3-1)*66,y=H/2+(Math.floor(j/3)-1)*66;
  const pg=c.createRadialGradient(x,y+3,6,x,y,22);pg.addColorStop(0,'#14120f');pg.addColorStop(.78,'#2b2722');pg.addColorStop(1,'#8d8576');
  c.fillStyle=pg;c.beginPath();c.arc(x,y,21,0,tau);c.fill();
 }
}
export function dominoBack(c,W,H){
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2a2530');g.addColorStop(1,'#141217');c.fillStyle=g;c.fillRect(0,0,W,H);
 c.strokeStyle='#c99b4d88';c.lineWidth=4;c.beginPath();c.roundRect(18,18,W-36,H-36,18);c.stroke();
 c.fillStyle='#d9b064';c.font='italic bold 110px Georgia, serif';c.fillText('B',W/2,H/2+6);
}

// ---- Chips --------------------------------------------------------------------
export function chipTop(c,W,H,base,edge){
 const r=W/2;c.fillStyle=base;c.fillRect(0,0,W,H);
 c.save();c.translate(r,r);
 for(let i=0;i<8;i++){c.save();c.rotate(i*tau/8);c.fillStyle=edge;c.fillRect(-14,-r,28,40);c.restore()}
 c.strokeStyle=edge;c.lineWidth=5;c.setLineDash([10,8]);c.beginPath();c.arc(0,0,r*.66,0,tau);c.stroke();c.setLineDash([]);
 const g=c.createRadialGradient(-10,-10,4,0,0,r*.55);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#e8dcc2');
 c.fillStyle=g;c.beginPath();c.arc(0,0,r*.54,0,tau);c.fill();
 c.fillStyle=base;c.font='italic bold 58px Georgia, serif';c.fillText('BB',0,4);c.restore();
}
export function chipSide(c,W,H,base,edge){c.fillStyle=base;c.fillRect(0,0,W,H);c.fillStyle=edge;for(let i=0;i<8;i++)c.fillRect(i*W/8+6,0,W/16,H)}

// ---- Felt and wood ------------------------------------------------------------
export function feltTile(c,W,H){
 c.fillStyle='#d8d8d8';c.fillRect(0,0,W,H);
 const r=rng(4242);
 for(let i=0;i<9000;i++){const l=150+r()*105|0;c.fillStyle=`rgba(${l},${l},${l},.35)`;const a=r()*tau,x=r()*W,y=r()*H,len=2+r()*5;c.fillRect(x,y,Math.abs(Math.cos(a))*len+1,Math.abs(Math.sin(a))*len+1)}
 c.fillStyle='#ffffff10';for(let a=0;a<W;a+=3)c.fillRect(a,0,1,H);
 c.fillStyle='#00000010';for(let a=0;a<H;a+=3)c.fillRect(0,a,W,1);
}
export function woodGrain(c,W,H){
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#6a2c16');g.addColorStop(.5,'#7d3a1d');g.addColorStop(1,'#5a2410');
 c.fillStyle=g;c.fillRect(0,0,W,H);const r=rng(77);
 for(let k=0;k<46;k++){
  const y0=r()*H,amp=2+r()*6,f=.01+r()*.02,ph=r()*tau;c.strokeStyle=r()<.5?'#3a1408':'#a25a2e';c.globalAlpha=.18+r()*.3;c.lineWidth=.6+r()*1.6;
  c.beginPath();for(let x=0;x<=W;x+=8)c.lineTo(x,y0+Math.sin(x*f+ph)*amp+Math.sin(x*f*3.1)*amp*.3);c.stroke();
 }
 c.globalAlpha=1;
}

// ---- Roulette wheel (1024x1024; radius 512 = wheel radius) -----------------------
export function wheelArt(c,W){
 const R=W/2,d=tau/37;c.translate(R,R);
 c.fillStyle='#2b120a';c.beginPath();c.arc(0,0,R,0,tau);c.fill();
 WHEEL.forEach((n,i)=>{
  const a=-Math.PI/2+i*d,col=n===0?'#0a7a4b':RED_NUMBERS.includes(n)?'#b3122a':'#131318';
  // Number ring (outer)
  c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.arc(0,0,R-6,a-d/2,a+d/2);c.closePath();c.fill();
  // Pocket ring: darker bowl so the ball's pocket reads as a recess.
  const pg=c.createRadialGradient(0,0,296,0,0,420);pg.addColorStop(0,col);pg.addColorStop(.55,shade(col,.55));pg.addColorStop(1,col);
  c.fillStyle=pg;c.beginPath();c.arc(0,0,420,a-d/2,a+d/2);c.arc(0,0,296,a+d/2,a-d/2,true);c.closePath();c.fill();
  c.save();c.rotate(i*d);c.fillStyle='#fff6df';c.font='bold 50px Georgia, serif';c.fillText(String(n),0,-466);c.restore();
 });
 c.strokeStyle='#e2b766';c.lineWidth=6;for(const r of [296,420,R-6]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.lineWidth=3;for(let i=0;i<37;i++){const a=-Math.PI/2+i*d+d/2;c.beginPath();c.moveTo(Math.cos(a)*420,Math.sin(a)*420);c.lineTo(Math.cos(a)*(R-6),Math.sin(a)*(R-6));c.stroke()}
 c.fillStyle='#3a1a0e';c.beginPath();c.arc(0,0,296,0,tau);c.fill();
}
function shade(hex,k){const n=parseInt(hex.slice(1),16);return '#'+[16,8,0].map(s=>Math.round(((n>>s)&255)*k).toString(16).padStart(2,'0')).join('')}

// ---- Craps layout (drawn in table units; caller scales) --------------------------
export function crapsLayout(c,LW,LH){
 const R=CRAPS,line='#f3e8c8d9',ink='#f6ecd0',lw=.016;
 const rect=([x0,y0,x1,y1],r=.04)=>{c.strokeStyle=line;c.lineWidth=lw;c.beginPath();c.roundRect(x0*LW,y0*LH,(x1-x0)*LW,(y1-y0)*LH,r);c.stroke()};
 const text=(t,x,y,size,color=ink,font='700',rot=0)=>{c.save();c.translate(x*LW,y*LH);c.rotate(rot);c.font=font+' '+size+'px Georgia, serif';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,0);c.restore()};
 rect(R.dc);text("DON'T COME BAR",(R.dc[0]+R.dc[2])/2,.52,.1,ink,'700',-Math.PI/2);
 const bw=(R.numbers[2]-R.numbers[0])/6;
 R.points.forEach((n,i)=>{const x0=R.numbers[0]+bw*i;rect([x0,R.numbers[1],x0+bw,R.numbers[3]],.03);
  c.strokeStyle='#f3e8c855';c.lineWidth=.008;c.beginPath();c.moveTo(x0*LW+.04,(R.numbers[1]+.07)*LH);c.lineTo((x0+bw)*LW-.04,(R.numbers[1]+.07)*LH);c.stroke();
  text(n===6?'SIX':n===9?'NINE':String(n),x0+bw/2,.18,n===6||n===9?.15:.22,n===6||n===9?'#ffe08a':ink,'900')});
 rect(R.come);text('COME',.33,(R.come[1]+R.come[3])/2,.3,'#ffd36a','italic 900');
 rect(R.field);text('FIELD',.2,(R.field[1]+R.field[3])/2,.15,'#ffe08a','900');
 text('2   ·   3   ·   4   ·   9   ·   10   ·   11   ·   12',.52,(R.field[1]+R.field[3])/2,.12,ink,'700');
 text('2 DOUBLE · 12 TRIPLE',.75,R.field[1]+.035,.055,'#f3e8c8aa','600');
 rect(R.dp);text("DON'T PASS BAR",.47,(R.dp[1]+R.dp[3])/2,.1,ink,'700');
 rect(R.pass,.08);text('PASS LINE',.47,(R.pass[1]+R.pass[3])/2,.2,'#ffffff','900');
 rect(R.props,.04);
 const cw=(R.props[2]-R.props[0])/2,ch=(R.props[3]-R.props[1])/7,labels={hard4:'HARD 4',hard10:'HARD 10',hard6:'HARD 6',hard8:'HARD 8',any7:'ANY 7',anycraps:'ANY CRAPS',roll2:'2',roll3:'3',roll11:'11',roll12:'12',horn:'HORN',ce:'C & E'};
 for(const [k,cell] of Object.entries(R.propCells)){const full=cell[2]===2,x0=R.props[0]+(full?0:cell[0]*cw),y0=R.props[1]+cell[1]*ch;
  rect([x0+.004,y0+.006,x0+(full?2*cw:cw)-.004,y0+ch-.006],.02);text(labels[k],x0+(full?cw:cw/2),y0+ch/2,full?.07:.065,k==='any7'?'#ff8f8f':ink,'700')}
}

// ---- Slot reel symbols: Howard's original Classic 777 symbol art, unchanged in design --
function pips(c,n,x,y,d){
 c.fillStyle='#211816';
 const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n];
 for(const j of dots){c.beginPath();c.arc(x+(j%3-1)*d,y+(Math.floor(j/3)-1)*d,d*.29,0,tau);c.fill()}
}
export function slotFace(c,W,H,v){
 const g=c.createLinearGradient(0,0,0,512);
 for(const [n,color] of [[0,'#ad9065'],[.2,'#ffefd1'],[.48,'#fffffc'],[.8,'#fff3d6'],[1,'#ab8355']])g.addColorStop(n,color);
 c.fillStyle=g;c.fillRect(0,0,512,512);grain(c,512,512,String(v).length*31,.03,900);
 if(Array.isArray(v)){c.fillStyle='#896233';c.fillRect(25,254,462,4);c.save();c.scale(1.75,1);pips(c,v[0],146,127,75);pips(c,v[1],146,385,75);c.restore();return}
 if(v==='CHERRY'){
  c.strokeStyle='#306530';c.lineWidth=17;
  for(const x of [159,342]){
   c.beginPath();c.moveTo(x,310);c.quadraticCurveTo(x,174,290,76);c.stroke();
   const red=c.createRadialGradient(x-30,280,4,x,316,96);red.addColorStop(0,'#fff');red.addColorStop(.22,'#fe2a40');red.addColorStop(1,'#720013');
   c.fillStyle=red;c.beginPath();c.arc(x,312,91,0,tau);c.fill()
  }return
 }
 if(v==='BELL'){c.fillStyle='#e09a0d';c.strokeStyle='#805215';c.lineWidth=12;c.beginPath();c.moveTo(77,347);c.bezierCurveTo(181,272,87,118,256,98);c.bezierCurveTo(425,118,331,272,435,347);c.closePath();c.fill();c.stroke();for(const y of [76,390]){c.beginPath();c.arc(256,y,31,0,tau);c.fill();c.stroke()}return}
 const label=({SEVEN:'7',TENX7:'7',DIAMOND:'♦'})[v]||String(v);
 if(v==='BAR'){c.fillStyle='#110e10';c.fillRect(30,150,452,212)}
 c.font='italic 1000 '+(label.length===1?430:155)+'px Georgia';
 c.lineWidth=16;c.strokeStyle='#612012';c.strokeText(label,254,282,436);c.lineWidth=9;c.strokeStyle='#ffcf57';c.strokeText(label,254,274,436);
 c.fillStyle=v==='BAR'?'#fff':v==='DIAMOND'?'#166da0':'#cf0016';c.fillText(label,254,274,436);
 if(v==='TENX7'){c.font='bold 90px Georgia';c.fillStyle='#170b09';c.fillText('10×',378,398)}
}

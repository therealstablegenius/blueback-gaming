// Blueback original card print and table layouts. No game logic or RNG.
// One entry per supplied public card, with stable indices for the poker raycast.
export function cardTableLayout(game,state,seat,selection=[]){
 const preview=!state;
 if(game==='baccarat'){
  const sides=preview?[[0,25],[37,49]]:[state.player||[],state.banker||[]];
  return sides.flatMap((values,side)=>values.map((value,i)=>({
   value,index:(side?sides[0].length:0)+i,x:(side?1.34:-1.34)+(i-(values.length-1)/2)*.72,
   y:-.18,w:.68,h:1.12,tilt:0,selected:false
  }))).filter(o=>Number.isInteger(o.value)&&o.value>=0&&o.value<52);
 }
 const values=preview?[0,25,37,49,9]:(state.hand||state.hands?.[seat]||[]);
 const w=Math.min(.87,4.95/Math.max(1,values.length));
 return values.map((value,index)=>({value,index,x:(index-(values.length-1)/2)*w,y:selection.includes(index)?.105:-.045,
  w:w*.94,h:w*1.55,tilt:-(index-(values.length-1)/2)*.025,selected:selection.includes(index)}))
  .filter(o=>Number.isInteger(o.value)&&o.value>=0&&o.value<52);
}
// Normalized pip grid. Row y positive means the lower half; the lower suits
// point inward on ace-to-ten faces. All artwork is generated locally.
const pipRows={
 1:[[0,0]],2:[[0,-2],[0,2]],3:[[0,-2],[0,0],[0,2]],
 4:[[-1,-2],[1,-2],[-1,2],[1,2]],
 5:[[-1,-2],[1,-2],[0,0],[-1,2],[1,2]],
 6:[[-1,-2],[1,-2],[-1,0],[1,0],[-1,2],[1,2]],
 7:[[-1,-2],[1,-2],[0,-1],[-1,0],[1,0],[-1,2],[1,2]],
 8:[[-1,-2],[1,-2],[0,-1],[-1,0],[1,0],[0,1],[-1,2],[1,2]],
 9:[[-1,-2],[1,-2],[-1,-.67],[1,-.67],[0,0],[-1,.67],[1,.67],[-1,2],[1,2]],
 10:[[-1,-2],[1,-2],[0,-1.33],[-1,-.67],[1,-.67],[-1,.67],[1,.67],[0,1.33],[-1,2],[1,2]]
};
export const cardPips=rank=>pipRows[rank]?.map(p=>p.slice())||[];
export function printCard(ctx,value){
 const W=320,H=528,suit=['♠','♥','♦','♣'][Math.floor(value/13)],rank=value%13+1;
 const ink=Math.floor(value/13)===1||Math.floor(value/13)===2?'#a01529':'#17212a';
 ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H);
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#f0ebdf';ctx.fillRect(0,0,W,H);
 // Subtle paper fibers, deterministic and independent of application RNG.
 ctx.fillStyle='#c8bfa916';for(let i=0;i<1600;i++){const x=(i*83+11)%W,y=(i*193+29)%H;ctx.fillRect(x,y,1+(i%3===0),1)}
 ctx.fillStyle=ink;
 const corner=()=>{ctx.font='bold 41px Georgia';ctx.fillText(['','A',2,3,4,5,6,7,8,9,10,'J','Q','K'][rank],31,34);
  ctx.font='35px Georgia';ctx.fillText(suit,31,71)};
 corner();ctx.save();ctx.translate(W,H);ctx.rotate(Math.PI);corner();ctx.restore();
 if(rank<=10){
  for(const [x,y] of pipRows[rank]){
   ctx.save();ctx.translate(W/2+x*61,H/2+y*70);if(y>0)ctx.rotate(Math.PI);
   ctx.font=(rank===1?'157':'64')+'px Georgia';ctx.fillText(suit,0,0);ctx.restore();
  }
 }else{
  // Original two-way court crest; not copied from a commercial deck.
  ctx.strokeStyle='#b19a69';ctx.lineWidth=2;ctx.strokeRect(64,98,192,332);
  for(const turn of [0,1]){
   ctx.save();if(turn){ctx.translate(W,H);ctx.rotate(Math.PI)}
   ctx.fillStyle='#dac89f';ctx.fillRect(76,110,168,150);
   ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(85,255);ctx.lineTo(108,188);ctx.lineTo(160,166);ctx.lineTo(212,188);ctx.lineTo(235,255);ctx.closePath();ctx.fill();
   ctx.fillStyle='#f0e1c4';ctx.beginPath();ctx.ellipse(160,165,31,41,0,0,2*Math.PI);ctx.fill();
   ctx.fillStyle='#986e42';ctx.beginPath();ctx.moveTo(124,147);ctx.lineTo(116,118);ctx.lineTo(143,129);ctx.lineTo(160,108+(rank===11?8:0));ctx.lineTo(177,129);ctx.lineTo(204,118);ctx.lineTo(196,147);ctx.closePath();ctx.fill();
   ctx.strokeStyle='#55402e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(151,164);ctx.lineTo(145,164);ctx.moveTo(169,164);ctx.lineTo(175,164);ctx.moveTo(156,187);ctx.lineTo(165,187);ctx.stroke();
   ctx.fillStyle='#ede0b5';ctx.font='bold 42px Georgia';ctx.fillText(['J','Q','K'][rank-11],160,230);
   ctx.fillStyle=ink;ctx.font='36px Georgia';ctx.fillText(suit,94,146);ctx.restore();
  }
 }
 ctx.restore();
}
export function printTable(ctx,game,preview){
 const bac=game==='baccarat',W=1360,H=512;
 ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H);
 ctx.fillStyle=bac?'#532331':'#17483b';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#ffffff0b';for(let x=0;x<W;x+=5)ctx.fillRect(x,0,1,H);
 ctx.fillStyle='#00000011';for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
 ctx.strokeStyle='#bda371';ctx.lineWidth=2;ctx.strokeRect(20,20,W-40,H-40);
 ctx.fillStyle='#e9d6ad';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 34px Georgia';
 if(bac){
  ctx.fillText('PLAYER',W*.25,60);ctx.fillText('BANKER',W*.75,60);
  ctx.strokeStyle='#bda37199';ctx.beginPath();ctx.moveTo(W/2,38);ctx.lineTo(W/2,H-38);ctx.stroke();
  // Static slots are guides only, not inferred hand values.
  ctx.strokeStyle='#d4b98b50';ctx.lineWidth=2;
  for(const x of [W*.25,W*.75]){ctx.beginPath();ctx.roundRect(x-295,113,590,302,18);ctx.stroke()}
 }else ctx.fillText(preview?'CARD PREVIEW':'YOUR HAND',W/2,48);
 if(bac&&preview){ctx.font='20px system-ui';ctx.fillText('CARD PREVIEW',W/2,H-39)}
 ctx.restore();
}

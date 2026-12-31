// Offline diagram rendering evidence, not browser screenshots.
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {performance} from 'node:perf_hooks';
import {circularTransfer,atFraction,TIERS} from './transfer.mjs';
import {diagram} from './diagram.mjs';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require(process.env.CANVAS_MODULE||'@napi-rs/canvas');
const dir=process.argv[2]||'.';fs.mkdirSync(dir,{recursive:true});
const results=[];
for(const [scenario,ri,rf] of [['raise',8e6,16e6],['lower',16e6,8e6]]){
 const t=circularTransfer(4e14,ri,rf);
 const record={scenario,totalDv:t.totalDv,coastSeconds:t.coastSeconds,midpoint:atFraction(t,.5),tierSegments:TIERS};
 for(const [tier,size] of [['medium',800],['mobile',390]]){
  const img=await loadImage(Buffer.from(diagram(t,.5,tier)));
  const canvas=createCanvas(size,Math.round(size*332/400)),ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  fs.writeFileSync(dir+'/'+scenario+'-'+tier+'.png',canvas.toBuffer('image/png'));
 }results.push(record);
}
let checksum=0;
const t=circularTransfer(4e14,8e6,16e6),start=performance.now();
for(let i=0;i<100000;i++)checksum+=atFraction(t,(i%1000)/1000).radius;
const elapsed=performance.now()-start;
fs.writeFileSync(dir+'/numeric-evidence.json',JSON.stringify({results,benchmark:{calls:100000,hostNodeWallMs:elapsed,checksum,notFrameRate:true}},null,2)+'\n');

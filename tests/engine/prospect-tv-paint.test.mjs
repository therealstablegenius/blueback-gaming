// Deterministic source-level accounting. No browser performance claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const source=readFileSync(new URL('../../axiom0-casino/floor/prospect.js',import.meta.url),'utf8');
const before=source.replace("// The fallback title cards are static for a channel and power state. Reuse\n// their canvas pixels until the content changes instead of repainting and\n// flagging a texture upload every 80 ms. Keep the live video path independent.\nconst prospectTVPaint = new WeakMap();\nfunction paintProspectTV(tv, on) {\n  const c = tv.canvas, w = c.width, h = c.height, texture = tv.tex;\n  const previous = prospectTVPaint.get(tv);\n  if (previous?.canvas === c && previous.texture === texture && previous.w === w && previous.h === h && previous.channel === tv.v && previous.on === on) return;\n  const x = c.getContext('2d'), v = TV_VIDEOS[tv.v % TV_VIDEOS.length], doom = v.artist === 'MF DOOM', cx = w / 2;","function paintProspectTV(tv, on) {\n  const c = tv.canvas, x = c.getContext('2d'), w = c.width, h = c.height, v = TV_VIDEOS[tv.v % TV_VIDEOS.length], doom = v.artist === 'MF DOOM', cx = w / 2;")
  .replace("x.strokeStyle = '#374151'; x.lineWidth = 4; for (let k", "x.strokeStyle = '#374151'; for (let k")
  .replace("  texture.needsUpdate = true;\n  prospectTVPaint.set(tv, { canvas: c, texture, w, h, channel: tv.v, on });","  tv.tex.needsUpdate = true;");
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(before)+'\0').update(before).digest('hex'),'06b38ef34cd81e48c90e2d8c62a600f3c7d72d3a');
const fn=s=>s.slice(s.indexOf('function paintProspectTV'),s.indexOf('function nextVideo()'));
const videos=[{artist:'MF DOOM',title:'Fixture A'},{artist:'Other',title:'Fixture B'}];
const paintBefore=new Function('TV_VIDEOS',fn(before)+'\nreturn paintProspectTV;')(videos);
const paintAfter=new Function('TV_VIDEOS','const prospectTVPaint=new WeakMap();\n'+fn(source)+'\nreturn paintProspectTV;')(videos);
function mock(initialWidth=1){
  let frames=0,ops=[],uploads=0,width=initialWidth;
  // Record effective drawing state, not redundant property assignments.
  const ctx=new Proxy({}, {get(t,p){if(p==='lineWidth')return width;return (...args)=>{if(p==='createLinearGradient')return {addColorStop:(...v)=>ops.push(['stop',...v])};ops.push(p==='stroke'?['stroke',width]:[p,...args]);};},set(t,p,v){if(p==='lineWidth'){width=v;return true;}ops.push([p,typeof v==='object'?'gradient':v]);return true;}});
  const tv={v:0,canvas:{width:512,height:289,getContext(){frames++;ops=[];return ctx}},tex:{set needsUpdate(v){if(v)uploads++;}}};
  return {tv,read:()=>({frames,uploads,ops:JSON.stringify(ops)})};
}
test('static screens reuse draw operations; power and channel changes each invalidate independently',()=>{
  const b=Array.from({length:7},()=>mock(4)),a=Array.from({length:7},()=>mock());
  for(let frame=0;frame<120;frame++){
    const on=frame>=40&&frame<80;
    for(let i=0;i<7;i++){
      if(frame===55&&i===2)b[i].tv.v=a[i].tv.v=1;
      paintBefore(b[i].tv,on);paintAfter(a[i].tv,on);
      assert.equal(a[i].read().ops,b[i].read().ops);
    }
  }
  const sum=(entries,k)=>entries.reduce((n,v)=>n+v.read()[k],0);
  assert.deepEqual([sum(b,'uploads'),sum(a,'uploads')],[840,22]);
  assert.deepEqual([sum(b,'frames'),sum(a,'frames')],[840,22]);
  console.log('Prospect static-card scans: 840 settled-equivalent traces, 840 -> 22 invalidations');
});
test('canvas dimensions and texture identity invalidate the cache',()=>{
  const m=mock();paintAfter(m.tv,false);paintAfter(m.tv,false);
  assert.equal(m.read().uploads,1);
  m.tv.canvas.width=256;paintAfter(m.tv,false);assert.equal(m.read().uploads,2);
  let newUploads=0;m.tv.tex={set needsUpdate(v){if(v)newUploads++}};
  paintAfter(m.tv,false);paintAfter(m.tv,false);assert.equal(newUploads,1);
});

test('groove strokes explicitly match the settled baseline on the first paint',()=>{
  const b=mock(),a=mock();b.tv.v=a.tv.v=1;
  paintBefore(b.tv,false);const first=b.read().ops;
  paintBefore(b.tv,false);const settled=b.read().ops;
  assert.notEqual(first,settled,'baseline had persistent canvas lineWidth state');
  paintAfter(a.tv,false);assert.equal(a.read().ops,settled);
  paintAfter(a.tv,false);assert.equal(a.read().uploads,1);
  // A resize resets real Canvas context state; the explicit stroke must still be set.
  const r=mock();r.tv.v=1;paintAfter(r.tv,false);assert.equal(r.read().ops,settled);
});

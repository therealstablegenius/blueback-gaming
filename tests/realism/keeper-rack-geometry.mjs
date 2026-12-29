import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const base='8d458c7e3d1f57eb7161152016daa184ecbc1c3d', floor='axiom0-casino/floor/', path=floor+'keeper-view.js';
const eps = 1e-8;
function extract(s) {
  const a = s.indexOf('  s1(L, end)'), b = s.indexOf('  s2(L, end)');
  if (a < 0 || b <= a) throw Error('store method missing');
  return s.slice(a,b);
}
function capture(source, end) {
  const hashLine = source.match(/^const hash = .*;$/m)?.[0];
  if (!hashLine) throw Error('hash missing');
  const box = 'unit box', std = (...a) => a, lit = (...a) => ['lit', ...a];
  const calls = { room: [], add: [], many: [], signs: [] };
  const sign = (text, h, opts) => ({ text, h, opts, position:{set(...v){this.xyz=v;}} });
  const v = { room(...a){calls.room.push(a);}, add(...a){calls.add.push(a);}, many(g,m,a){calls.many.push({g,m,a});}, set:{add(s){calls.signs.push(s);}} };
  new Function('box','std','lit','sign','v','end',hashLine+'\nconst view = ( { '+extract(source)+' } ); view.s1.call(v, {}, end);')(box,std,lit,sign,v,end);
  return calls;
}
function audit(before, after, levels, book, gps) {
  let assertions=0; const check=(ok,msg)=>{assertions++;if(!ok)throw Error(msg);};
  const equal=(a,b,msg)=>check(JSON.stringify(a)===JSON.stringify(b),msg);
  const near=(a,b,msg)=>check(Math.abs(a-b)<eps,msg);
  const stages = new Function('return '+book.match(/export const STAGES = (\[[\s\S]*?\n\]);/)[1])();
  const level=new Function('STAGES',levels.replace(/^import .*;\n/gm,'').replace('export function level','function level')+'\nreturn level;')(stages);
  const px=Number(gps.match(/export const PX = (\d+)/)[1]);
  check(before.replace(extract(before),'')===after.replace(extract(after),''),'only s1 body changes');
  const rows = [];
  for(let k=0;k<9;k++){
    const L=level(k,1), end=L.len/px, a=capture(before,end), b=capture(after,end);
    equal(L.floors,[[0,L.len]],'stage floor continuous');
    equal(a.room,b.room,'room unchanged'); equal(a.add,b.add,'coolers unchanged');
    equal(a.signs,b.signs,'signs unchanged'); equal(a.many,b.many.slice(0,2),'shelves and goods unchanged byte-for-byte as tuples');
    check(a.many.length===2&&b.many.length===3,'one new instanced mesh batch');
    const shelf=b.many[0].a, goods=b.many[1].a, frame=b.many[2].a;
    const nb=shelf.length/3; check(frame.length===14*nb,'14 boxes each bay'); check(goods.length===21*nb,'original goods count');
    let maxFootGap=0; const min=(a,i)=>a[i]-a[i+3]/2, max=(a,i)=>a[i]+a[i+3]/2;
    for(let n=0;n<nb;n++){
      const board=shelf.slice(n*3,n*3+3), p=frame.slice(n*14,n*14+14);
      for(let i=0;i<8;i+=2){
        const foot=p[i], leg=p[i+1]; near(min(foot,1),0,'plate grounds to deck'); maxFootGap=Math.max(maxFootGap,Math.abs(min(foot,1)));
        check(min(leg,1)<=max(foot,1)&&max(leg,1)>max(board[2],1),'post overlaps foot and supports top');
        check(min(foot,0)>=-16-eps&&max(foot,0)<=end+16+eps,'foot on corridor x');
        check(min(foot,2)>=-3.4-eps&&max(foot,2)<=2.2+eps,'foot on corridor z');
        check(min(foot,2)>-3.175,'foot clear of room wall');
        for(const sh of board){
          check(leg[0]>=min(sh,0)&&leg[0]<=max(sh,0)&&leg[2]>=min(sh,2)&&leg[2]<=max(sh,2),'upright connects shelf footprint');
        }
      }
      for(let j=0;j<3;j++)for(let side=0;side<2;side++){
        const beam=p[8+2*j+side], sh=board[j];
        near(max(beam,1),min(sh,1),'beam top meets board underside');
        for(const leg of [p[1+side*2],p[5+side*2]])check(min(beam,0)<=max(leg,0)&&max(beam,0)>=min(leg,0)&&Math.abs(beam[2]-leg[2])<eps,'beam supported by two posts');
        check(min(beam,2)>=min(sh,2)&&max(beam,2)<=max(sh,2),'beam under board');
      }
      const prod=goods.slice(n*21,n*21+21);
      for(const g of prod)for(const leg of [p[1],p[3],p[5],p[7]])check(max(g,0)<=min(leg,0)+eps||min(g,0)>=max(leg,0)-eps||max(g,2)<=min(leg,2)+eps||min(g,2)>=max(leg,2)-eps,'product clears posts');
      for(const sh of board)check(min(sh,1)>0&&min(sh,2)>-3.175,'old board neither contacts floor nor rear wall');
    }
    rows.push({series:k+1,endM:end,bays:nb,boards:shelf.length,goods:goods.length,originalSupportedBoards:0,newSupportedBoards:shelf.length,groundedFeet:nb*4,frameBoxes:frame.length,addedTriangles:frame.length*12,addedMeshBatches:1,maxFootGapM:maxFootGap});
  }
  return {assertions,rows};
}

const before=execFileSync('git',['show',base+':'+path],{encoding:'utf8'});
const after=readFileSync(path,'utf8'), levels=readFileSync(floor+'keeper-levels.js','utf8'), book=readFileSync(floor+'keeper-book.js','utf8'), gps=readFileSync(floor+'keeper-gps.js','utf8');
const results=audit(before,after,levels,book,gps);
const controls=[
['floating plate',after.replace('0.006, z, 0.09','0.04, z, 0.09')],
['disconnected beam',after.replace('y - 0.05, z, 2.35','y - 0.08, z, 2.35')],
['post displacement',after.replace('[-1.15, 1.15]','[-0.9, 0.9]').replace('[-3.095, -2.605]','[-3.095, -2.7]')],
['changed products',after.replace('0.24, h, 0.26, col','0.25, h, 0.26, col')],
['unrelated edit',after.replace('this.time = 0;','this.time = 1;')]];
for(const [name,mut] of controls){assert.notEqual(mut,after,name);assert.throws(()=>audit(before,mut,levels,book,gps),Error,name);}
console.log(JSON.stringify({...results,negativeControls:controls.length},null,2));

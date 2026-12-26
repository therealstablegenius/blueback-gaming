import test from 'node:test';
import assert from 'node:assert/strict';
import { allRoutes } from '../../public/genine/routes.js';
import { makeRun } from '../../public/genine/core.js';
import { facadeWindows, facadeParts, worldPart, WINDOW } from '../../public/genine/facades.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

function eachBuilding(cb) {
  for(const entry of allRoutes()) {
    const run=makeRun(entry.chapterId,entry.routeNumber);
    if(!['city','industrial','storm','void'].includes(run.chapter.theme))continue;
    for(const side of [-1,1])for(let z=8;z<run.length;z+=29){
      const i=Math.floor(z/29), h=4+((i*7+run.chapter.id*3)%13),w=6+(i%3)*3,d=12+(i%4)*2,x=side*(15+(i%2)*4);
      cb({w,h,d,side,index:i},run,z,x);
    }
  }
}

test('original facade frame and pane interlock with every synthetic building on all city routes',()=>{
  let buildings=0,panes=0,street=0;
  eachBuilding((building,run,z,x)=>{
    buildings++;
    for(const compact of [false,true]){
      const plan={...building,compact},pose=run.route.sample(z,x);
      for(const win of facadeWindows(plan)){
        panes++;street+=win.face==='street';
        const parts=facadeParts(plan,win);
        assert.equal(parts.length,compact?5:6);
        for(const piece of parts){
          const transformed=worldPart(piece,pose);
          const dx=transformed.x-pose.x,dz=transformed.z-pose.z;
          near(dx*Math.cos(pose.angle)-dz*Math.sin(pose.angle),piece.x);
          near(dx*Math.sin(pose.angle)+dz*Math.cos(pose.angle),piece.z);
          const outset=win.face==='approach'?-piece.z-building.d/2:-building.side*piece.x-building.w/2;
          const contact=outset-piece.sz/2;
          near(contact,piece.kind==='frame'?-WINDOW.embed:-.008);
          const span=win.face==='approach'?Math.abs(piece.x)+piece.sx/2:Math.abs(piece.z)+piece.sx/2;
          assert.ok(span<=(win.face==='approach'?building.w:building.d)/2);
          assert.ok(piece.y-piece.sy/2>0 && piece.y+piece.sy/2<=building.h);
        }
      }
    }
  });
  assert.ok(buildings>500 && panes>5000 && street>0);
});

test('desktop and compact budgets use at most three material groups and compact omits sill',()=>{
  eachBuilding((b)=>{
    const desktop=facadeWindows(b).flatMap(win=>facadeParts(b,win));
    const compact={...b,compact:true};
    const low=facadeWindows(compact).flatMap(win=>facadeParts(compact,win));
    assert.ok(low.length<desktop.length);
    for(const parts of [desktop,low]) assert.ok(new Set(parts.map(p=>p.kind)).size<=3);
    assert.ok(desktop.length<=6*6*(3+Math.floor((b.d-2)/2.6)));
  });
});

test('record reproducible baseline road resampling drift and new bounded object counts',()=>{
  let bodies=0,oldWindows=0,maxError=0,maxAngle=0,floating=0,hidden=0,highParts=0,compactParts=0,highWindows=0,compactWindows=0;
  eachBuilding((b,run,z,x)=>{
    bodies++;
    const p=run.route.sample(z,x);
    for(let y=2;y<b.h-.5;y+=2.5)for(let wx=-2;wx<=2;wx+=2){
      const old=run.route.sample(Math.max(0,z-b.d/2-.03),x+wx),dx=old.x-p.x,dz=old.z-p.z;
      const rz=dx*Math.sin(p.angle)+dz*Math.cos(p.angle);
      const angle=Math.atan2(Math.sin(old.angle-p.angle),Math.cos(old.angle-p.angle));
      const outward=-rz-b.d/2,half=.025*Math.abs(Math.cos(angle))+.4*Math.abs(Math.sin(angle));
      oldWindows++;maxError=Math.max(maxError,Math.abs(outward-.03));maxAngle=Math.max(maxAngle,Math.abs(angle));
      if(outward-half>.01)floating++;
      if(outward+half<0)hidden++;
    }
    for(const compact of [false,true]){
      const b2={...b,compact},wins=facadeWindows(b2),n=wins.flatMap(win=>facadeParts(b2,win)).length;
      if(compact){compactParts+=n;compactWindows+=wins.length;}else{highParts+=n;highWindows+=wins.length;}
    }
  });
  console.log(JSON.stringify({bodies,oldWindows,maxCenterOffsetErrorM:maxError,maxAngularErrorDegrees:maxAngle*180/Math.PI,floatingOver1cm:floating,fullyBehindWall:hidden,highWindows,compactWindows,highParts,compactParts,candidateFrameBackM:-WINDOW.embed,candidatePaneBackM:-.008}));
  assert.ok(maxError>.1&&floating>0&&hidden>0);
});

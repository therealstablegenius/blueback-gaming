import test from 'node:test';
import assert from 'node:assert/strict';
import {circularTransfer, atFraction, TIERS} from './transfer.mjs';
import {diagram} from './diagram.mjs';
import {readFileSync} from 'node:fs';

const cases=[[8e6,16e6],[16e6,8e6],[8e6,8e6]];
const mu=4e14;
const paths=s=>[...s.matchAll(/<path data-quarter="(\d)" d="M 200 162 L ([\d.-]+) ([\d.-]+) A ([\d.]+) ([\d.]+) 0 0 0 ([\d.-]+) ([\d.-]+) Z"/g)].map(m=>m.slice(1).map(Number));
const close=(a,b,e)=>assert.ok(Math.abs(a-b)<e,`${a} versus ${b}`);

// Independently approximate swept area by the shoelace integral, not Kepler's equation.
function area(t, quarter){
  const n=2048;
  let a=atFraction(t,quarter/4), sum=0;
  for(let j=1;j<=n;j++){
    const b=atFraction(t,(quarter+j/n)/4);
    sum+=a.x*b.y-a.y*b.x;a=b;
  }
  return sum/2;
}
test('draw four equal-time sectors with original focus and ellipse radii, independently check area',()=>{
  let checked=0, maxError=0, maxAreaRelativeError=0;
  for(const [ri,rf] of cases){
    const t=circularTransfer(mu,ri,rf);
    const expected=Math.PI*t.a*t.a*Math.sqrt(1-t.e*t.e)/8;
    for(let i=0;i<4;i++){
      const err=Math.abs(area(t,i)/expected-1);
      maxAreaRelativeError=Math.max(err,maxAreaRelativeError);assert.ok(err<2e-7);
    }
    for(const tier of Object.keys(TIERS))for(const f of [0,.25,.5,.75,1]){
      const svg=diagram(t,f,tier),p=paths(svg),k=143/Math.max(ri,rf);
      assert.equal(p.length,4);
      for(let i=0;i<4;i++){
        const [id,sx,sy,rx,ry,ex,ey]=p[i],a=atFraction(t,i/4),b=atFraction(t,(i+1)/4);
        assert.equal(id,i+1);
        for(const [v,w] of [[sx,200+a.x*k],[sy,162-a.y*k],[ex,200+b.x*k],[ey,162-b.y*k],[rx,t.a*k],[ry,t.a*Math.sqrt(1-t.e*t.e)*k]]){
          const err=Math.abs(v-w);close(err,0,.00051);maxError=Math.max(maxError,err);
        }
        if(i)assert.deepEqual([sx,sy],p[i-1].slice(-2));
        checked++;
      }
      assert.ok(svg.indexOf('id="equal-time-sectors"')<svg.indexOf('<polyline'));
      assert.ok(svg.indexOf('id="equal-time-sectors"')<svg.indexOf('stroke="#73c6e4"'));
      assert.match(svg,/Four shaded sectors cover equal areas/);
    }
  }
  console.log(JSON.stringify({sectors:checked,maxCoordinateErrorSvgUnits:maxError,maxAreaRelativeError,independentAreaIntegrationSamples:3*4*2048}));
});
test('sector geometry is stable while the marker moves and when switching render tiers',()=>{
  for(const [ri,rf] of cases){
    const t=circularTransfer(mu,ri,rf),ref=paths(diagram(t,0,'medium'));
    assert.equal(ref.length,4);
    for(const tier of Object.keys(TIERS))for(let f=0;f<=10;f++)assert.deepEqual(paths(diagram(t,f/10,tier)),ref);
    const theta=(x,y)=>Math.atan2(162-y,x-200);
    const sweeps=ref.map(([,sx,sy,,,ex,ey])=>theta(ex,ey)-theta(sx,sy));
    if(ri<rf)assert.ok(sweeps[0]>sweeps[3]*1.4);
    if(ri>rf)assert.ok(sweeps[3]>sweeps[0]*1.4);
    if(ri===rf)for(const a of sweeps)close(a,Math.PI/4,.00002);
  }
});
test('equal-time sector label shows the actual quarter duration and bounded edge cases stay finite',()=>{
  const t=circularTransfer(mu,8e6,16e6);
  assert.ok(diagram(t,0).includes('4 equal-time sectors · '+(t.coastSeconds/240).toFixed(1)+' min each'));
  for(const [ri,rf] of [[1e3,1e5],[1e5,1e3],[1e8,1e10],[1e10,1e8]])for(const grav of [1e6,1e22]){
    const svg=diagram(circularTransfer(grav,ri,rf),.5,'mobile');assert.equal(paths(svg).length,4);assert.doesNotMatch(svg,/NaN|Infinity/);
  }
  assert.match(readFileSync(new URL('./index.html',import.meta.url),'utf8'),/Kepler’s second law/);
});

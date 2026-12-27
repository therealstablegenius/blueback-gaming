import {test,expect} from '@playwright/test';
test('nine rooms compile and release scoped resources',async({page},info)=>{
 test.setTimeout(180000);
 const errors=[];
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.AXIOM_AUDIT_URL||'http://localhost:5173/?audit=1',{waitUntil:'networkidle'});
 const report=await page.evaluate(()=>window.__AXIOM_AUDIT__());
 await info.attach('renderer-audit.json',{body:JSON.stringify(report,null,2),contentType:'application/json'});
 console.log(JSON.stringify({baseline:report.baseline,delta:report.totalBaselineDelta,rows:report.rooms.map(r=>[r.roomId,r.leaked,r.rigs,r.errors,r.shaderIssues.length]),errors}));
 expect(errors).toEqual([]);expect(report.rooms).toHaveLength(10);
 expect(report.passed).toBe(true);
 expect(report.totalBaselineDelta.geometries).toBeLessThanOrEqual(0);
 expect(report.totalBaselineDelta.textures).toBeLessThanOrEqual(0);
 expect(report.captureBytes).toBeGreaterThan(0);expect(report.viewport).toEqual([256,160]);
});

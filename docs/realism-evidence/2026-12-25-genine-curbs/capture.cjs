const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [name,w,h,touch] of [['desktop',1280,720,false],['touch',390,844,true]]){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8791/realism-fixture.html');await p.waitForFunction(()=>window.ready&&window.statusText.includes('3D · Blueback PBR 3/3'),{},{timeout:30000});await p.waitForTimeout(1000);await p.evaluate(()=>window.draw());await p.waitForTimeout(200);await p.screenshot({path:'evidence/'+process.argv[2]+'-'+name+'.png'});console.log(name,await p.evaluate(()=>window.statusText),errors);assert.equal(errors.length,0);await p.close();
}await b.close()})().catch(e=>{console.error(e);process.exit(1)});

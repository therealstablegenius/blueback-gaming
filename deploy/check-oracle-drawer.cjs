// DOM-only diagnostic: load the real Oracle markup, CSS and phone HUD while
// intentionally suppressing the rest of the application (no world, no WebGL).
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.FLOOR_ROOT||'axiom0-casino/floor',out=process.env.EVIDENCE||'oracle-drawer-evidence';
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const html=(await fs.readFile(path.join(root,'index.html'),'utf8'))
   .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'')
   .replace('</head>','<link rel="stylesheet" href="/floor.css"><link rel="stylesheet" href="/phone-hud.css"></head>')
   .replace(/<body\b[^>]*>/,'<body data-room="walk" data-view="room">')
   .replace('id="room-walk" hidden','id="room-walk"').replace('id="casinoMain" hidden','id="casinoMain"')
   .replace('id="opening" aria-label','id="opening" hidden aria-label').replace('</body>','<script type="module" src="/phone-hud.js"></script></body>');
 const server=http.createServer(async(req,res)=>{
   const file=path.basename(new URL(req.url,'http://localhost').pathname)||'index.html';
   if(!['index.html','floor.css','phone-hud.css','phone-hud.js'].includes(file)){res.writeHead(404).end();return;}
   res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(file==='index.html'?html:await fs.readFile(path.join(root,file)));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-gpu','--mute-audio']});
 const evidence=[];
 try{for(const [name,width,height] of [['portrait',390,844],['compact',320,568],['landscape',568,320]]){
  const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)&&r.request().method()==='GET'?r.continue():r.abort());
  const p=await ctx.newPage();await p.goto(origin+'/index.html');await p.waitForFunction(()=>window.PhoneHud&&document.querySelector('#ph-menu')?.getClientRects().length);
  const menu=p.locator('#ph-menu'),box=p.locator('#ph-sheet'),question=p.locator('#owQuestion'),chess=p.locator('#ocOpen'),sound=p.locator('#owSound');
  assert.ok(await question.isHidden()&&await chess.isHidden(),'closed drawer should hide both');
  const targets={};const open=async(name)=>{await menu.tap();const target=p.locator('#ph-tabs').getByRole('button',{name,exact:true,includeHidden:true});await target.tap();assert.ok(await box.isVisible());assert.equal(await target.getAttribute('aria-pressed'),'true')};
  const measure=async(label,l)=>{await l.scrollIntoViewIfNeeded();const x=await l.evaluate(e=>{let r=e.getBoundingClientRect();return {w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),x:r.x,y:r.y}});targets[label]=x;assert.ok(x.hit&&x.w>=24&&x.h>=24,JSON.stringify(x))};
  await p.screenshot({path:path.join(out,name+'-closed.png')});
  await open('MENU');await measure('sound',sound);await open('TALK');await measure('question',question);
  await question.tap();await question.fill('What is courage?');assert.equal(await question.inputValue(),'What is courage?');
  await p.screenshot({path:path.join(out,name+'-talk.png')});
  await open('DO');await measure('chess',chess);await chess.tap();await p.screenshot({path:path.join(out,name+'-do.png')});
  evidence.push({name,width,height,targets});await ctx.close();
 }
 await fs.writeFile(path.join(out,'drawer-targets.json'),JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence));
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

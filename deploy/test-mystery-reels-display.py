import os, json, pathlib, threading, functools, http.server, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else pathlib.Path(__file__).resolve().parent
OUT = ROOT / 'evidence'
OUT.mkdir(exist_ok=True)
MAIN = 'axiom0-casino/floor/mystery-reels.html'
# Same browser-only deterministic entropy for both captures, never shipped.
# 15 nonbonus symbols once; actual roll uses existing engine and page controls.
VALUES = [0, 1, 3, 6, 10, 15, 21, 29, 39, 48, 55, 62, 72, 82, 98]
MEASURE = """() => {
 const cells=[...document.querySelectorAll('.cell')];
 const bounds=e=>e.getBoundingClientRect();
 const clipped=(e,within)=>{
   const r=document.createRange();r.selectNodeContents(e); const b=bounds(within);
   return Array.from(r.getClientRects()).some(x=>x.left<b.left-0.6||x.right>b.right+0.6||x.top<b.top-0.6||x.bottom>b.bottom+0.6);
 };
 return {viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,
    grid:{width:bounds(document.querySelector('.grid')).width,height:bounds(document.querySelector('.grid')).height},
    cells:cells.map(c=>({label:c.querySelector('.n').textContent,glyph:c.querySelector('.g').textContent,
     clipped:clipped(c.querySelector('.n'),c)||clipped(c.querySelector('.g'),c),
     labelFont:getComputedStyle(c.querySelector('.n')).fontSize,
     size:[bounds(c).width,bounds(c).height],class:c.className})),
    controls:['spinBtn','betMinus','betPlus','endBtn'].map(id=>{const b=bounds(document.getElementById(id));return [id,b.width,b.height]}),
    receipt:['receipt-cost','receipt-return','receipt-net','receipt-kind'].map(id=>document.getElementById(id).textContent),
    balance:document.getElementById('balance').textContent,
    banner:document.getElementById('banner').textContent,
    history:document.getElementById('history').textContent,
    locked:['startBalance','lossLimit','timeLimit'].every(id=>document.getElementById(id).disabled),
    count:cells.length };
}"""
# Check every label using cloned cells in place, then restore the untouched actual result.
LABELS = """() => {
 const c=document.querySelector('.cell'),n=c.querySelector('.n');
 const save=n.textContent, results=[];
 for (const [id,name] of Object.entries(MysteryReels.NAMES)){
   n.textContent=name.toUpperCase();
   const range=document.createRange();range.selectNodeContents(n);const b=c.getBoundingClientRect();
   const rects=[...range.getClientRects()];
   results.push({id,name,clipped:rects.some(x=>x.left<b.left-.6||x.right>b.right+.6||x.top<b.top-.6||x.bottom>b.bottom+.6),lines:rects.length});
 }
 n.textContent=save;
 return results;
}"""
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self, *args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
results={}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox','--disable-dev-shm-usage'])
 for mode,width,height,touch in [('desktop',1280,1000,False),('touch',320,900,True),('touch390',390,844,True)]:
  for variant in ['before','after']:
   ctx=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=touch,has_touch=touch,reduced_motion='reduce')
   page=ctx.new_page(); errs=[]; external=[]
   page.on('pageerror',lambda e:errs.append(str(e)))
   page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
   def route(r):
    if r.request.url.startswith(f'http://127.0.0.1:{server.server_port}/'):r.continue_()
    else: external.append(r.request.url);r.abort()
   page.route('**/*',route)
   page.add_init_script("let values="+json.dumps(VALUES)+"; let i=0; Crypto.prototype.getRandomValues=function(a){for(let j=0;j<a.length;j++) a[j]=values[(i++)%values.length];return a;};")
   page.goto(f'http://127.0.0.1:{server.server_port}/{variant}/{MAIN}')
   assert page.locator('#grid .cell').count()==15
   def action(id):
    loc=page.locator('#'+id)
    if touch: loc.tap()
    else: loc.focus();loc.press('Enter')
   action('soundBtn'); action('startBtn'); action('spinBtn')
   page.wait_for_function("document.getElementById('receipt-cost').textContent!=='—'")
   page.locator('.machine').scroll_into_view_if_needed()
   page.locator('.machine').screenshot(path=str(OUT/f'{variant}-{mode}.jpg'),type='jpeg',quality=83,animations='disabled')
   outcome=page.evaluate(MEASURE)
   outcome['all_labels']=page.evaluate(LABELS)
   action('endBtn'); assert page.locator('#summary').is_visible()
   assert page.locator('#spinBtn').is_disabled()
   outcome['ended']=True; outcome['errors']=errs; outcome['external']=external
   assert not errs and not external, (variant,mode,errs,external)
   results[f'{variant}-{mode}']=outcome
   ctx.close()
 browser.close()
server.shutdown()
for mode in ('desktop','touch','touch390'):
 a,b=(results[f'{v}-{mode}'] for v in ('before','after'))
 for k in ('receipt','balance','banner','history','locked','ended','count'):
  assert a[k]==b[k],(mode,k,a[k],b[k])
 assert b['count']==15 and len(b['all_labels'])==17
 assert not any(x['clipped'] for x in b['cells']+b['all_labels']),mode
 assert a['controls']==b['controls'], mode
 assert a['scrollWidth']==b['scrollWidth']==b['viewport'],mode
 assert b['receipt']==['250','0','−250','Net loss'] and b['balance']=='2,250'
 assert [(x['label'],x['glyph'],x['class']) for x in a['cells']]==[(x['label'],x['glyph'],x['class']) for x in b['cells']]
 print(mode, 'visible result clipped',sum(x['clipped'] for x in a['cells']),sum(x['clipped'] for x in b['cells']),'all labels clipped',sum(x['clipped'] for x in a['all_labels']),sum(x['clipped'] for x in b['all_labels']), 'grid',a['grid'],b['grid'],'page',a['scrollWidth'],b['scrollWidth'])
(OUT/'browser-results.json').write_text(json.dumps(results,indent=2))

"""Paired replay of the actual standalone Silver Solitaire source and exact host packaging slice.
Run against local HTTP base containing before/after/portal/solitaire and before/after/hosted/solitaire.
No external SDKs, account or live service; uses deterministic valid deck and existing debug hook only for fixture.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys,os
base=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:8765"
out=Path(__file__).parent
screens=out
deck=[dict(s=s,r=r,up=False) for s in range(4) for r in range(1,14)]
tops=[(i%4,r) for i,r in enumerate(range(4,11))]
ace=(3,1)
wanted=set(tops+[ace])
left=[x for x in deck if (x["s"],x["r"]) not in wanted]
make=lambda key:next(x.copy() for x in deck if (x["s"],x["r"])==key)
ordered=[]
for i,t in enumerate(tops):
 ordered+=left[:i];del left[:i];ordered.append(make(t))
ordered+=left+[make(ace)]
assert len(ordered)==52 and len({(c['s'],c['r']) for c in ordered})==52
def fixture(draw=1):
 d=[x.copy() for x in ordered];tab=[]
 for i in range(7):
  col=d[:i+1];del d[:i+1];col[-1]["up"]=True;tab.append(col)
 return dict(stock=d,waste=[],found=[[],[],[],[]],tab=tab,draw=draw,score=0,moves=0,passes=0,time=0,won=False)
def center(loc):
 r=loc.bounding_box();return r['x']+r['width']/2,r['y']+r['height']/2
def state(page):
 return page.evaluate("JSON.parse(JSON.stringify(window.__solitaire.state))")
def static(s):
 return {k:v for k,v in s.items() if k!="time"}
def click(page,xy,touch):
 if touch: page.touchscreen.tap(*xy)
 else: page.mouse.click(*xy)
def gesture(page,xy,touch):
 x,y=xy
 if touch:
  session=page.context.new_cdp_session(page)
  def event(t,p=[]):session.send('Input.dispatchTouchEvent', {'type':t,'touchPoints':p})
  event('touchStart',[{'x':x,'y':y}]);event('touchMove',[{'x':x+22,'y':y+20}])
  assert page.locator('.dragging').count()>0
  event('touchCancel')
 else:
  page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+22,y+20,steps=2)
  assert page.locator('.dragging').count()>0
  page.evaluate("document.getElementById('board').releasePointerCapture(1)")
  page.mouse.up()
 page.wait_for_timeout(230)
 assert page.locator('.dragging').count()==0
def inspect(page):
 return page.evaluate("""() => {
 const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,r:b.right,b:b.bottom,w:b.width,h:b.height}};
 const intersect=(a,b)=>Math.min(a.r,b.r)-Math.max(a.x,b.x)>0.15&&Math.min(a.b,b.b)-Math.max(a.y,b.y)>0.15;
 const cards=[...document.querySelectorAll('.card')], problems=[], counts=[], areas=[];
 for(const c of cards){
  const rank=Number(c.dataset.id)%13+1, was=c.classList.contains('up');c.classList.add('up');
  const f=c.querySelector('.face'), b=rect(f), corners=[...f.querySelectorAll('.corner')].map(rect), m=[...f.querySelectorAll('.number-pip')];
  const pipCount=rank>=2&&rank<=10?(m.length||f.querySelectorAll('.pip').length):null;
  if(pipCount!==null)counts.push({id:Number(c.dataset.id),rank,pipCount});
  for(let i=0;i<m.length;i++){
   const mark=m[i], r=rect(mark);
   if(r.w<=0||r.h<=0||r.x<b.x||r.r>b.r||r.y<b.y||r.b>b.b)problems.push([c.dataset.id,'bounds',i]);
   if(corners.some(c=>intersect(c,r)))problems.push([c.dataset.id,'corner',i]);
   if(m.slice(i+1).some(other=>intersect(r,rect(other))))problems.push([c.dataset.id,'pip overlap',i]);
   if(getComputedStyle(mark).pointerEvents!=='none')problems.push([c.dataset.id,'hit test',i]);
  }
  if(m.length && m.some(mark=>mark.textContent!==['♠','♥','♦','♣'][Math.floor(Number(c.dataset.id)/13)]))problems.push([c.dataset.id,'wrong suit']);
  if(m.length && m.some(mark=>{const y=Number([...mark.classList].find(n=>/^p-\\d+$/.test(n)).slice(2));return mark.classList.contains('p-inverted')!==(y>50)}))problems.push([c.dataset.id,'orientation']);
  if(m.length&&f.querySelector('.number-pips').getAttribute('aria-hidden')!=='true')problems.push([c.dataset.id,'aria']);
  areas.push([c.dataset.id,b.w,b.h,c.getAttribute('aria-label'),f.querySelector('.corner.tl').textContent]);
  c.classList.toggle('up',was);
 }
 return {count:cards.length,counts,correct:counts.filter(x=>x.rank===x.pipCount).length,totalPips:counts.reduce((n,x)=>n+x.pipCount,0),problems,areas,htmlNodes:document.querySelectorAll('#board *').length};
}""")
modes=[('host-desktop',1280,720,False,False,'hosted/solitaire'),('host-touch',390,844,True,False,'hosted/solitaire'),('host-compact',320,568,True,True,'hosted/solitaire'),('host-landscape',568,320,True,True,'hosted/solitaire'),('portal-touch',390,844,True,True,'portal/solitaire')]
results={}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"),headless=True,args=['--no-sandbox'])
 for side in ('before','after'):
  results[side]={}
  for name,w,h,touch,reduced,path in modes:
   ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=touch,is_mobile=touch,reduced_motion='reduce' if reduced else 'no-preference')
   p=ctx.new_page();errs=[];failed=[]
   p.on('pageerror',lambda e:errs.append(str(e)));p.on('requestfailed',lambda r:failed.append(r.url))
   f=fixture()
   p.add_init_script("if(!localStorage.getItem('silver-solitaire:game')){localStorage.setItem('silver-solitaire:game',"+json.dumps(json.dumps(f))+");localStorage.setItem('silver-solitaire:muted','true');}")
   p.goto(f'{base}/{side}/{path}/index.html',wait_until="load")
   p.wait_for_function("window.__solitaire && document.querySelector('#splash').classList.contains('gone')")
   p.wait_for_timeout(650)
   assert static(state(p))==static(f)
   report=inspect(p);assert report['count']==52
   report['viewport']=[w,h];report['touch']=touch
   p.screenshot(path=str(screens/f'{side}-{name}.jpg'),type='jpeg',quality=82)
   assert p.locator('.slot').count()==12
   if path.startswith('hosted'):assert p.locator('.mode-back').count()==1 and p.locator('.single-note').inner_text().startswith('Single player')
   # A legal tap on the middle of a numbered 8 (onto a red 9) works and undoes identically.
   click(p,center(p.locator('.card[data-id="7"]')),touch)
   p.wait_for_timeout(260)
   assert state(p)['moves']==1 and state(p)['tab'][5][-1]['r']==8
   p.locator('#btn-undo').click();p.wait_for_timeout(260)
   assert static(state(p))==static(f)
   # Drag interruption on an exposed, pickable tableau card, then recover and draw.
   ident=tops[-1][0]*13+tops[-1][1]-1
   gesture(p, center(p.locator(f'.card[data-id="{ident}"]')),touch)
   assert static(state(p))==static(f)
   click(p,center(p.locator('.card[data-id="39"]')),touch)
   p.wait_for_timeout(260);s=state(p);assert s['moves']==1 and s['waste'][-1]['s']==3 and s['waste'][-1]['r']==1
   # Tap the center face artwork, not corner; card moves to foundation and is persisted.
   click(p,center(p.locator('.card[data-id="39"]')),touch)
   p.wait_for_timeout(260);s=state(p);assert s['moves']==2 and any(x and x[-1]['r']==1 for x in s['found'])
   p.reload();p.wait_for_function("window.__solitaire && document.querySelector('#splash').classList.contains('gone')")
   p.wait_for_timeout(260);assert static(state(p))==static(s)
   # Draw-three selection, actual New and undo, independently of RNG outcome.
   p.locator('#btn-draw').click();p.locator('#btn-new').click()
   p.wait_for_function("window.__solitaire.state.draw===3 && window.__solitaire.state.moves===0")
   p.wait_for_timeout(260)
   st=state(p);assert len(st['stock'])==24
   if touch:
    top=st['stock'][-1];click(p,center(p.locator(f'.card[data-id="{13*top["s"]+top["r"]-1}"]')),True)
   else:p.keyboard.press('Space') if not p.locator('#btn-new').evaluate('(e)=>e===document.activeElement') else p.locator('#board').click(position={'x':4,'y':4})
   if not touch and state(p)['moves']==0:
    p.locator('#btn-new').evaluate('(e)=>e.blur()');p.keyboard.press('Space')
   p.wait_for_function("window.__solitaire.state.waste.length===3")
   p.locator('#btn-undo').click();assert state(p)['moves']==0 and len(state(p)['stock'])==24
   p.locator('#btn-hint').focus();p.keyboard.press('Space')
   assert state(p)['moves']==0
   if reduced:
    assert p.locator('.hint').count()>0
    assert p.locator('.hint').first.evaluate("(e)=>getComputedStyle(e).animationName")== 'none'
   report.update({'play':'pass','errors':errs,'requestFailures':failed})
   assert not errs and not failed, (errs,failed)
   results[side][name]=report
   print(side,name,report['correct'],report['totalPips'],len(report['problems']),flush=True)
   ctx.close()
 browser.close()
for name,*_ in modes:
 a,b=results['before'][name],results['after'][name]
 assert a['areas']==b['areas'],name
 assert a['correct']==0 and a['totalPips']==36
 assert b['correct']==36 and b['totalPips']==216 and not b['problems'],(name,b['problems'])
(out/'results.json').write_text(json.dumps(results,indent=2))
print('5/5 paired browser cases pass; 36 rank layouts x 5 views verified for all suits.')

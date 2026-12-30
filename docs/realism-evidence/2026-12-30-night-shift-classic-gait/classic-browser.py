"""Paired Chromium Classic-only local gate; no production connection. Run from root with baseline/ and candidate/."""
from pathlib import Path
import os, threading, json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright

ROOT=Path.cwd(); OUT=ROOT/'evidence'; OUT.mkdir(exist_ok=True)
CSP="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy',CSP); super().end_headers()
    def log_message(self,*args):pass

def serve(directory):
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(directory)));threading.Thread(target=server.serve_forever,daemon=True).start();return server

# Queue real canvas frame callbacks at exact steps for equal-pose captures.
# This changes only the test's clock, never control handlers or game source.
INIT="""(()=>{let q=[],time=0;window.requestAnimationFrame=cb=>(q.push(cb),q.length);window.__steps=n=>{for(let i=0;i<n;i++){const ready=q;q=[];time+=1000/60;for(const cb of ready)cb(time)}};})()"""
STATE="""()=>({state,lvlIdx,P:P&&{...P},guards:guards.map(x=>({...x})),camX,tick,held:{...held},touch:{...touch},items:items.map(x=>({...x})),endText})"""

def run(browser,variant,mode,server):
    mobile=mode=='touch'; dims={'width':844,'height':390} if mobile else {'width':1100,'height':620}
    context=browser.new_context(viewport=dims,has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
    page=context.new_page();page.add_init_script(INIT); errors=[];bad=[];external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
    page.on('request',lambda r: external.append(r.url) if not r.url.startswith('http://127.0.0.1:') else None)
    url=f'http://127.0.0.1:{server.server_port}/night-shift-on-the-river/classic.html'; assert page.goto(url).status==200
    assert page.title().endswith('Classic Arcade Edition')
    def step(n=1):page.evaluate('(n)=>window.__steps(n)',n)
    def state():return page.evaluate(STATE)
    def shot(name):page.screenshot(path=OUT/f'{mode}-{variant}-{name}.png',animations='disabled')
    def advance():
        if mobile: page.touchscreen.tap(dims['width']//2,dims['height']//2)
        else:page.keyboard.press('Enter')
        step()
    assert state()['state']=='title';advance();assert state()['state']=='card';advance();assert state()['state']=='play';step(2)
    start=state();assert start['P']['ground'];shot('idle');
    cdp=context.new_cdp_session(page) if mobile else None
    def touch_down(k):
        b=page.locator(f'#touch [data-k="{k}"]').bounding_box();assert b; x=b['x']+b['width']/2;y=b['y']+b['height']/2
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    def touch_up():cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    def hold(k,n):
        key={'right':'ArrowRight','left':'ArrowLeft','jump':'Space'}[k]
        if mobile:touch_down(k)
        else:page.keyboard.down(key)
        step(n); s=state()
        if mobile:touch_up()
        else:page.keyboard.up(key)
        return s
    walking=hold('right',13);assert walking['P']['x']>start['P']['x']+40;assert walking['P']['ground'];shot('walk');step(2);stopped=state();assert stopped['P']['x']==walking['P']['x'];
    jumping=hold('jump',9);assert jumping['P']['y']<stopped['P']['y']-20;assert not jumping['P']['ground'];shot('jump');step(45);landed=state();assert landed['P']['ground']
    reversing=hold('left',5);assert reversing['P']['x']<landed['P']['x'];assert reversing['P']['face']==-1;step(2)
    # Existing other roles at matched camera positions: fixtures only; not full-level progression.
    page.evaluate("loadLevel(7);state='play';P.x=980;camX=600;render()")
    shot('boss')
    page.evaluate("loadLevel(8);state='play';P.x=650;camX=440;render()")
    shot('dorsey')
    # Ending choice via real game controls, not a modified choice handler.
    page.evaluate("state='choice';render()")
    if mobile:
        # Canvas object-fit contain letterboxes; tap logical first choice.
        # Screen coordinate calculation mirrors displayed canvas aspect.
        scale=min(dims['width']/960,dims['height']/540);x=(dims['width']-960*scale)/2+200*scale;y=(dims['height']-540*scale)/2+388*scale
        # Existing toLogical uses full CSS rect (not content box); choose first button
        # with same content and rect bounds intersection at this landscape aspect.
        page.touchscreen.tap(x,y)
    else:page.keyboard.press('Digit1')
    step();ending=state();assert ending['state']=='end' and 'tears the contract' in ending['endText'],ending
    assert not errors and not bad and not external,(errors,bad,external)
    context.close();return {'variant':variant,'mode':mode,'start':start,'walk':walking,'stop':stopped,'jump':jumping,'land':landed,'reverse':reversing,'end':ending,'page_errors':errors,'http_errors':bad,'external_requests':external,'captures':['idle','walk','jump','boss','dorsey']}

servers={v:serve(ROOT/v/'public') for v in ['baseline','candidate']};results=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking'])
        print('Chromium',browser.version)
        for mode in ['desktop','touch']:
            pair=[]
            for v in ['baseline','candidate']:
                r=run(browser,v,mode,servers[v]);pair.append(r);results.append(r);print(v,mode,'PASS',r['walk']['P']['x'],r['jump']['P']['y'],r['end']['state'],flush=True)
            for key in ['start','walk','stop','jump','land','reverse','end']:
                assert pair[0][key]==pair[1][key],(mode,key,pair[0][key],pair[1][key])
        browser.close()
finally:
    for s in servers.values():s.shutdown()
    (OUT/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')
assert len(results)==4

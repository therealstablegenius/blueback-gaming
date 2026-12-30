import json, pathlib, os, sys, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(os.environ.get('PAIR_ROOT','.')).resolve()
OUT=pathlib.Path(os.environ.get('EVIDENCE_DIR','evidence')).resolve()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        if self.path=='/favicon.ico': self.send_response(204); self.end_headers(); return
        super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
res=[]
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    for rev in ('baseline','candidate'):
        for profile in ('desktop','touch'):
            low=profile=='touch'
            view={'width':400,'height':690} if low else {'width':800,'height':540}
            ctx=browser.new_context(viewport=view,device_scale_factor=1,is_mobile=low,has_touch=low,reduced_motion='reduce')
            page=ctx.new_page();errs=[];failed=[];external=[]
            page.on('pageerror',lambda e:errs.append(str(e)))
            page.on('console',lambda e:errs.append(e.text) if e.type=='error' else None)
            page.on('response',lambda r:failed.append([r.status,r.url]) if r.status>=400 else None)
            def route(rt):
                if not rt.request.url.startswith(url+'/'):external.append(rt.request.url);rt.abort()
                else:rt.continue_()
            ctx.route('**/*',route)
            prefix=f'{url}/{rev}/axiom0-casino/floor/'
            page.goto(prefix+f'wing-fixture.html?low={int(low)}')
            page.wait_for_function('window.result !== undefined',timeout=60000)
            metrics=page.evaluate('window.result')
            page.screenshot(path=str(OUT/f'fixture-{rev}-{profile}.jpg'),type='jpeg',quality=90)
            assert metrics['calls']>0 and metrics['wingOpen']>.99
            assert not errs and not failed and not external,(errs,failed,external)
            res.append(dict(revision=rev,profile=profile,kind='fixture',metrics=metrics,errors=errs[:],failed=failed[:],external=external[:]))
            print(rev,profile,'fixture',metrics['calls'],metrics['triangles'],flush=True)
            # Unmodified source page + actual game-owned manual frame entry. Low
            # on both software-rendered profiles, optional shared kit disabled.
            page.add_init_script("""localStorage.setItem('bb-queen-v1',JSON.stringify({open:1,sound:false}));""")
            page.goto(prefix+'queen.html?quality=low&kit=off')
            page.wait_for_function('window.Queen && window.Queen.scene',timeout=60000)
            page.evaluate('Queen.auto=false; Queen.frame(1/60)')
            assert page.locator('#go').is_visible()
            assert page.locator('#levels button').count()==9
            page.locator('#go').click()
            # First actual drop scene; draw and step original game.
            page.evaluate('Queen.frame(1/60)')
            before=page.evaluate('''() => ({p:{...Queen.game.play.p}, wing:Queen.gear.open, where:document.querySelector('#where').textContent, mode:Queen.game.play.stage.mode})''')
            assert before['mode']=='drop' and not before['p']['chute']
            if low:
                box=page.locator('[data-b=jump]').bounding_box();assert box
                cdp=ctx.new_cdp_session(page)
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
            else:page.keyboard.down('Space')
            # Intermediate logical game frames suppress only renderer.render;
            # the final frame renders actual stage and character on the GPU.
            step='''(n) => {const r=Queen.renderer,old=r.render;try{r.render=()=>{};for(let i=0;i<n;i++)Queen.frame(1/60)}finally{r.render=old}Queen.frame(1/60)}'''
            page.evaluate(step,49)
            if low:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            else:page.keyboard.up('Space')
            after=page.evaluate('''() => ({p:{...Queen.game.play.p},wing:Queen.gear.open,visible:Queen.gear.wing.pivot.visible,stage:Queen.game.level.id,draw:Queen.renderer.info.render.calls,triangles:Queen.renderer.info.render.triangles,goal:document.querySelector('#goal-t').textContent,contextLost:Queen.renderer.getContext().isContextLost()})''')
            assert after['p']['chute'] and after['wing']>.99 and after['visible'] and after['p']['y']<before['p']['y'] and after['draw']>0 and not after['contextLost'],(before,after)
            page.screenshot(path=str(OUT/f'game-{rev}-{profile}.jpg'),type='jpeg',quality=85)
            page.locator('#pause').click();assert page.locator('#stop').is_visible() and page.evaluate('Queen.paused')
            page.locator('#resume').click();assert not page.evaluate('Queen.paused')
            page.locator('#pause').click();page.locator('#quit').click();assert page.locator('#menu').is_visible()
            page.evaluate('Queen.frame(1/60)')
            assert not errs and not failed and not external,(errs,failed,external)
            res.append(dict(revision=rev,profile=profile,kind='source-game',before=before,after=after,pauseResume=True,returnedToMenu=True,errors=errs[:],failed=failed[:],external=external[:]))
            print(rev,profile,'game',after['p']['y'],after['wing'],after['draw'],after['triangles'],flush=True)
            ctx.close()
    browser.close()
server.shutdown()
for profile in ('desktop','touch'):
    f=[x for x in res if x['profile']==profile and x['kind']=='fixture']
    assert f[0]['metrics']['projection']==f[1]['metrics']['projection'] and f[0]['metrics']['view']==f[1]['metrics']['view']
    g=[x for x in res if x['profile']==profile and x['kind']=='source-game']
    assert g[0]['before']==g[1]['before'] and g[0]['after']['p']==g[1]['after']['p'] and g[0]['after']['wing']==g[1]['after']['wing']
(OUT/'browser-results.json').write_text(json.dumps(res,indent=2)+'\n')

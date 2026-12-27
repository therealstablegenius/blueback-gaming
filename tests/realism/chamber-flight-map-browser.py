"""Paired browser evidence. Serve a checked-out/staged floor, no production.
Use exact pinned predecessor kernel in both fixtures while main's stub blocks imports.
"""
import argparse, os, functools, http.server, json, pathlib, re, threading
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser()
a.add_argument('root',type=pathlib.Path); a.add_argument('variant',choices=['blocked','before','after']); a.add_argument('out',type=pathlib.Path)
args=a.parse_args(); args.out.mkdir(exist_ok=True,parents=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(args.root/'axiom0-casino/floor')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
init="""(() => {
  const p=CanvasRenderingContext2D.prototype;
  for (const call of ['clearRect','fillRect','strokeRect','translate','rotate','fillText']) {
    const native=p[call];
    p[call]=function(...a) {
      if(this.canvas.id==='cs-canvas') {
        if(call==='clearRect') window.drawOps=[];
        (window.drawOps ||= []).push([call,...a]);
      }
      return native.apply(this,a);
    }
  }
})();"""
results=[]
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    for profile,size,touch in [('desktop',{'width':1280,'height':800},False),('touch',{'width':390,'height':844},True)]:
        if args.variant=='blocked' and touch: continue
        ctx=browser.new_context(viewport=size,has_touch=touch,is_mobile=touch,device_scale_factor=1,reduced_motion='reduce')
        ctx.add_init_script(init)
        external=[]; errors=[]; failed=[]
        ctx.route('**/*',lambda r: r.continue_() if r.request.url.startswith(origin+'/') else (external.append(r.request.url),r.abort()))
        p=ctx.new_page(); p.on('pageerror',lambda e: errors.append(str(e))); p.on('requestfailed',lambda r:failed.append(r.url))
        p.goto(origin+'/chamber-sims.html?machine=chamber-flight',wait_until='networkidle')
        if args.variant=='blocked':
            assert errors and 'HyperAerospaceCore' in errors[0],errors
            results.append({'variant':args.variant,'profile':profile,'pageErrors':errors}); ctx.close(); continue
        start=p.get_by_role('button',name='Start checkride'); start.wait_for()
        if touch: start.tap()
        else: start.click()
        p.wait_for_function("document.querySelector('#cs-hud').textContent.includes('Phase: takeoff')")
        p.wait_for_timeout(150)
        ops=p.evaluate('window.drawOps'); canvas=p.locator('#cs-canvas')
        canvas.screenshot(path=str(args.out/f'{args.variant}-{profile}-started.png'))
        runway=[op for op in ops if op[0]=='fillRect' and ((args.variant=='before' and op[1:]==[348,20,24,400]) or (args.variant=='after' and abs(op[3]-9.2)<1e-6 and abs(op[4]-340)<1e-6))]
        assert len(runway)==1,ops
        marker=[op for op in ops if op[0]=='translate'][-1]
        assert abs(marker[1]-360)<0.01 and abs(marker[2]-(220+790*(0.2 if args.variant=='after' else 1/12)))<0.02,marker
        initial=p.locator('#cs-hud').inner_text()
        assert 'Throttle: 0' in initial,initial
        if touch:
            b=p.get_by_role('button',name='THROTTLE ▲'); b.scroll_into_view_if_needed()
            bb=b.bounding_box(); x=bb['x']+bb['width']/2; y=bb['y']+bb['height']/2
            cdp=ctx.new_cdp_session(p)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
            p.wait_for_timeout(1500)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            p.keyboard.down('w'); p.wait_for_timeout(1500); p.keyboard.up('w')
        p.wait_for_timeout(350)
        hud=p.locator('#cs-hud').inner_text()
        throttle=float(re.search(r'Throttle:\s*([\d.]+)',hud)[1]); assert throttle>0.1,hud
        assert p.locator('#cs-credits').inner_text()=='500'
        assert p.locator('#cs-report').inner_text().startswith('Chamber Flight checkride')
        # Verify another mount and restoration to flight, no narration or booking.
        other=p.locator('#cs-tabs button[data-id="the-chair"]')
        if touch: other.tap()
        else: other.click()
        p.get_by_role('button',name='New client').wait_for()
        tab=p.locator('#cs-tabs button[data-id="chamber-flight"]')
        if touch: tab.tap()
        else: tab.click()
        p.get_by_role('button',name='Start checkride').wait_for()
        assert not errors and not external and not failed,(errors,external,failed)
        results.append({'variant':args.variant,'profile':profile,'browser':browser.version,'viewport':size,'runway':runway[0][1:],'initialMarker':marker[1:],'throttleAfterInput':throttle,'report':True,'creditsUnchanged':True,'otherTabRestored':True,'canvasCss':canvas.bounding_box(),'errors':errors,'external':external,'failed':failed})
        ctx.close()
    browser.close()
srv.shutdown()
(args.out/f'{args.variant}.json').write_text(json.dumps(results,indent=2)+'\n')
print(json.dumps(results,indent=2))

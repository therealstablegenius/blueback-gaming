"""Pair actual local EKG Learn/Read screens; never contacts the live site.
Run: python ekg_paper_browser.py --before before --after after --out evidence --chromium /path/to/chromium
Each input directory contains the verified four original EKG source files.
"""
import argparse, functools, http.server, json, math, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument('--before',type=Path, required=True); p.add_argument('--after',type=Path, required=True)
p.add_argument('--out',type=Path, required=True); p.add_argument('--chromium',required=True)
a=p.parse_args(); a.out.mkdir(parents=True,exist_ok=True)

# Capture paths that really passed through CanvasRenderingContext2D; no production hooks.
INSTRUMENT="""(() => {
const paths = new WeakMap(), records = new WeakMap();
const P = CanvasRenderingContext2D.prototype;
for (const method of ['beginPath','moveTo','lineTo','stroke']) {
 const orig=P[method];
 P[method]=function(...args) {
  if (['lstrip','qstrip'].includes(this.canvas.id)) {
   if (method==='beginPath') paths.set(this,[]);
   else if (method==='moveTo'||method==='lineTo') paths.get(this)?.push(args);
   else {
    const key=this.strokeStyle;
    if(!records.has(this)) records.set(this,{});
    const rec=records.get(this);
    if (key==='#32415a'||key==='#111111') rec[key]=paths.get(this);
    if (key==='#0284c7') { (rec.cal??=[]).push(paths.get(this)); }
   }
  }
  return orig.apply(this,args);
 };
}
window.__paperTrace = id => records.get(document.getElementById(id).getContext('2d')) || {};
})()"""

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

profiles=[('desktop',1280,720,False,1),('touch',390,844,True,3),('compact',320,568,True,1.25),('landscape',568,320,True,2)]
def near(x,y,tol=1e-6): assert abs(x-y)<=tol,(x,y,tol)
def click(loc,touch): loc.tap() if touch else loc.click()
def tap(page,x,y,touch): page.touchscreen.tap(x,y) if touch else page.mouse.click(x,y)
def geometry(page, which):
    return page.evaluate("""which=>{
      const s=which==='lstrip'?ekgLab.learn:ekgLab.quiz.strip, c=s.c;
      const r=c.getBoundingClientRect(), q=__paperTrace(which), pulse=q['#32415a'], wave=q['#111111'];
      return {w:c.clientWidth,h:c.clientHeight,backing:[c.width,c.height],mm:s.pxPerMm,origin:s.plotStart||0,seconds:s.seconds||(c.clientWidth<600?6:10),
      rect:{x:r.x,y:r.y,w:r.width,h:r.height},pulse:pulse||null,waveStart:wave?.[0],waveEnd:wave?.at(-1),cal:s.cal.slice(),dpr:devicePixelRatio,desc:c.getAttribute('aria-describedby')};
    }""",which)
def check_paper(g,after):
    mm=g['mm']; assert mm>0
    near(g['waveStart'][0],g['origin']); near(g['waveEnd'][0],g['w'])
    near((g['w']-g['origin'])/(25*mm),g['seconds'])
    if after:
        q=g['pulse']; assert len(q)==6
        near(g['origin']/mm,10); near((q[3][0]-q[2][0])/mm,5)
        near((q[1][1]-q[2][1])/mm,10)
        assert q[2][1]>0 and q[5][0]<g['origin']
        near(q[1][1]/(5*mm),round(q[1][1]/(5*mm)))
        near(q[3][1],q[2][1]); near(q[4][1],q[1][1])
        near(g['backing'][0]/g['w'],g['backing'][1]/g['h'],0.01)
        assert g['desc']
    else:
        assert g['pulse'] is None and g['origin']==0
def measure(page,which,touch,after):
    key='l' if which=='lstrip' else 'q'
    c=page.locator('#'+which); c.scroll_into_view_if_needed()
    click(page.locator('#'+key+'cal'),touch); c.scroll_into_view_if_needed()
    g=geometry(page,which); r=g['rect']
    # On the candidate, the reference area must not accept a caliper.
    if after:
        tap(page,r['x']+g['origin']*.5,r['y']+r['h']*.4,touch)
        assert geometry(page,which)['cal']==[]
    # The same two exact *time* offsets are selected on each version.
    for t in [1,2]:
        g=geometry(page,which); r=g['rect']
        tap(page,r['x']+(g['origin']+t*25*g['mm'])*r['w']/g['w'],r['y']+r['h']*.4,touch)
    state=geometry(page,which); assert len(state['cal'])==2
    dt=abs(state['cal'][1]-state['cal'][0]); near(dt,1,0.04 if touch else 0.025)
    msg=page.locator('#'+key+'meas').inner_text(); assert 'ms' in msg and 'small boxes' in msg
    return {'actualIntervalMs':round(dt*1000,3),'readout':msg}
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--disable-gpu'])
    for version, root in [('before',a.before),('after',a.after)]:
        handler=functools.partial(Handler,directory=root.resolve())
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
        thread=threading.Thread(target=server.serve_forever,daemon=True); thread.start()
        origin=f'http://127.0.0.1:{server.server_port}'
        for name,w,h,touch,dpr in profiles:
            ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch)
            ctx.route('**/*',lambda r: r.continue_() if r.request.method=='GET' and r.request.url.startswith(origin+'/') else r.abort())
            ctx.add_init_script(INSTRUMENT)
            page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(origin+'/ekg.html'); page.wait_for_function('!!window.ekgLab')
            row={'version':version,'profile':name,'viewport':[w,h],'touch':touch,'dpr':dpr}
            # All 14 choices still draw. Default learn capture uses deterministic seed 11.
            assert page.locator('#lsel option').count()==14
            learn=geometry(page,'lstrip'); check_paper(learn,version=='after')
            row['learn']=learn
            page.screenshot(path=str(a.out/f'{version}-{name}.jpg'),quality=80,full_page=True)
            row['learnMeasurement']=measure(page,'lstrip',touch,version=='after')
            for option in page.locator('#lsel option').evaluate_all('es=>es.map(e=>e.value)'):
                page.locator('#lsel').select_option(option); check_paper(geometry(page,'lstrip'),version=='after')
            # Real touch/desktop tab and quiz inputs; score is counted once, next clears calipers.
            click(page.locator('[data-tab=read]'),touch); page.locator('#qstrip').scroll_into_view_if_needed()
            row['quiz']=geometry(page,'qstrip'); check_paper(row['quiz'],version=='after')
            row['quizMeasurement']=measure(page,'qstrip',touch,version=='after')
            click(page.locator('#qchoices button').first,touch); click(page.locator('#qchoices button').nth(1),touch)
            assert page.locator('#qtotal').inner_text()=='1'
            click(page.locator('#qnext'),touch); assert page.locator('#qnum').inner_text()=='Strip 2'
            assert geometry(page,'qstrip')['cal']==[]
            click(page.locator('[data-tab=monitor]'),touch); click(page.locator('#mstart'),touch)
            page.wait_for_function('ekgLab.mon.running && ekgLab.mon.t>0')
            assert page.locator('#msound').get_attribute('aria-pressed')=='false'
            click(page.locator('[data-tab=leads]'),touch)
            assert page.locator('.chip').count()==10
            # Return to the learn tab after other modes; verify calibration is restored.
            click(page.locator('[data-tab=learn]'),touch); check_paper(geometry(page,'lstrip'),version=='after')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not errors,errors
            row['checks']='14 rhythms, two caliper checks, quiz score once, next, monitor muted start, ten electrode chips, return, no horizontal overflow'
            row['pageErrors']=errors; results.append(row); print(version,name,'PASS',row['learnMeasurement'],row['quizMeasurement'],flush=True)
            ctx.close()
        server.shutdown(); server.server_close()
    browser.close()
(a.out/'browser-results.json').write_text(json.dumps(results,indent=2)+'\n')

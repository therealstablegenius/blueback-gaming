"""Loopback-only civilian adapter import smoke; no full map, map data or production calls."""
import argparse, functools, http.server, json, pathlib, shutil, tempfile, threading
from playwright.sync_api import sync_playwright

PAGE = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Flight adapter diagnostic</title>
<style>body{margin:24px;font:16px system-ui} button{font:inherit;padding:12px;min-height:44px} pre{white-space:pre-wrap}</style>
<h1>Civilian flight adapter diagnostic</h1><p>Test-only flat coordinate fixture; not the live map.</p>
<button id="go" disabled>Advance two simulated seconds</button><pre aria-live="polite" id="status">Loading modules</pre>
<script type="module">
const out = document.querySelector('#status'), go = document.querySelector('#go');
try {
 const [{KernelTrack},{DuctedCraft},{Paramotor,WING}] = await Promise.all(
   ['kc-flight.js','aero-models.js','paramotor-core.js'].map(name=>import('./'+name)));
 const run = () => {
   const track = new KernelTrack({mass:1450});
   const craft = new DuctedCraft(0,100,0,0).withTrack(track); craft.landed=false;
   const wing = new Paramotor(()=>0); wing.place(0,0,0); wing.pos.y=100;
   wing.onGround=false; wing.v=WING.vTrim; wing.throttle=.6; wing.syncAero();
   for(let i=0;i<120;i++){
     craft.step(1/60,{ahead:1},()=>0,()=>false);
     wing.step(1/60,{bl:0,br:0,bar:0,ws:0,thrUp:true});
   }
   const telemetry = [...track.snapshot(new Float64Array(48))];
   return {craft:[craft.x,craft.y,craft.z], wing:[wing.pos.x,wing.pos.y,wing.pos.z],
     ticks:[Number(track.core.tickCount),Number(wing.aero.tickCount)], hashes:[track.hash, wing.aeroHash],
     telemetryFinite:telemetry.every(Number.isFinite)};
 };
 go.addEventListener('click',()=>{try{window.result=run();out.textContent=JSON.stringify(window.result,null,2);}catch(e){window.error=String(e);out.textContent=window.error;}});
 go.disabled=false; window.ready=true; out.textContent='Modules loaded';
} catch(e) { window.error=String(e); out.textContent=window.error; }
</script></html>"""

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--floor',type=pathlib.Path,default=pathlib.Path('axiom0-casino/floor'))
    p.add_argument('--baseline',type=pathlib.Path,required=True,help='Exact broken core from pinned main')
    p.add_argument('--chromium',required=True)
    args=p.parse_args()
    rows=[]
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        root=pathlib.Path(tmp)
        for label in ('baseline','candidate'):
            folder=root/label; folder.mkdir()
            for name in ('aero-models.js','kc-flight.js','paramotor-core.js','aerospace-core.js'):
                source=args.baseline if label=='baseline' and name=='aerospace-core.js' else args.floor/name
                shutil.copyfile(source,folder/name)
            (folder/'index.html').write_text(PAGE)
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args): pass
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        origin=f'http://127.0.0.1:{server.server_port}'
        browser=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--disable-background-networking'])
        for label in ('baseline','candidate'):
            for mobile in (False,True):
                ctx=browser.new_context(viewport={'width':390 if mobile else 1100,'height':844 if mobile else 700},
                    is_mobile=mobile,has_touch=mobile)
                ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
                page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(f'{origin}/{label}/')
                page.wait_for_function('window.ready || window.error')
                if label=='baseline':
                    err=page.evaluate('window.error')
                    assert 'SyntaxError' in err and '**' in err, err
                    assert page.locator('#go').is_disabled()
                    rows.append(dict(label=label,mobile=mobile,error=err,buttonDisabled=True,pageErrors=errors))
                else:
                    button=page.locator('#go')
                    if mobile: button.tap()
                    else: button.focus(); page.keyboard.press('Enter')
                    page.wait_for_function('window.result || window.error')
                    result=page.evaluate('window.result')
                    assert result is not None, page.evaluate('window.error')
                    assert result['ticks']==[120,120] and result['telemetryFinite']
                    assert result['craft'][2]>1 and sum(v*v for v in (result['wing'][0],result['wing'][2]))>1
                    assert not errors, errors
                    rows.append(dict(label=label,mobile=mobile,result=result,pageErrors=errors))
                ctx.close()
        assert rows[2]['result']==rows[3]['result'],'desktop and emulated touch must be deterministic'
        print(json.dumps({'browser':browser.version,'cases':rows},indent=2))
        browser.close(); server.shutdown()

if __name__=='__main__':main()

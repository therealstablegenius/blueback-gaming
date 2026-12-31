from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,json,time,sys,os,shutil
# Usage: python browser.py /path/to/paired-standalone-test-root
# Root has baseline/ and candidate/, each with axiom0-casino/floor/ and the
# exact source files plus matching Three r170 build. Do not point at production.
root=Path(sys.argv[1]).resolve()
for variant in ['baseline','candidate']:
 shutil.copyfile(Path(__file__).with_name('clock-harness.html'), root/variant/'axiom0-casino/floor/clock-harness.html')
(root/'evidence').mkdir(exist_ok=True)
server=subprocess.Popen(['python','-m','http.server','8891','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE', '/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  results=[]
  for name in ['baseline','candidate']:
   for mode in ['desktop','mobile-emulated']:
    cfg={'viewport':{'width':1280,'height':720}} if mode=='desktop' else {'viewport':{'width':390,'height':844},'is_mobile':True,'has_touch':True,'device_scale_factor':2}
    context=b.new_context(**cfg)
    page=context.new_page();page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:8891/') else r.abort())
    errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(f'http://127.0.0.1:8891/{name}/axiom0-casino/floor/clock-harness.html');page.wait_for_function('window.stats && window.stats.count === 6',timeout=18000) if name=='candidate' else page.wait_for_timeout(1500)
    stat=page.evaluate('window.stats || null')
    if name=='candidate' and stat and stat['count']==6:
     page.evaluate('window.restoreTest()');page.wait_for_function('window.stats.postRestoreTriangles > 0',timeout=18000);stat=page.evaluate('window.stats')
    result={'variant':name,'mode':mode,'stats':stat,'errors':errors}
    results.append(result);print(json.dumps(result),flush=True)
    context.close()
  b.close()
  (root/'evidence/browser.json').write_text(json.dumps(results,indent=2))
finally:
 server.terminate()

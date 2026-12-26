"""Local-only simulation of the reference candidates using the existing I-70 game; not Genine activation."""
import json,math,os,runpy,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_probe import wait_for_probe
ROOT=Path(__file__).resolve().parents[1];SERVER=runpy.run_path(str(ROOT/'deploy/check-audio.py'))['SERVER'];g=json.loads((ROOT/'docs/street-atlas/us-regions/mo-i70-start-reference-v1.json').read_text())

def check(browser,origin,mobile):
 ctx=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':720},is_mobile=mobile,has_touch=mobile,service_workers='block',reduced_motion='reduce')
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort());page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(90000)
 page.goto(origin+'/casino-floor/i70.html?night=0&quality=low'+('&touch=1' if mobile else ''),wait_until='load');wait_for_probe(page,"window.I70 && I70.gfx.tier==='low'")
 for selector in ('[data-mode=open]','[data-veh=car]','#i70-go'):
  loc=page.locator(selector);(loc.tap if mobile else loc.click)()
 wait_for_probe(page,"I70.st.phase==='drive'")
 # Sample exact game-spine coordinates and screen updates in both directions.
 rows=[]
 for c in g['candidates']:
  for dir in (1,-1):
   data=page.evaluate('''([mile,dir])=>{I70.st.s=mile*I70.S;I70.st.dir=dir;I70.st.v=0;I70.st.pulled=0;const gps=I70.gpsAtMile(mile),q=I70.pos(mile*I70.S,0),t=I70.frame(mile*I70.S).t;return {gps,x:q.x,z:q.z,tangent:Math.hypot(t.x,t.z)}}''',[c['mile'],dir]);assert abs(data['gps']['lat']-c['lat'])<1.1e-7 and abs(data['gps']['lon']-c['lon'])<1.1e-7 and all(math.isfinite(data[k]) for k in ('x','z','tangent')) and abs(data['tangent']-1)<1e-10
   # Wait for real screen update; the coordinates are simulated, not player GPS.
   expect=f"MoDOT {c['lat']:.5f}°N {abs(c['lon']):.5f}°W";wait_for_probe(page,"([gps,dir])=>document.querySelector('#i70-gps').textContent.includes(gps)&&document.querySelector('#i70-dir').textContent===dir",arg=[expect,'I-70 EAST' if dir==1 else 'I-70 WEST'])
   rows.append({'id':c['id'],'dir':dir,'gps':data['gps'],'hud_verified':True})
 assert not errors,errors
 print('touch' if mobile else 'desktop',len(rows),'candidate-direction HUD checks',flush=True);ctx.close();return rows
if __name__=='__main__':
 with subprocess.Popen(['node','--input-type=module','-e',SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True) as server:
  try:
   origin=server.stdout.readline().strip();assert origin.startswith('http://127.0.0.1:');out={}
   with sync_playwright() as pw:
    for mobile in (False,True):
     browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--mute-audio'])
     try:out['touch' if mobile else 'desktop']=check(browser,origin,mobile)
     finally:browser.close()
   Path(sys.argv[1]).write_text(json.dumps({'passed':True,'candidate_count':25,'local_i70_hud_checks':100,'genine_runtime_mapped':0,'genine_gameplay_verified':0,'new_playable_identities':0,'results':out},indent=2)+'\n')
  finally:server.terminate()
